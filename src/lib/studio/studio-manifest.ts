import {
  CHAIR_STYLE_OPTIONS,
  EVENT_TYPES,
  PROP_CATALOGUE,
  SERVICE_TIERS,
  STUDIO_CEILINGS,
  STUDIO_ENTRANCES,
  STUDIO_FLOORS,
  STUDIO_SEATING,
  STUDIO_STAGES,
  STUDIO_VENUES,
  getPropCostMultiplier,
  resolveActivePalette,
  styleIntensityMultiplier,
  type EventDesignState,
  type ServiceTier,
} from './catalogue.ts';

export interface FlowerCount {
  variety: string;
  stems: number;
}

export interface SpecialBotanicalItem {
  name: string;
  quantity: string;
}

export interface ProductionManifest {
  densityLabel: string;
  flowers: FlowerCount[];
  totalStems: number;
  specialItems: SpecialBotanicalItem[];
  structures: string[];
  tableCount: number;
  chairCount: number;
  candleCount: number;
  estimatedBasePkr: number;
}

export function roundToTen(value: number): number {
  if (value <= 0) return 0;
  return Math.max(10, Math.round(value / 10) * 10);
}

export function floralDensityLabel(density: number): string {
  if (density <= 15) return 'Minimalist Touch';
  if (density <= 38) return 'Restrained Editorial';
  if (density <= 65) return 'Balanced Abundance';
  if (density <= 85) return 'Lush Botanical';
  return 'Grand Conservatory';
}

export function tableCount(guests: number, seatingId: string): number {
  const safeGuests = Math.max(20, guests);
  if (seatingId === 'velvet-banquets' || seatingId === 'royal-mirror-banquets') {
    return Math.ceil(safeGuests / 12); // Long 12-guest banquet runs
  }
  if (seatingId === 'haveli-daybeds' || seatingId === 'majlis-lounge') {
    return Math.ceil(safeGuests / 8); // Cluster low lounges & daybeds
  }
  return Math.ceil(safeGuests / 10); // Classic 10-seat round tables
}

export function roomDepthForGuests(guests: number, customHallLengthM?: number): number {
  const extraRows = Math.max(0, Math.floor((guests - 200) / 140));
  const computed = 26 + extraRows * 3.5;
  if (typeof customHallLengthM === 'number' && Number.isFinite(customHallLengthM)) {
    return Math.max(14, Math.min(48, customHallLengthM));
  }
  return computed;
}

