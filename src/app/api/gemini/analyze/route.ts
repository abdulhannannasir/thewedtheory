import { NextResponse } from 'next/server';
import {
  WED_THEORY_SYSTEM_INSTRUCTION,
  checkGeminiRateLimit,
  extractGeminiError,
  getAiClient,
  hasJsonContentType,
} from '@/lib/studio/gemini-server';

export async function POST(req: Request) {
  if (!hasJsonContentType(req)) {
    return NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 });
  }
  const rate = await checkGeminiRateLimit(req, 'analyze', 20, 100, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { prompt, mode } = (await req.json()) as { prompt?: unknown; mode?: unknown };
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    const model =
      mode === 'deep' ? 'gemini-4-carbon' : mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model,
      contents: prompt.trim().slice(0, 6000),
      config: {
        systemInstruction: WED_THEORY_SYSTEM_INSTRUCTION,
      },
    });

    return NextResponse.json({ text: response.text ?? '', model });
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
