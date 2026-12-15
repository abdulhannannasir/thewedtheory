import LZString from 'lz-string';
import {
  STUDIO_CEILINGS,
  STUDIO_FLOORS,
  STUDIO_PALETTES,
  STUDIO_SEATING,
  STUDIO_STAGES,
  STUDIO_VENUES,
  STUDIO_VIBES,
  type EventDesignState,
} from './catalogue.ts';
import { computeManifest } from './studio-manifest.ts';

export interface NamedVersion {
  id: string;
  name: string;
  createdAt: string;
  authorNote: string;
  design: EventDesignState;
}

export interface DesignDiffItem {
  field: string;
  label: string;
  before: string;
  after: string;
}

export interface PaymentMilestone {
  label: string;
  percent: number;
  amountPkr: number;
}

export interface RiggingSafetyAudit {
  totalKg: number;
  maxRecommendedKg: number;
  status: 'safe' | 'caution' | 'overload';
  warning: string | null;
}

export interface TwtProjectFile {
  format: 'twt-studio-project';
  version: 2;
  exportedAt: string;
  events: EventDesignState[];
  namedVersions?: NamedVersion[];
}

export function encodeShareFragment(events: readonly EventDesignState[]): string {
  // Never include personal client contact details or photos in share URLs
  const stripped = events.map((ev) => ({
    ...ev,
    customPhoto: { ...ev.customPhoto, dataUrl: null },
    seatingAssignments: {},
  }));
  const json = JSON.stringify({ v: 2, events: stripped });
  return `share=${LZString.compressToEncodedURIComponent(json)}`;
}

export function decodeShareFragment(hashOrFragment: string): EventDesignState[] | null {
  try {
    const clean = hashOrFragment.replace(/^#/, '');
    const match = clean.match(/(?:^|&)share=([^&]+)/);
    if (!match?.[1]) return null;
    const decompressed = LZString.decompressFromEncodedURIComponent(match[1]);
    if (!decompressed) return null;
    const parsed = JSON.parse(decompressed) as { v?: number; events?: EventDesignState[] };
    if (!Array.isArray(parsed.events) || parsed.events.length === 0) return null;
    return parsed.events;
  } catch {
    return null;
  }
}

export function serializeTwtProject(
  events: readonly EventDesignState[],
  namedVersions: readonly NamedVersion[] = []
): string {
  const payload: TwtProjectFile = {
    format: 'twt-studio-project',
    version: 2,
    exportedAt: new Date().toISOString(),
    events: [...events],
    namedVersions: [...namedVersions],
  };
  return JSON.stringify(payload, null, 2);
}

export function parseTwtProject(rawJson: string): TwtProjectFile | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<TwtProjectFile>;
    if (
      parsed.format !== 'twt-studio-project' ||
      !Array.isArray(parsed.events) ||
      parsed.events.length === 0
    ) {
      return null;
    }
    return {
      format: 'twt-studio-project',
      version: 2,
      exportedAt: parsed.exportedAt || new Date().toISOString(),
      events: parsed.events,
      namedVersions: Array.isArray(parsed.namedVersions) ? parsed.namedVersions : [],
    };
  } catch {
    return null;
  }
}

export function diffDesignVersions(
  beforeDesign: EventDesignState,
  afterDesign: EventDesignState
): { diffs: DesignDiffItem[]; costDeltaPkr: number } {
  const nameOf = <T extends { id: string; name: string }>(arr: readonly T[], id: string) =>
    arr.find((x) => x.id === id)?.name ?? id;

  const pairs: Array<[string, string, string, string]> = [
    ['venueId', 'Venue', nameOf(STUDIO_VENUES, beforeDesign.venueId), nameOf(STUDIO_VENUES, afterDesign.venueId)],
    ['vibeId', 'Vibe', nameOf(STUDIO_VIBES, beforeDesign.vibeId), nameOf(STUDIO_VIBES, afterDesign.vibeId)],
    ['paletteId', 'Palette', nameOf(STUDIO_PALETTES, beforeDesign.paletteId), nameOf(STUDIO_PALETTES, afterDesign.paletteId)],
    ['stageId', 'Stage', nameOf(STUDIO_STAGES, beforeDesign.stageId), nameOf(STUDIO_STAGES, afterDesign.stageId)],
    ['ceilingId', 'Ceiling', nameOf(STUDIO_CEILINGS, beforeDesign.ceilingId), nameOf(STUDIO_CEILINGS, afterDesign.ceilingId)],
    ['floorId', 'Floor & Aisle', nameOf(STUDIO_FLOORS, beforeDesign.floorId), nameOf(STUDIO_FLOORS, afterDesign.floorId)],
    ['seatingId', 'Seating', nameOf(STUDIO_SEATING, beforeDesign.seatingId), nameOf(STUDIO_SEATING, afterDesign.seatingId)],
    ['guests', 'Guest Count', `${beforeDesign.guests}`, `${afterDesign.guests}`],
    ['floralDensity', 'Floral Density', `${beforeDesign.floralDensity}%`, `${afterDesign.floralDensity}%`],
    ['dayToNight', 'Day-to-Night', `${beforeDesign.dayToNight}%`, `${afterDesign.dayToNight}%`],
    ['placedProps', 'Placed Props', `${beforeDesign.placedProps.length}`, `${afterDesign.placedProps.length}`],
    ['monogram', 'Monogram', beforeDesign.monogram?.enabled ? beforeDesign.monogram.initials : 'Off', afterDesign.monogram?.enabled ? afterDesign.monogram.initials : 'Off'],
  ];

  const diffs: DesignDiffItem[] = [];
  for (const [field, label, before, after] of pairs) {
    if (before !== after) {
      diffs.push({ field, label, before, after });
    }
  }

  const costBefore = computeManifest(beforeDesign).estimatedBasePkr;
  const costAfter = computeManifest(afterDesign).estimatedBasePkr;
  return {
    diffs,
    costDeltaPkr: costAfter - costBefore,
  };
}