export function computeManifest(design: EventDesignState): ProductionManifest {
  const venue = STUDIO_VENUES.find((v) => v.id === design.venueId) ?? STUDIO_VENUES[0];
  const palette = resolveActivePalette(design);
  const stage = STUDIO_STAGES.find((s) => s.id === design.stageId) ?? STUDIO_STAGES[0];
  const ceiling = STUDIO_CEILINGS.find((c) => c.id === design.ceilingId) ?? STUDIO_CEILINGS[0];
  const floor = STUDIO_FLOORS.find((f) => f.id === design.floorId) ?? STUDIO_FLOORS[0];
  const seating = STUDIO_SEATING.find((s) => s.id === design.seatingId) ?? STUDIO_SEATING[0];
  const entrance = STUDIO_ENTRANCES.find((e) => e.id === design.entranceId) ?? STUDIO_ENTRANCES[0];
  const chairSpec =
    CHAIR_STYLE_OPTIONS.find((c) => c.id === design.chairStyle) ?? CHAIR_STYLE_OPTIONS[0];

  const tables = design.layerEnabled.seating ? tableCount(design.guests, design.seatingId) : 0;
  const chairs = design.layerEnabled.seating ? design.guests : 0;
  const densityNorm = Math.max(0, Math.min(100, design.floralDensity)) / 100;
  const styleMult = styleIntensityMultiplier(design.styleVariation);
  const densityFactor = (0.25 + densityNorm * 1.45) * styleMult;

  const visibleProps = (design.placedProps ?? []).filter((p) => !p.hidden);

  const propStems = visibleProps.reduce((sum, prop) => {
    const bp = PROP_CATALOGUE.find((p) => p.id === prop.blueprintId);
    const mult = getPropCostMultiplier(prop.scale ?? 'M');
    return sum + Math.round((bp?.stemCount ?? 0) * mult);
  }, 0);
  const propCandles = visibleProps.reduce((sum, prop) => {
    const bp = PROP_CATALOGUE.find((p) => p.id === prop.blueprintId);
    return sum + (bp?.candleCount ?? 0);
  }, 0);
  const propCostPkr = visibleProps.reduce((sum, prop) => {
    const bp = PROP_CATALOGUE.find((p) => p.id === prop.blueprintId);
    const mult = getPropCostMultiplier(prop.scale ?? 'M');
    return sum + Math.round((bp?.costPKR ?? 0) * mult);
  }, 0);

  const stageStems = design.layerEnabled.stage
    ? (stage.baseStems ?? 850) * densityFactor
    : 0;
  const ceilingStems =
    design.layerEnabled.ceiling ? (ceiling.baseStems ?? 0) * densityFactor : 0;
  const floorStems =
    design.layerEnabled.floor ? (floor.baseStems ?? 0) * densityFactor : 0;
  const entranceStems = design.layerEnabled.entrance
    ? (entrance.baseStems ?? 260) * densityFactor
    : 0;
  const tableStems =
    design.layerEnabled.seating && design.centrepieces !== 'none'
      ? tables * (design.centrepieces === 'tall' ? 54 : 38) * densityFactor
      : 0;
  const aisleStems = design.aisleMarkers === 'floral' ? 280 * densityFactor : 0;

  const rawTotalStems = Math.max(
    60,
    stageStems + ceilingStems + floorStems + entranceStems + tableStems + aisleStems + propStems
  );

  const recipe = palette.recipe;
  const varietyCandidates: FlowerCount[] = [
    { variety: 'Garden Roses', stems: roundToTen(rawTotalStems * recipe.roses) },
    { variety: "Baby's Breath", stems: roundToTen(rawTotalStems * recipe.babysBreath) },
    { variety: 'Marigolds (Genda)', stems: roundToTen(rawTotalStems * recipe.marigolds) },
    { variety: 'Peonies', stems: roundToTen(rawTotalStems * recipe.peonies) },
    { variety: 'Hydrangeas', stems: roundToTen(rawTotalStems * recipe.hydrangeas) },
    { variety: 'Foliage & Ruscus', stems: roundToTen(rawTotalStems * recipe.greenery) },
  ];
  const flowers = varietyCandidates.filter((f) => f.stems > 0);
  const totalStems = flowers.reduce((acc, f) => acc + f.stems, 0);

  const specialItems: SpecialBotanicalItem[] = [];
  if (
    design.paletteId === 'marigold-fuchsia' ||
    design.stageId === 'marigold-jhoola' ||
    design.stageId === 'garlanded-mandap'
  ) {
    const strands = roundToTen(180 * densityFactor);
    const kg = Math.max(5, Math.round(strands * 0.45));
    specialItems.push({
      name: 'Fresh Marigold (Genda) Strands',
      quantity: `${strands} strands (${kg} kg)`,
    });
  }
  if (design.layerEnabled.ceiling && design.ceilingId === 'suspended-wisteria') {
    const drops = roundToTen(220 * densityFactor);
    specialItems.push({
      name: 'Suspended Wisteria Drops',
      quantity: `${drops} overhead drops`,
    });
  }
  if (design.petalDrop || design.floorId === 'rose-petal-carpet') {
    const petalKg = Math.round(25 + (design.guests / 100) * 8);
    specialItems.push({
      name: 'Fresh Rose Petals (Aisle & Drop)',
      quantity: `${petalKg} kg`,
    });
  }

  const candles =
    (design.candlelight ? Math.max(24, tables * 6 + 20) : 0) +
    (design.aisleMarkers === 'lantern' ? 12 : design.aisleMarkers === 'candelabra' ? 30 : 0) +
    propCandles;

  if (candles > 0) {
    specialItems.push({
      name: 'Beeswax Tapers & Glass Hurricanes',
      quantity: `${candles} candles`,
    });
  }

  if (design.coldSparklers) {
    specialItems.push({ name: 'Cold Sparkler Fountains', quantity: '8 synchronized units' });
  }
  if (design.lowFog) {
    specialItems.push({ name: 'Dry-Ice Low Cloud Effect', quantity: '2 ballroom foggers' });
  }
  if (design.confetti) {
    specialItems.push({ name: 'Gold & Ivory Biodegradable Confetti', quantity: '6 cannons' });
  }

  const structures: string[] = [];
  if (design.layerEnabled.stage) {
    structures.push('Stage plinth: 11 m × 5 m skirted timber deck');
    structures.push(`Stage centerpiece build: ${stage.name}`);
  }
  if (design.layerEnabled.floor && design.floorId !== 'natural-lawn') {
    structures.push(`Flooring & 18 m aisle panels: ${floor.name}`);
  }
  if (
    (venue.hasTruss || design.farmhouseMarquee) &&
    design.layerEnabled.ceiling &&
    design.ceilingId !== 'open-sky'
  ) {
    structures.push(`Truss canopy & rigging: 20 m span (${ceiling.name})`);
  } else if (design.layerEnabled.ceiling && design.ceilingId !== 'open-sky') {
    structures.push(`Ceiling installation: ${ceiling.name}`);
  }
  if (venue.id === 'bedian-farmhouse' && design.farmhouseMarquee) {
    structures.push('Clear-span white courtyard marquee pavilion');
  }
  if (design.layerEnabled.entrance) {
    structures.push(`Entrance structure: ${entrance.name}`);
  }
  if (design.layerEnabled.seating) {
    structures.push(
      `Seating: ${tables} ${seating.name.toLowerCase()} tables · ${chairs} ${chairSpec.label} chairs`
    );
  }
  if (visibleProps.length > 0) {
    const propNames = visibleProps
      .slice(0, 4)
      .map((p) => PROP_CATALOGUE.find((b) => b.id === p.blueprintId)?.name ?? p.blueprintId)
      .join(', ');
    const more = visibleProps.length > 4 ? ` +${visibleProps.length - 4} more` : '';
    structures.push(`Custom floor props (${visibleProps.length}): ${propNames}${more}`);
  }

  if (design.weather === 'rain' && venue.type === 'outdoor') {
    specialItems.push({
      name: 'Clear-Top Rain Contingency & Umbrellas',
      quantity: 'Perimeter covered walkways + 24 guest umbrellas',
    });
  }
  if (design.monogram?.enabled) {
    specialItems.push({
      name: `Bespoke Couple Monogram (${design.monogram.initials})`,
      quantity: `Gobo & ${design.monogram.placement === 'all' ? 'crest + board' : design.monogram.placement}`,
    });
  }

  const floralCost = Math.round(totalStems * 195);
  const perGuestCost = design.layerEnabled.seating
    ? design.guests * chairSpec.costPerChairPKR
    : 0;
  const fxCost =
    (design.coldSparklers ? 65000 : 0) +
    (design.lowFog ? 45000 : 0) +
    (design.confetti ? 35000 : 0) +
    (design.monogram?.enabled ? 38000 : 0) +
    (design.farmhouseMarquee && (venue.id === 'bedian-farmhouse' || venue.id === 'gulberg-home')
      ? 320000
      : 0) +
    (design.weather === 'rain' && venue.type === 'outdoor' ? 145000 : 0);

  const layerBaseCost =
    (design.layerEnabled.stage ? stage.costPKR : 0) +
    (design.layerEnabled.ceiling ? ceiling.costPKR : 0) +
    (design.layerEnabled.floor ? floor.costPKR : 0) +
    (design.layerEnabled.seating ? seating.costPKR : 0) +
    (design.layerEnabled.entrance ? entrance.costPKR : 0);
  const styleFinishingAdj = Math.round(layerBaseCost * (styleMult - 1) * 0.35);

  const estimatedBasePkr =
    layerBaseCost +
    styleFinishingAdj +
    (venue.hasTruss && design.layerEnabled.ceiling && design.ceilingId !== 'open-sky' ? 185000 : 0) +
    floralCost +
    perGuestCost +
    propCostPkr +
    fxCost;

  return {
    densityLabel: floralDensityLabel(design.floralDensity),
    flowers,
    totalStems,
    specialItems,
    structures,
    tableCount: tables,
    chairCount: chairs,
    candleCount: candles,
    estimatedBasePkr,
  };
}

