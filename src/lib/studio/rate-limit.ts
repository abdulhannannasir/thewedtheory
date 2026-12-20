import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

/**
 * Rate limiting for the paid Gemini endpoints.
 *
 * When an Upstash Redis resource is connected (Vercel Marketplace → Upstash; env vars
 * UPSTASH_REDIS_REST_URL/TOKEN or the KV_REST_API_URL/TOKEN names the integration injects),
 * counts live in Redis and are shared by every serverless instance — a real quota.
 *
 * With no Redis configured (local dev, previews without the resource), or if Redis errors or
 * times out, it falls back to a per-instance in-memory counter so the endpoints stay up and
 * still get best-effort throttling. Fail-open to the in-memory limiter is deliberate: an
 * outage of the limiter store must not take the studio's AI features down.
 *
 * No `server-only` import so it can be unit-tested; it only touches server env vars and must
 * not be imported from client components.
 */

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

const buckets = new Map<string, { count: number; resetAt: number }>();

export function memoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }

  bucket.count += 1;
  return { ok: true };
}

/** Test helper: clears the in-memory counters. */
export function resetMemoryRateLimits(): void {
  buckets.clear();
}

/** Minimal shape of the durable store, so tests can inject a fake. */
export interface DurableLimiter {
  limit(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
}

let redisClient: Redis | null | undefined;
const limiters = new Map<string, Ratelimit>();

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  redisClient = url && token ? new Redis({ url, token }) : null;
  return redisClient;
}

function upstashLimiter(redis: Redis): DurableLimiter {
  return {
    async limit(key, limit, windowMs) {
      const id = `${limit}:${windowMs}`;
      let rl = limiters.get(id);
      if (!rl) {
        rl = new Ratelimit({
          redis,
          limiter: Ratelimit.fixedWindow(limit, `${windowMs} ms`),
          prefix: 'twt:gemini',
          // If Redis is slow, let the request through rather than hang the AI route.
          timeout: 1500,
        });
        limiters.set(id, rl);
      }
      const res = await rl.limit(key);
      if (res.success) return { ok: true };
      return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)) };
    },
  };
}

function defaultDurableLimiter(): DurableLimiter | null {
  const redis = getRedis();
  return redis ? upstashLimiter(redis) : null;
}

/**
 * Checks one counter, durable first. `durable` is injectable for tests; production callers
 * omit it and get Upstash when configured.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  durable: DurableLimiter | null = defaultDurableLimiter()
): Promise<RateLimitResult> {
  if (durable) {
    try {
      return await durable.limit(key, limit, windowMs);
    } catch (err) {
      console.error('Durable rate limiter failed; falling back to in-memory limiter.', err);
    }
  }
  return memoryRateLimit(key, limit, windowMs);
}

/** Shared per-route ceiling first, then the per-client bucket. */
export async function checkRouteAndClientLimit(
  route: string,
  clientKey: string,
  perClientLimit: number,
  globalLimit: number,
  windowMs: number,
  durable?: DurableLimiter | null
): Promise<RateLimitResult> {
  const globalResult = await checkRateLimit(`${route}:__global__`, globalLimit, windowMs, durable);
  if (!globalResult.ok) return globalResult;
  return checkRateLimit(`${route}:${clientKey}`, perClientLimit, windowMs, durable);
}
