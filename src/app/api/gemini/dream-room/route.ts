import { NextResponse } from 'next/server';
import {
  AISLE_MARKER_OPTIONS,
  CENTREPIECE_OPTIONS,
  CHAIR_STYLE_OPTIONS,
  COUPLE_SEATING_OPTIONS,
  EVENT_TYPES,
  PROP_CATALOGUE,
  STUDIO_CEILINGS,
  STUDIO_ENTRANCES,
  STUDIO_FLOORS,
  STUDIO_PALETTES,
  STUDIO_SEATING,
  STUDIO_STAGES,
  STUDIO_VENUES,
  STUDIO_VIBES,
  TABLE_LINEN_OPTIONS,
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
  const rate = await checkGeminiRateLimit(req, 'dream-room', 10, 50, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { description } = (await req.json()) as { description?: unknown };
    if (typeof description !== 'string' || !description.trim()) {
      return NextResponse.json(
        { error: 'Please describe your dream event room first.' },
        { status: 400 }
      );
    }

    const eventTypeIds = EVENT_TYPES.map((e) => e.id);
    const venueIds = STUDIO_VENUES.filter(
      (v) => v.id !== 'custom-photo' && v.id !== 'custom-hall'
    ).map((v) => v.id);
    const weatherIds = ['clear', 'cloudy', 'starry', 'moonlit', 'rain'];
    const seasonIds = ['spring', 'summer', 'autumn', 'winter'];
    const vibeIds = STUDIO_VIBES.map((v) => v.id);
    const variationIds = ['minimal', 'signature', 'maximal'];
    const paletteIds = STUDIO_PALETTES.map((p) => p.id);
    const stageIds = STUDIO_STAGES.map((s) => s.id);
    const ceilingIds = STUDIO_CEILINGS.map((c) => c.id);
    const floorIds = STUDIO_FLOORS.map((f) => f.id);
    const seatingIds = STUDIO_SEATING.map((s) => s.id);
    const entranceIds = STUDIO_ENTRANCES.map((e) => e.id);
    const coupleIds = COUPLE_SEATING_OPTIONS.map((c) => c.id);
    const aisleIds = AISLE_MARKER_OPTIONS.map((a) => a.id);
    const centrepieceIds = CENTREPIECE_OPTIONS.map((c) => c.id);
    const chairIds = CHAIR_STYLE_OPTIONS.map((c) => c.id);
    const linenIds = TABLE_LINEN_OPTIONS.map((l) => l.id);
    const propIds = PROP_CATALOGUE.map((p) => p.id);

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Translate this client room description into exact studio option IDs for The Wed Theory Events (Lahore). Never invent IDs outside the schema enums.\n\nDescription: ${description.trim().slice(0, 1200)}`,
      config: {
        systemInstruction:
          'You are the creative director at The Wed Theory Events in Lahore. Pick cohesive eventType, styleVariation (minimal/signature/maximal), luxury architectural, botanical, and lighting choices matching the mood described. Provide density (0.0 to 1.0), time (0.0 daytime to 1.0 night), realistic guest count (50-1500), and a calm one-sentence editorial explanation.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            eventType: { type: Type.STRING, enum: eventTypeIds },
            venue: { type: Type.STRING, enum: venueIds },
            weather: { type: Type.STRING, enum: weatherIds },
            season: { type: Type.STRING, enum: seasonIds },
            vibe: { type: Type.STRING, enum: vibeIds },
            styleVariation: { type: Type.STRING, enum: variationIds },
            palette: { type: Type.STRING, enum: paletteIds },
            stage: { type: Type.STRING, enum: stageIds },
            ceiling: { type: Type.STRING, enum: ceilingIds },
            floor: { type: Type.STRING, enum: floorIds },
            seating: { type: Type.STRING, enum: seatingIds },
            entrance: { type: Type.STRING, enum: entranceIds },
            coupleSeating: { type: Type.STRING, enum: coupleIds },
            aisleMarkers: { type: Type.STRING, enum: aisleIds },
            centrepieces: { type: Type.STRING, enum: centrepieceIds },
            chairStyle: { type: Type.STRING, enum: chairIds },
            tableLinen: { type: Type.STRING, enum: linenIds },
            candlelight: { type: Type.BOOLEAN },
            petalDrop: { type: Type.BOOLEAN },
            coldSparklers: { type: Type.BOOLEAN },
            lowFog: { type: Type.BOOLEAN },
            confetti: { type: Type.BOOLEAN },
            density: { type: Type.NUMBER, description: '0.0 (minimal) to 1.0 (abundant)' },
            time: { type: Type.NUMBER, description: '0.0 (daylight) to 1.0 (night)' },
            guests: { type: Type.NUMBER, description: '50 to 1500 rounded by 10' },
            suggestedProps: {
              type: Type.ARRAY,
              items: { type: Type.STRING, enum: propIds },
              description:
                'Up to 3 signature floor props (such as mocktail bar, 360 booth, swing, neon sign) matching the event.',
            },
            explanation: {
              type: Type.STRING,
              description: 'Concise one-line explanation of these room choices.',
            },
          },
          required: [
            'venue',
            'vibe',
            'palette',
            'stage',
            'ceiling',
            'floor',
            'seating',
            'entrance',
            'density',
            'time',
            'guests',
            'explanation',
          ],
        },
      },
    });

    const rawText = response.text?.trim() || '{}';
    const parsed = JSON.parse(rawText) as Record<string, unknown>;

    const pick = (val: unknown, allowed: readonly string[]) =>
      typeof val === 'string' && allowed.includes(val) ? val : undefined;
    const clampNum = (val: unknown, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : undefined;

    const sanitized = {
      eventType: pick(parsed.eventType, eventTypeIds),
      venue: pick(parsed.venue, venueIds),
      weather: pick(parsed.weather, weatherIds),
      season: pick(parsed.season, seasonIds),
      vibe: pick(parsed.vibe, vibeIds),
      styleVariation: pick(parsed.styleVariation, variationIds),
      palette: pick(parsed.palette, paletteIds),
      stage: pick(parsed.stage, stageIds),
      ceiling: pick(parsed.ceiling, ceilingIds),
      floor: pick(parsed.floor, floorIds),
      seating: pick(parsed.seating, seatingIds),
      entrance: pick(parsed.entrance, entranceIds),
      coupleSeating: pick(parsed.coupleSeating, coupleIds),
      aisleMarkers: pick(parsed.aisleMarkers, aisleIds),
      centrepieces: pick(parsed.centrepieces, centrepieceIds),
      chairStyle: pick(parsed.chairStyle, chairIds),
      tableLinen: pick(parsed.tableLinen, linenIds),
      candlelight: typeof parsed.candlelight === 'boolean' ? parsed.candlelight : undefined,
      petalDrop: typeof parsed.petalDrop === 'boolean' ? parsed.petalDrop : undefined,
      coldSparklers: typeof parsed.coldSparklers === 'boolean' ? parsed.coldSparklers : undefined,
      lowFog: typeof parsed.lowFog === 'boolean' ? parsed.lowFog : undefined,
      confetti: typeof parsed.confetti === 'boolean' ? parsed.confetti : undefined,
      density: clampNum(parsed.density, 0, 1),
      time: clampNum(parsed.time, 0, 1),
      guests: clampNum(parsed.guests, 50, 1500),
      suggestedProps: Array.isArray(parsed.suggestedProps)
        ? parsed.suggestedProps
            .filter((id): id is string => typeof id === 'string' && propIds.includes(id))
            .slice(0, 3)
        : undefined,
      explanation:
        typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation.trim().slice(0, 260)
          : 'Balanced lighting, floral proportion, and venue architecture selected.',
    };

    return NextResponse.json(sanitized);
  } catch (err) {
    const parsed = extractGeminiError(err);
    return NextResponse.json({ error: parsed.message }, { status: parsed.status });
  }
}