export type PkrBracket =
  | 'Under 500,000'
  | '500,000–1,500,000'
  | '1,500,000–3,000,000'
  | '3,000,000–6,000,000'
  | '6,000,000 and above';

export function mapPkrToBracket(amount: number): PkrBracket {
  if (amount < 500000) return 'Under 500,000';
  if (amount < 1500000) return '500,000–1,500,000';
  if (amount < 3000000) return '1,500,000–3,000,000';
  if (amount < 6000000) return '3,000,000–6,000,000';
  return '6,000,000 and above';
}

export function estimateProposalPkr(
  events: readonly EventDesignState[],
  tierId: ServiceTier['id']
): {
  rawTotal: number;
  lowEstimate: number;
  highEstimate: number;
  bracket: PkrBracket;
  tier: ServiceTier;
} {
  const tier = SERVICE_TIERS.find((t) => t.id === tierId) ?? SERVICE_TIERS[0];
  const baseSum = events.reduce((sum, evt) => sum + computeManifest(evt).estimatedBasePkr, 0);
  const rawTotal = Math.round(baseSum * (1 + tier.markup));
  const lowEstimate = Math.round((rawTotal * 0.9) / 10000) * 10000;
  const highEstimate = Math.round((rawTotal * 1.12) / 10000) * 10000;
  return {
    rawTotal,
    lowEstimate,
    highEstimate,
    bracket: mapPkrToBracket(rawTotal),
    tier,
  };
}

