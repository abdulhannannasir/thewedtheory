import { NextResponse } from 'next/server';
import {
  STUDIO_CEILINGS,
  STUDIO_ENTRANCES,
  STUDIO_FLOORS,
  STUDIO_PALETTES,
  STUDIO_SEATING,
  STUDIO_STAGES,
  STUDIO_VIBES,
} from '@/lib/studio/catalogue';
import {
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
  const rate = await checkGeminiRateLimit(req, 'refine-room', 10, 50, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { instruction, designSpec } = (await req.json()) as {
      instruction?: unknown;
      designSpec?: Record<string, unknown>;
    };
    if (typeof instruction !== 'string' || !instruction.trim()) {
      return NextResponse.json({ error: 'Refinement instruction is required.' }, { status: 400 });
    }

    const vibeIds = STUDIO_VIBES.map((v) => v.id);
    const paletteIds = STUDIO_PALETTES.map((p) => p.id);
    const stageIds = STUDIO_STAGES.map((s) => s.id);
    const ceilingIds = STUDIO_CEILINGS.map((c) => c.id);
    const floorIds = STUDIO_FLOORS.map((f) => f.id);
    const seatingIds = STUDIO_SEATING.map((s) => s.id);
    const entranceIds = STUDIO_ENTRANCES.map((e) => e.id);

    // Extract strictly non-PII architectural fields only.
    const safeSpec = {
      vibeId: typeof designSpec?.vibeId === 'string' ? designSpec.vibeId : 'candlelit-classic',
      paletteId: typeof designSpec?.paletteId === 'string' ? designSpec.paletteId : 'ivory-champagne',
      stageId: typeof designSpec?.stageId === 'string' ? designSpec.stageId : 'haveli-drape-sage',
      ceilingId:
        typeof designSpec?.ceilingId === 'string' ? designSpec.ceilingId : 'crystal-chandeliers',
      floorId: typeof designSpec?.floorId === 'string' ? designSpec.floorId : 'glossy-acrylic',
      seatingId: typeof designSpec?.seatingId === 'string' ? designSpec.seatingId : 'velvet-banquets',
      entranceId: typeof designSpec?.entranceId === 'string' ? designSpec.entranceId : 'pearl-drape',
      floralDensity: typeof designSpec?.floralDensity === 'number' ? designSpec.floralDensity : 65,
      dayToNight: typeof designSpec?.dayToNight === 'number' ? designSpec.dayToNight : 78,
      guests: typeof designSpec?.guests === 'number' ? designSpec.guests : 250,
    };

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Current studio room spec (no PII): ${JSON.stringify(safeSpec)}\n\nClient refinement instruction: "${instruction.trim().slice(0, 600)}"\nReturn cohesive refinements using ONLY enum IDs.`,
      config: {
        systemInstruction:
          'You are the creative director at The Wed Theory Events in Lahore. Adjust only the architectural, lighting, palette, or floral fields needed to fulfill the refinement instruction while preserving coherent taste.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vibe: { type: Type.STRING, enum: vibeIds },
            palette: { type: Type.STRING, enum: paletteIds },
            stage: { type: Type.STRING, enum: stageIds },
            ceiling: { type: Type.STRING, enum: ceilingIds },
            floor: { type: Type.STRING, enum: floorIds },
            seating: { type: Type.STRING, enum: seatingIds },
            entrance: { type: Type.STRING, enum: entranceIds },
            candlelight: { type: Type.BOOLEAN },
            petalDrop: { type: Type.BOOLEAN },
            coldSparklers: { type: Type.BOOLEAN },
            lowFog: { type: Type.BOOLEAN },
            density: { type: Type.NUMBER },
            time: { type: Type.NUMBER },
            explanation: { type: Type.STRING },
          },
          required: ['explanation'],
        },
      },
    });

    const parsed = JSON.parse(response.text?.trim() || '{}') as Record<string, unknown>;
    const pick = (val: unknown, allowed: readonly string[]) =>
      typeof val === 'string' && allowed.includes(val) ? val : undefined;
    const clampNum = (val: unknown, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : undefined;

    return NextResponse.json({
      vibe: pick(parsed.vibe, vibeIds),
      palette: pick(parsed.palette, paletteIds),
      stage: pick(parsed.stage, stageIds),
      ceiling: pick(parsed.ceiling, ceilingIds),
      floor: pick(parsed.floor, floorIds),
      seating: pick(parsed.seating, seatingIds),
      entrance: pick(parsed.entrance, entranceIds),
      candlelight: typeof parsed.candlelight === 'boolean' ? parsed.candlelight : undefined,
      petalDrop: typeof parsed.petalDrop === 'boolean' ? parsed.petalDrop : undefined,
      coldSparklers: typeof parsed.coldSparklers === 'boolean' ? parsed.coldSparklers : undefined,
      lowFog: typeof parsed.lowFog === 'boolean' ? parsed.lowFog : undefined,
      density: clampNum(parsed.density, 0, 1),
      time: clampNum(parsed.time, 0, 1),
      explanation:
        typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation.trim().slice(0, 260)
          : 'Refined room atmosphere, florals, and lighting warmth.',
    });
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
