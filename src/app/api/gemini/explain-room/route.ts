import { NextResponse } from 'next/server';
import {
  WED_THEORY_SYSTEM_INSTRUCTION,
  checkGeminiRateLimit,
  extractGeminiError,
  getAiClient,
  hasJsonContentType,
  ThinkingLevel,
  Type,
} from '@/lib/studio/gemini-server';

export async function POST(req: Request) {
  if (!hasJsonContentType(req)) {
    return NextResponse.json({ error: 'Unsupported content type.' }, { status: 415 });
  }
  const rate = await checkGeminiRateLimit(req, 'explain-room', 20, 100, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { designSpec } = (await req.json()) as { designSpec?: Record<string, unknown> };
    const safeSpec = {
      venueId: typeof designSpec?.venueId === 'string' ? designSpec.venueId : 'lahore-fort',
      vibeId: typeof designSpec?.vibeId === 'string' ? designSpec.vibeId : 'candlelit-classic',
      paletteId: typeof designSpec?.paletteId === 'string' ? designSpec.paletteId : 'ivory-champagne',
      stageId: typeof designSpec?.stageId === 'string' ? designSpec.stageId : 'haveli-drape-sage',
      ceilingId:
        typeof designSpec?.ceilingId === 'string' ? designSpec.ceilingId : 'crystal-chandeliers',
      floorId: typeof designSpec?.floorId === 'string' ? designSpec.floorId : 'glossy-acrylic',
      seatingId: typeof designSpec?.seatingId === 'string' ? designSpec.seatingId : 'velvet-banquets',
      floralDensity: typeof designSpec?.floralDensity === 'number' ? designSpec.floralDensity : 65,
      dayToNight: typeof designSpec?.dayToNight === 'number' ? designSpec.dayToNight : 78,
      guests: typeof designSpec?.guests === 'number' ? designSpec.guests : 250,
    };

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Explain why this event room specification works harmoniously for a Lahore celebration (no PII): ${JSON.stringify(safeSpec)}`,
      config: {
        systemInstruction: WED_THEORY_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lighting: { type: Type.STRING },
            botanicals: { type: Type.STRING },
            circulation: { type: Type.STRING },
            summary: { type: Type.STRING },
          },
          required: ['lighting', 'botanicals', 'circulation', 'summary'],
        },
      },
    });

    const parsed = JSON.parse(response.text?.trim() || '{}') as Record<string, unknown>;
    return NextResponse.json({
      lighting: typeof parsed.lighting === 'string' ? parsed.lighting : '',
      botanicals: typeof parsed.botanicals === 'string' ? parsed.botanicals : '',
      circulation: typeof parsed.circulation === 'string' ? parsed.circulation : '',
      summary: typeof parsed.summary === 'string' ? parsed.summary : '',
    });
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