export function computePaymentMilestones(totalPkr: number): PaymentMilestone[] {
  const safeTotal = Math.max(0, Math.round(totalPkr));
  const booking = Math.round(safeTotal * 0.5);
  const preEvent = Math.round(safeTotal * 0.4);
  const handover = Math.max(0, safeTotal - booking - preEvent);
  return [
    { label: 'Booking & Date Lock Retainer (50%)', percent: 50, amountPkr: booking },
    { label: 'Pre-Event Floral & Fabrication (40%)', percent: 40, amountPkr: preEvent },
    { label: 'Final On-Site Handover (10%)', percent: 10, amountPkr: handover },
  ];
}

const CEILING_RIG_WEIGHT_KG: Record<string, number> = {
  'open-sky': 0,
  'fairy-canopy': 95,
  'festoon-bulbs': 115,
  'ribbon-canopy': 85,
  'draped-silk': 160,
  'gota-strands': 195,
  'hanging-lanterns': 285,
  'mirror-disco-cluster': 320,
  'suspended-wisteria': 390,
  'floral-ring-halo': 460,
  'crystal-chandeliers': 540,
};

export function computeRiggingLoadKg(design: EventDesignState): RiggingSafetyAudit {
  if (!design.layerEnabled.ceiling || design.ceilingId === 'open-sky') {
    return {
      totalKg: 0,
      maxRecommendedKg: 800,
      status: 'safe',
      warning: null,
    };
  }

  const venue = STUDIO_VENUES.find((v) => v.id === design.venueId);
  const maxRecommendedKg =
    design.farmhouseMarquee || design.venueId === 'avelon-marquee'
      ? 420
      : venue?.type === 'outdoor'
        ? 550
        : 800;

  const baseKg = CEILING_RIG_WEIGHT_KG[design.ceilingId] ?? 180;
  const densityKg =
    design.ceilingId === 'suspended-wisteria' || design.ceilingId === 'floral-ring-halo'
      ? Math.round((design.floralDensity / 100) * 140)
      : 0;
  const ceilingPropsCount = design.placedProps.filter(
    (p) => !p.hidden && p.blueprintId.startsWith('ceil-')
  ).length;
  const extraRigKg = ceilingPropsCount * 42;

  const totalKg = baseKg + densityKg + extraRigKg;
  const ratio = totalKg / maxRecommendedKg;

  if (ratio > 1) {
    return {
      totalKg,
      maxRecommendedKg,
      status: 'overload',
      warning: `Suspended load (${totalKg} kg) exceeds ${maxRecommendedKg} kg truss rating — add secondary ground-supported goalposts.`,
    };
  }
  if (ratio >= 0.78) {
    return {
      totalKg,
      maxRecommendedKg,
      status: 'caution',
      warning: `Elevated overhead load (${totalKg} / ${maxRecommendedKg} kg) — verify venue structural anchor points before rigging.`,
    };
  }
  return {
    totalKg,
    maxRecommendedKg,
    status: 'safe',
    warning: null,
  };
}

export function applyPlannerPricing(
  basePkr: number,
  marginPercent: number,
  customAdjustmentPkr: number
): number {
  const safeMargin = Math.max(-25, Math.min(80, marginPercent));
  return Math.max(0, Math.round(basePkr * (1 + safeMargin / 100) + customAdjustmentPkr));
}
