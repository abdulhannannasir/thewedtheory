import { NextResponse } from 'next/server';
import {
  ALLOWED_ASPECT_RATIOS,
  ALLOWED_IMAGE_MODELS,
  ALLOWED_IMAGE_SIZES,
  checkGeminiRateLimit,
  extractGeminiError,
  getAiClient,
  hasJsonContentType,
} from '@/lib/studio/gemini-server';

export async function POST(req: Request) {
  if (!hasJsonContentType(req)) {
    return NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 });
  }
  // Image generation is comparatively expensive, so it gets a tighter budget
  // than the text endpoints.
  const rate = await checkGeminiRateLimit(req, 'image', 5, 25, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many image requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { prompt, model, aspectRatio, imageSize, sourceImageBase64, sourceMimeType } =
      (await req.json()) as {
        prompt?: unknown;
        model?: unknown;
        aspectRatio?: unknown;
        imageSize?: unknown;
        sourceImageBase64?: unknown;
        sourceMimeType?: unknown;
      };

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Image prompt is required.' }, { status: 400 });
    }

    const selectedModel =
      typeof model === 'string' && ALLOWED_IMAGE_MODELS.has(model) ? model : 'gemini-nano-banana-2.1';

    const safeAspect =
      typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '16:9';

    const safeSize =
      typeof imageSize === 'string' && ALLOWED_IMAGE_SIZES.has(imageSize) ? imageSize : '1K';

    const parts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }> = [];

    if (typeof sourceImageBase64 === 'string' && sourceImageBase64.length > 0) {
      const cleanBase64 = sourceImageBase64.replace(/^data:[^;]+;base64,/, '');
      const mimeType =
        typeof sourceMimeType === 'string' && sourceMimeType.startsWith('image/')
          ? sourceMimeType
          : 'image/jpeg';
      parts.push({ inlineData: { data: cleanBase64, mimeType } });
    }

    parts.push({ text: prompt.trim().slice(0, 2000) });

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: safeAspect,
          imageSize: safeSize,
        },
      },
    });

    let imageUrl: string | null = null;
    let captionText = '';

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        captionText += part.text;
      }
    }

    if (!imageUrl) {
      return NextResponse.json({ error: 'No image was returned by the model.' }, { status: 502 });
    }

    return NextResponse.json({ imageUrl, text: captionText.trim(), model: selectedModel });
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
