import { NextResponse } from 'next/server';
import {
  ALLOWED_TEXT_MODELS,
  WED_THEORY_SYSTEM_INSTRUCTION,
  checkGeminiRateLimit,
  extractGeminiError,
  getAiClient,
  hasJsonContentType,
  ThinkingLevel,
} from '@/lib/studio/gemini-server';

export async function POST(req: Request) {
  if (!hasJsonContentType(req)) {
    return NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 });
  }
  const rate = await checkGeminiRateLimit(req, 'chat', 20, 100, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { message, history, model, studioContext } = (await req.json()) as {
      message?: unknown;
      history?: unknown;
      model?: unknown;
      studioContext?: unknown;
    };

    if (typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });
    }

    const selectedModel =
      typeof model === 'string' && ALLOWED_TEXT_MODELS.has(model) ? model : 'gemini-4-hydrogen';

    const ai = getAiClient();
    const safeHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(history)) {
      for (const turn of history.slice(-16)) {
        if (
          turn &&
          typeof turn === 'object' &&
          ((turn as { role?: unknown }).role === 'user' ||
            (turn as { role?: unknown }).role === 'model') &&
          typeof (turn as { text?: unknown }).text === 'string'
        ) {
          safeHistory.push({
            role: (turn as { role: 'user' | 'model' }).role,
            parts: [{ text: (turn as { text: string }).text.slice(0, 4000) }],
          });
        }
      }
    }

    const contextNote =
      typeof studioContext === 'string' && studioContext.trim()
        ? `\n\nCurrent client studio context:\n${studioContext.slice(0, 2000)}`
        : '';

    const chat = ai.chats.create({
      model: selectedModel,
      history: safeHistory,
      config: {
        systemInstruction: WED_THEORY_SYSTEM_INSTRUCTION + contextNote,
        ...(selectedModel === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      },
    });

    const response = await chat.sendMessage({ message: message.trim().slice(0, 4000) });
    return NextResponse.json({ text: response.text ?? '', model: selectedModel });
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
