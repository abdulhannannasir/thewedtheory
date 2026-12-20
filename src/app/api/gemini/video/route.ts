import { NextResponse } from 'next/server';
import {
  checkGeminiRateLimit,
  extractGeminiError,
  getAiClient,
  hasJsonContentType,
} from '@/lib/studio/gemini-server';

// NOTE: `ai.interactions.create(...)` with `response_format: { type: 'video' }` was
// generated inside Google AI Studio's sandboxed runtime. It is not a documented
// method on the public `@google/genai` SDK as of this port — verify it against the
// installed SDK version before relying on this endpoint in production; it may need
// to be rewritten against the real video-generation API (e.g. Veo) once confirmed.
export async function POST(req: Request) {
  if (!hasJsonContentType(req)) {
    return NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 });
  }
  // Video generation is the most expensive endpoint, so it gets the tightest budget.
  const rate = await checkGeminiRateLimit(req, 'video', 2, 10, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many video requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { prompt, aspectRatio, imageBase64, imageMimeType } = (await req.json()) as {
      prompt?: unknown;
      aspectRatio?: unknown;
      imageBase64?: unknown;
      imageMimeType?: unknown;
    };

    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      return NextResponse.json(
        { error: 'A source photo is required to animate into video.' },
        { status: 400 }
      );
    }

    const safeAspect = aspectRatio === '9:16' ? '9:16' : '16:9';
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const mimeType =
      typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
        ? imageMimeType
        : 'image/png';
    const motionPrompt =
      typeof prompt === 'string' && prompt.trim()
        ? prompt.trim().slice(0, 1200)
        : 'Gentle candlelight flicker, sheer silk drapery swaying softly in the courtyard breeze, slow editorial camera push-in.';

    const ai = getAiClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const interactionsClient = (ai as any).interactions;
    if (!interactionsClient?.create) {
      return NextResponse.json(
        { error: 'Video generation is not available in this environment yet.' },
        { status: 501 }
      );
    }

    const interaction = await interactionsClient.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: [
          { type: 'image', mime_type: mimeType, data: cleanBase64 },
          { type: 'text', text: motionPrompt },
        ],
        background: false,
        store: false,
        stream: false,
        response_format: { type: 'video', aspect_ratio: safeAspect },
      },
      { timeout: 300_000 }
    );

    let videoData: string | undefined = interaction.output_video?.data;
    let videoMime: string = interaction.output_video?.mime_type || 'video/mp4';
    if (!videoData && Array.isArray(interaction.steps)) {
      for (const step of interaction.steps) {
        if (step.type === 'model_output' && Array.isArray(step.content)) {
          const found = step.content.find(
            (c: { type: string; data?: unknown }) => c.type === 'video' && 'data' in c && c.data
          );
          if (found && 'data' in found && typeof found.data === 'string') {
            videoData = found.data;
            if ('mime_type' in found && typeof found.mime_type === 'string') {
              videoMime = found.mime_type;
            }
          }
        }
      }
    }

    if (!videoData) {
      return NextResponse.json({ error: 'No video output was returned by the model.' }, { status: 502 });
    }

    return NextResponse.json({
      videoDataUrl: `data:${videoMime};base64,${videoData}`,
      mimeType: videoMime,
    });
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