export function formatManifestText(design: EventDesignState): string {
  const manifest = computeManifest(design);
  const lines = [
    `The Wed Theory Events — Botanical & Production Manifest (${design.eventName})`,
    `Guests: ${design.guests} | Floral Density: ${manifest.densityLabel} (${design.floralDensity}%)`,
    '',
    'Botanical Stem Estimate (rounded to 10):',
    ...manifest.flowers.map((f) => `- ${f.variety}: ${f.stems.toLocaleString()} stems`),
    `Total Stems: ${manifest.totalStems.toLocaleString()}`,
  ];
  if (manifest.specialItems.length > 0) {
    lines.push('', 'Special Botanical, Candlelight & Effects:');
    manifest.specialItems.forEach((item) => lines.push(`- ${item.name}: ${item.quantity}`));
  }
  lines.push('', 'Structures & Fabrication:');
  manifest.structures.forEach((s) => lines.push(`- ${s}`));
  return lines.join('\n');
}

export function describeDesignInWords(design: EventDesignState): string {
  const venue = STUDIO_VENUES.find((v) => v.id === design.venueId)?.name ?? 'Lahore venue';
  const stage = STUDIO_STAGES.find((s) => s.id === design.stageId)?.name ?? 'Feature stage';
  const ceiling = STUDIO_CEILINGS.find((c) => c.id === design.ceilingId)?.name ?? 'Open sky';
  const palette = resolveActivePalette(design).name;
  const evtType = EVENT_TYPES.find((e) => e.id === design.eventTypeId)?.name ?? design.eventName;
  const variation = design.styleVariation ?? 'signature';
  return `${evtType} (${variation}) at ${venue}, ${palette} palette, ${stage}, ${ceiling}, arranged for ${design.guests} guests at ${design.floralDensity}% floral density.`;
}
