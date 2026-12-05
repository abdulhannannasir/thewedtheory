import 'server-only';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export { ThinkingLevel, Type };

/**
 * NEVER import this module from a client component. GEMINI_API_KEY must stay
 * server-side only (no NEXT_PUBLIC_ prefix) and is only read here.
 */
export function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'thewedtheory-design-studio',
      },
    },
  });
}

export function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (raw.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: 403,
      message: 'Access denied for this model. Please check the configured GEMINI_API_KEY.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'Quota exceeded or this model requires a billing-enabled API key.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'The AI design assistant is not configured. Please try again later.',
    };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: raw };
}

export const ALLOWED_TEXT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
  'gemini-4-carbon',
]);

export const ALLOWED_IMAGE_MODELS = new Set([
  'gemini-nano-banana-2.1',
  'gemini-3-pro-image-preview',
  'gemini-3-pro-image',
]);

export const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
export const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K']);

export const WED_THEORY_SYSTEM_INSTRUCTION = `You are the senior event design concierge for The Wed Theory Events, an editorial wedding, social, and corporate event planning studio in Lahore, Pakistan.
Speak with quiet luxury, warmth, and practical spatial mastery of Lahore venues (Lahore Fort Courtyard, Pearl Continental Grand Ballroom, Bedian Road farmhouses, Gulberg residences, and heritage havelis).
Help clients refine guest flow, floral recipes (garden roses, motia/jasmine, marigold genda, orchids, olive ruscus), lighting warmth (2700K tapers, fairy canopies, chandeliers), service tiers (Signature, Couture, Royale), and PKR budgeting.
Keep replies concise, editorial, and free of hype or emojis. Always remind clients when appropriate that they can finalize their brief on WhatsApp (+92 313 7027761).`;

/**
 * Minimal in-memory rate limiter.
 *
 * This is per-instance state: on Vercel's serverless/Fluid Compute runtime a
 * client can be routed to a different warm instance on each request, so this
 * is a best-effort throttle, not a hard guarantee. It stops a single hot loop
 * from one connection from burning quota, but it is NOT sufficient alone for
 * a production launch under real traffic — swap this for a durable,
 * cross-instance store (e.g. Vercel Marketplace KV/Upstash + @upstash/ratelimit)
 * before relying on it as the only protection for the paid Gemini endpoints.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { ok: true };
}

export function clientKeyFromRequest(req: Request): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  const ip = forwardedFor?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  return ip;
}
