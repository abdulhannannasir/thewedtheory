import { create } from 'zustand';
import {
  AISLE_MARKER_OPTIONS,
  CENTREPIECE_OPTIONS,
  CHAIR_STYLE_OPTIONS,
  COUPLE_SEATING_OPTIONS,
  DESIGN_SCHEMA_VERSION,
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
  createDefaultDesign,
  type CameraPresetId,
  type CustomHallConfig,
  type CustomPaletteConfig,
  type EventDesignState,
  type MonogramConfig,
  type PlacedProp,
  type PropBlueprintId,
  type PropScale,
  type QualityTier,
  type SavedConcept,
  type SeasonType,
  type ServiceTier,
  type StyleVariation,
  type WeatherType,
  findPropBlueprint,
} from './catalogue.ts';
import { tableCount, computeManifest } from './studio-manifest.ts';
import {
  autoArrangeProps,
  mirrorPropsSymmetry,
  type TableFootprint,
} from './floor-plan-utils.ts';
import { QUICK_TEMPLATES, type RemixLook } from './templates-catalogue.ts';
import {
  decodeShareFragment,
  type NamedVersion,
} from './studio-export-utils.ts';

export type PhotoLensMm = 24 | 35 | 50 | 85;

export interface PhotoModeSettings {
  active: boolean;
  lensMm: PhotoLensMm;
  focusDistance: number; // metres
  apertureBokeh: number; // 0..8
  exposure: number; // 0.7..1.5
  showWatermark: boolean;
}

export type CameraMode = 'orbit' | 'walk' | 'tour';
export type SelectableLayerId =
  | 'stage'
  | 'ceiling'
  | 'floor'
  | 'seating'
  | 'entrance'
  | 'couple'
  | 'aisle'
  | 'centrepieces';

export interface ProposalState {
  clientName: string;
  phone: string;
  email: string;
  eventType: string;
  date: string;
  venue: string;
  notes: string;
  tierId: ServiceTier['id'];
  attachedConceptIds: string[];
  attachedPortfolioIds: string[];
  signatureDataUrl: string | null;
  heroCoverUrl: string | null;
}

export interface PlannerModeState {
  unlocked: boolean;
  pinCode: string;
  marginPercent: number;
  customAdjustmentPkr: number;
  vendorNotes: string;
  lockedItems: string[];
}

export interface DreamRoomAiPayload {
  eventType?: string;
  venue?: string;
  weather?: WeatherType;
  season?: SeasonType;
  vibe?: string;
  styleVariation?: StyleVariation;
  palette?: string;
  stage?: string;
  ceiling?: string;
  floor?: string;
  seating?: string;
  entrance?: string;
  coupleSeating?: string;
  aisleMarkers?: string;
  centrepieces?: string;
  chairStyle?: string;
  tableLinen?: string;
  candlelight?: boolean;
  petalDrop?: boolean;
  coldSparklers?: boolean;
  lowFog?: boolean;
  confetti?: boolean;
  density?: number;
  time?: number;
  guests?: number;
  suggestedProps?: string[];
  explanation?: string;
}

const STORAGE_KEY = 'twt_design_studio_v2';

export const DEFAULT_PROPOSAL: ProposalState = {
  clientName: '',
  phone: '',
  email: '',
  eventType: 'Wedding',
  date: '',
  venue: 'Lahore Fort Courtyard',
  notes: '',
  tierId: 'signature',
  attachedConceptIds: [],
  attachedPortfolioIds: [],
  signatureDataUrl: null,
  heroCoverUrl: null,
};

export const DEFAULT_PLANNER_MODE: PlannerModeState = {
  unlocked: false,
  pinCode: '2700',
  marginPercent: 0,
  customAdjustmentPkr: 0,
  vendorNotes: '',
  lockedItems: [],
};

export function snapToGrid(value: number, step = 0.25): number {
  return Math.round(value / step) * step;
}

export function migrateDesignState(raw: Partial<EventDesignState> | undefined): EventDesignState {
  const base = createDefaultDesign(raw?.eventName || 'Walima Reception', raw?.vibeId || 'candlelit-classic');
  const rawSwatches = raw?.customPalette?.swatches;
  const safeSwatches: readonly [string, string, string, string, string] =
    Array.isArray(rawSwatches) && rawSwatches.length === 5
      ? [rawSwatches[0], rawSwatches[1], rawSwatches[2], rawSwatches[3], rawSwatches[4]]
      : base.customPalette.swatches;

  const safeGuests =
    typeof raw?.guests === 'number' && Number.isFinite(raw.guests)
      ? Math.round(Math.max(50, Math.min(1500, raw.guests)) / 10) * 10
      : base.guests;

  return {
    ...base,
    ...raw,
    guests: safeGuests,
    version: DESIGN_SCHEMA_VERSION,
    eventTypeId: raw?.eventTypeId ?? base.eventTypeId,
    styleVariation:
      raw?.styleVariation === 'minimal' ||
      raw?.styleVariation === 'signature' ||
      raw?.styleVariation === 'maximal'
        ? raw.styleVariation
        : base.styleVariation,
    useCustomPalette: Boolean(raw?.useCustomPalette),
    customPalette: {
      name: raw?.customPalette?.name || base.customPalette.name,
      swatches: safeSwatches,
      metal: raw?.customPalette?.metal ?? base.customPalette.metal,
    },
    weather: raw?.weather ?? base.weather,
    season: raw?.season ?? base.season,
    customHall: {
      ...base.customHall,
      ...(raw?.customHall ?? {}),
    },
    colorMood: raw?.colorMood ?? base.colorMood,
    lightingTempK: typeof raw?.lightingTempK === 'number' ? raw.lightingTempK : base.lightingTempK,
    layerEnabled: {
      ...base.layerEnabled,
      ...(raw?.layerEnabled ?? {}),
    },
    placedProps: Array.isArray(raw?.placedProps) ? raw.placedProps : [],
    customPhoto: {
      ...base.customPhoto,
      ...(raw?.customPhoto ?? {}),
    },
    monogram: {
      ...base.monogram,
      ...(raw?.monogram ?? {}),
    },
    seatingAssignments:
      raw?.seatingAssignments && typeof raw.seatingAssignments === 'object'
        ? raw.seatingAssignments
        : {},
  };
}

function detectInitialQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'high';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      if (/SwiftShader|llvmpipe|Software/i.test(r)) return 'low';
    }
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
    if (typeof mem === 'number' && mem <= 2) return 'low';
    if (window.innerWidth <= 768) return 'medium';
  } catch {
    // ignore
  }
  return 'high';
}

export const DEFAULT_PHOTO_MODE: PhotoModeSettings = {
  active: false,
  lensMm: 50,
  focusDistance: 12,
  apertureBokeh: 2.2,
  exposure: 1.06,
  showWatermark: true,
};

function loadInitialState(): {
  events: EventDesignState[];
  savedConcepts: SavedConcept[];
  namedVersions: NamedVersion[];
  proposal: ProposalState;
  plannerMode: PlannerModeState;
  favoritePropIds: string[];
  recentPropIds: string[];
  isReadOnlyPreview: boolean;
  hadStoredSession: boolean;
} {
  try {
    if (typeof window !== 'undefined' && window.location.hash.includes('share=')) {
      const shared = decodeShareFragment(window.location.hash);
      if (shared && shared.length > 0) {
        return {
          events: shared.map(migrateDesignState),
          savedConcepts: [],
          namedVersions: [],
          proposal: DEFAULT_PROPOSAL,
          plannerMode: DEFAULT_PLANNER_MODE,
          favoritePropIds: ['flower-urn', 'swing', 'food-mocktail-bar'],
          recentPropIds: [],
          isReadOnlyPreview: true,
          hadStoredSession: false,
        };
      }
    }
  } catch {
    // ignore hash errors
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('twt_design_studio_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as {
        events?: Partial<EventDesignState>[];
        savedConcepts?: SavedConcept[];
        namedVersions?: NamedVersion[];
        proposal?: Partial<ProposalState>;
        plannerMode?: Partial<PlannerModeState>;
        favoritePropIds?: string[];
        recentPropIds?: string[];
      };
      const events =
        Array.isArray(parsed.events) && parsed.events.length > 0
          ? parsed.events.map(migrateDesignState)
          : [createDefaultDesign('Walima Reception', 'candlelit-classic')];
      const savedConcepts = Array.isArray(parsed.savedConcepts)
        ? parsed.savedConcepts.map((c) => ({
            ...c,
            design: migrateDesignState(c.design),
          }))
        : [];
      const namedVersions = Array.isArray(parsed.namedVersions)
        ? parsed.namedVersions.map((v) => ({
            ...v,
            design: migrateDesignState(v.design),
          }))
        : [];
      const proposal = { ...DEFAULT_PROPOSAL, ...(parsed.proposal ?? {}) };
      const plannerMode: PlannerModeState = {
        ...DEFAULT_PLANNER_MODE,
        ...(parsed.plannerMode ?? {}),
        unlocked: false, // Always require PIN re-entry per session
      };
      const favoritePropIds = Array.isArray(parsed.favoritePropIds) ? parsed.favoritePropIds : [];
      const recentPropIds = Array.isArray(parsed.recentPropIds) ? parsed.recentPropIds : [];
      return {
        events,
        savedConcepts,
        namedVersions,
        proposal,
        plannerMode,
        favoritePropIds,
        recentPropIds,
        isReadOnlyPreview: false,
        hadStoredSession: true,
      };
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  return {
    events: [createDefaultDesign('Walima Reception', 'candlelit-classic')],
    savedConcepts: [],
    namedVersions: [],
    proposal: DEFAULT_PROPOSAL,
    plannerMode: DEFAULT_PLANNER_MODE,
    favoritePropIds: ['flower-urn', 'swing', 'food-mocktail-bar'],
    recentPropIds: [],
    isReadOnlyPreview: false,
    hadStoredSession: false,
  };
}

type PersistPayload = {
  events: EventDesignState[];
  savedConcepts: SavedConcept[];
  namedVersions?: NamedVersion[];
  proposal: ProposalState;
  plannerMode?: PlannerModeState;
  favoritePropIds?: string[];
  recentPropIds?: string[];
};

let pendingPersistTimer: number | null = null;
let pendingPersistState: PersistPayload | null = null;

function writeStateImmediate(state: PersistPayload) {
  try {
    const rawExisting = localStorage.getItem(STORAGE_KEY);
    const prevMeta = rawExisting
      ? (JSON.parse(rawExisting) as {
          favoritePropIds?: string[];
          recentPropIds?: string[];
          namedVersions?: NamedVersion[];
          plannerMode?: PlannerModeState;
        })
      : {};
    const favoritePropIds = state.favoritePropIds ?? prevMeta.favoritePropIds ?? [];
    const recentPropIds = state.recentPropIds ?? prevMeta.recentPropIds ?? [];
    const namedVersions = state.namedVersions ?? prevMeta.namedVersions ?? [];
    const plannerMode = state.plannerMode ?? prevMeta.plannerMode ?? DEFAULT_PLANNER_MODE;

    const compactEvents = state.events.map((e) => ({
      ...e,
      // avoid bloating localStorage with multi-MB uploaded images if quota is tight
      customPhoto: {
        ...e.customPhoto,
        dataUrl:
          e.customPhoto.dataUrl && e.customPhoto.dataUrl.length < 350_000
            ? e.customPhoto.dataUrl
            : null,
      },
    }));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        events: compactEvents,
        savedConcepts: state.savedConcepts.slice(0, 12),
        namedVersions: namedVersions.slice(0, 15),
        proposal: state.proposal,
        plannerMode: { ...plannerMode, unlocked: false },
        favoritePropIds,
        recentPropIds,
      })
    );
  } catch {
    // Retry without thumbnails or custom photos if storage quota was hit
    try {
      const bareConcepts = state.savedConcepts.slice(0, 8).map((c) => ({ ...c, thumbnail: null }));
      const bareEvents = state.events.map((e) => ({
        ...e,
        customPhoto: { ...e.customPhoto, dataUrl: null },
      }));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          events: bareEvents,
          savedConcepts: bareConcepts,
          proposal: { ...state.proposal, heroCoverUrl: null },
        })
      );
    } catch {
      // ignore
    }
  }
}

function flushPendingPersist() {
  if (pendingPersistTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingPersistTimer);
    pendingPersistTimer = null;
  }
  if (pendingPersistState) {
    const latest = pendingPersistState;
    pendingPersistState = null;
    writeStateImmediate(latest);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushPendingPersist);
}

let readOnlyPreviewActive = false;
const PROP_DRAG_SESSION_GAP_MS = 600;
let lastPropDrag: { id: string | null; at: number } = { id: null, at: 0 };

function persistState(state: PersistPayload, options: { force?: boolean } = {}) {
  if (readOnlyPreviewActive && !options.force) {
    return;
  }
  // Merge onto any still-pending write rather than replacing it outright: a caller
  // that omits an optional field (namedVersions, plannerMode, ...) within the same
  // debounce window must not erase a value an earlier call in that window set.
  pendingPersistState = pendingPersistState ? { ...pendingPersistState, ...state } : state;
  if (typeof window === 'undefined') {
    writeStateImmediate(state);
    pendingPersistState = null;
    return;
  }
  if (pendingPersistTimer !== null) {
    window.clearTimeout(pendingPersistTimer);
  }
  pendingPersistTimer = window.setTimeout(() => {
    pendingPersistTimer = null;
    if (pendingPersistState) {
      const latest = pendingPersistState;
      pendingPersistState = null;
      writeStateImmediate(latest);
    }
  }, 220);
}

export interface StudioStoreState {
  events: EventDesignState[];
  activeEventIdx: number;
  history: EventDesignState[];
  redoStack: EventDesignState[];
  savedConcepts: SavedConcept[];
  namedVersions: NamedVersion[];
  proposal: ProposalState;
  plannerMode: PlannerModeState;
  isReadOnlyPreview: boolean;
  hasRestoredBanner: boolean;
  signatureNotice: string | null;

  selectedLayer: SelectableLayerId | null;
  selectedPropId: string | null;
  favoritePropIds: string[];
  recentPropIds: string[];
  cameraMode: CameraMode;
  cameraPreset: CameraPresetId;
  cameraPresetNonce: number;
  qualityTier: QualityTier;
  photoMode: PhotoModeSettings;

  // Actions
  setQualityTier: (tier: QualityTier) => void;
  setPhotoMode: (patch: Partial<PhotoModeSettings>) => void;
  setActiveEventIdx: (idx: number) => void;
  updateActiveDesign: (updater: (prev: EventDesignState) => EventDesignState, recordHistory?: boolean) => void;
  applyEventType: (eventTypeId: string) => void;
  setStyleVariation: (variation: StyleVariation) => void;
  setCustomPalette: (patch: Partial<CustomPaletteConfig> & { enable?: boolean }) => void;
  setCustomHall: (patch: Partial<CustomHallConfig>) => void;
  applyVibe: (vibeId: string, variation?: StyleVariation) => void;
  newLookWithinVibe: () => void;
  fitToBudget: (targetPkr: number) => { fittedPkr: number; didFit: boolean };
  applyDreamRoomSpec: (spec: DreamRoomAiPayload) => void;

  undo: () => void;
  redo: () => void;

  // Multi-event actions
  addEvent: () => void;
  removeEvent: (idx: number) => void;
  renameEvent: (idx: number, name: string) => void;
  planMehndiBaraatWalima: () => void;

  // Props & selection
  setSelectedLayer: (layer: SelectableLayerId | null) => void;
  setSelectedPropId: (instanceId: string | null) => void;
  toggleFavoriteProp: (blueprintId: string) => void;
  addProp: (blueprintId: PropBlueprintId) => PlacedProp;
  moveProp: (instanceId: string, x: number, z: number, recordHistory?: boolean) => void;
  rotateProp: (instanceId: string, deltaRad?: number) => void;
  scaleProp: (instanceId: string, scale: PropScale) => void;
  toggleLockProp: (instanceId: string) => void;
  toggleHideProp: (instanceId: string) => void;
  setPropCustomHex: (instanceId: string, hex: string | undefined) => void;
  applyPropToAllSimilar: (instanceId: string) => number;
  autoArrangePlacedProps: () => void;
  mirrorPlacedProps: () => void;
  duplicateProp: (instanceId: string) => PlacedProp | null;
  removeProp: (instanceId: string) => void;

  // Phase 5: Monogram, Templates, Remix & Seating Chart
  setMonogram: (patch: Partial<MonogramConfig>) => void;
  applyTemplate: (templateId: string) => void;
  applyRemixLook: (remix: RemixLook) => void;
  setTableGuests: (tableNum: number, guestList: string[]) => void;
  importSeatingAssignments: (map: Record<number, string[]>) => void;

  // Phase 6: Named Versions, Planner Mode, Share & .twt.json
  saveNamedVersion: (name: string, authorNote?: string) => NamedVersion;
  restoreNamedVersion: (id: string) => void;
  deleteNamedVersion: (id: string) => void;
  unlockPlannerMode: (pin: string) => boolean;
  lockPlannerMode: () => void;
  setPlannerConfig: (patch: Partial<Omit<PlannerModeState, 'unlocked'>>) => void;
  togglePlannerItemLock: (itemKey: string) => void;
  importProjectData: (events: EventDesignState[], versions?: NamedVersion[]) => void;
  forkSharedPreviewToEditable: () => void;

  // Concepts
  saveConcept: (name: string, thumbnail: string | null) => SavedConcept;
  deleteSavedConcept: (id: string) => void;
  loadConceptIntoActive: (conceptId: string) => void;

  // Proposal
  updateProposalField: <K extends keyof ProposalState>(key: K, val: ProposalState[K]) => void;
  dismissSignatureNotice: () => void;

  // Camera
  setCameraMode: (mode: CameraMode) => void;
  triggerCameraPreset: (preset: CameraPresetId) => void;
  dismissRestoredBanner: () => void;
  resetStudioWorkspace: () => void;
}

const initial = loadInitialState();
readOnlyPreviewActive = initial.isReadOnlyPreview;

function invalidateApprovalOnReplace(
  proposal: ProposalState,
  currentNotice: string | null
): { proposal: ProposalState; signatureNotice: string | null } {
  const sigWasPresent = Boolean(proposal.signatureDataUrl);
  return {
    proposal: sigWasPresent ? { ...proposal, signatureDataUrl: null } : proposal,
    signatureNotice: sigWasPresent
      ? 'Design edited — signature cleared for re-approval.'
      : currentNotice,
  };
}

export const useStudioStore = create<StudioStoreState>((set, get) => ({
  events: initial.events,
  activeEventIdx: 0,
  history: [],
  redoStack: [],
  savedConcepts: initial.savedConcepts,
  namedVersions: initial.namedVersions,
  proposal: initial.proposal,
  plannerMode: initial.plannerMode,
  isReadOnlyPreview: initial.isReadOnlyPreview,
  hasRestoredBanner: initial.hadStoredSession,
  signatureNotice: null,

  selectedLayer: null,
  selectedPropId: null,
  favoritePropIds: initial.favoritePropIds,
  recentPropIds: initial.recentPropIds,
  cameraMode: 'orbit',
  cameraPreset: 'overview',
  cameraPresetNonce: 0,
  qualityTier: detectInitialQualityTier(),
  photoMode: DEFAULT_PHOTO_MODE,

  setQualityTier: (tier) => set({ qualityTier: tier }),
  setPhotoMode: (patch) =>
    set((s) => ({ photoMode: { ...s.photoMode, ...patch } })),

  setActiveEventIdx: (idx) =>
    set((s) => ({
      activeEventIdx: Math.max(0, Math.min(idx, s.events.length - 1)),
      selectedLayer: null,
      selectedPropId: null,
      history: [],
      redoStack: [],
    })),

  updateActiveDesign: (updater, recordHistory = true) => {
    set((s) => {
      const current = s.events[s.activeEventIdx];
      if (!current) return s;
      const updated = updater(current);
      const nextEvents = s.events.map((ev, i) => (i === s.activeEventIdx ? updated : ev));
      const { proposal: nextProposal, signatureNotice } = invalidateApprovalOnReplace(
        s.proposal,
        s.signatureNotice
      );
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: nextProposal });
      return {
        events: nextEvents,
        history: recordHistory ? [...s.history.slice(-29), current] : s.history,
        redoStack: recordHistory ? [] : s.redoStack,
        proposal: nextProposal,
        signatureNotice,
      };
    });
  },

  applyEventType: (eventTypeId) => {
    const evt = EVENT_TYPES.find((e) => e.id === eventTypeId);
    if (!evt) return;
    const vibe = STUDIO_VIBES.find((v) => v.id === evt.defaultVibeId) ?? STUDIO_VIBES[0];
    const pal = STUDIO_PALETTES.find((p) => p.id === vibe.paletteId) ?? STUDIO_PALETTES[0];
    get().updateActiveDesign((prev) => ({
      ...prev,
      eventTypeId: evt.id,
      eventName: evt.name,
      guests: evt.defaultGuests,
      dayToNight: evt.defaultDayToNight,
      vibeId: vibe.id,
      paletteId: vibe.paletteId,
      useCustomPalette: false,
      customPalette: {
        ...prev.customPalette,
        swatches: pal.swatches,
        metal: pal.metal,
      },
      stageId: vibe.stageId,
      ceilingId: vibe.ceilingId,
      floorId: vibe.floorId,
      seatingId: vibe.seatingId,
      entranceId: vibe.entranceId,
      chairStyle: vibe.chairStyle,
      tableLinen: vibe.tableLinen,
      floralDensity: vibe.floralDensity,
      candlelight: vibe.candlelight,
      petalDrop: vibe.petalDrop,
    }));
  },

  setStyleVariation: (variation) => {
    get().updateActiveDesign((prev) => {
      const vibe = STUDIO_VIBES.find((v) => v.id === prev.vibeId);
      const baseDensity = vibe?.floralDensity ?? prev.floralDensity;
      const adjDensity =
        variation === 'minimal'
          ? Math.max(15, Math.round(baseDensity * 0.72))
          : variation === 'maximal'
            ? Math.min(100, Math.round(baseDensity * 1.24))
            : baseDensity;
      return {
        ...prev,
        styleVariation: variation,
        floralDensity: adjDensity,
      };
    });
  },

  setCustomPalette: (patch) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      useCustomPalette: patch.enable ?? true,
      customPalette: {
        name: patch.name ?? prev.customPalette.name,
        swatches: patch.swatches ?? prev.customPalette.swatches,
        metal: patch.metal ?? prev.customPalette.metal,
      },
    }));
  },

  setCustomHall: (patch) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      venueId: 'custom-hall',
      customHall: {
        ...prev.customHall,
        ...patch,
      },
    }));
  },

  applyVibe: (vibeId, variation) => {
    const vibe = STUDIO_VIBES.find((v) => v.id === vibeId);
    if (!vibe) return;
    const pal = STUDIO_PALETTES.find((p) => p.id === vibe.paletteId) ?? STUDIO_PALETTES[0];
    get().updateActiveDesign((prev) => {
      const nextVar = variation ?? prev.styleVariation;
      const nextDensity =
        nextVar === 'minimal'
          ? Math.max(15, Math.round(vibe.floralDensity * 0.72))
          : nextVar === 'maximal'
            ? Math.min(100, Math.round(vibe.floralDensity * 1.24))
            : vibe.floralDensity;
      return {
        ...prev,
        vibeId: vibe.id,
        styleVariation: nextVar,
        paletteId: vibe.paletteId,
        useCustomPalette: false,
        customPalette: {
          ...prev.customPalette,
          swatches: pal.swatches,
          metal: pal.metal,
        },
        stageId: vibe.stageId,
        ceilingId: vibe.ceilingId,
        floorId: vibe.floorId,
        seatingId: vibe.seatingId,
        entranceId: vibe.entranceId,
        chairStyle: vibe.chairStyle,
        tableLinen: vibe.tableLinen,
        floralDensity: nextDensity,
        dayToNight: vibe.dayToNight,
        candlelight: vibe.candlelight,
        petalDrop: vibe.petalDrop,
      };
    });
  },

  newLookWithinVibe: () => {
    const current = get().events[get().activeEventIdx];
    if (!current) return;
    const pickDifferent = <T extends { id: string }>(arr: readonly T[], excludeId: string): T => {
      const pool = arr.filter((item) => item.id !== excludeId);
      const source = pool.length > 0 ? pool : arr;
      return source[Math.floor(Math.random() * source.length)];
    };

    const nextPalette = pickDifferent(STUDIO_PALETTES, current.paletteId);
    const nextStage = pickDifferent(STUDIO_STAGES, current.stageId);
    const nextCeiling = pickDifferent(
      STUDIO_CEILINGS.filter((c) => c.id !== 'open-sky'),
      current.ceilingId
    );
    const nextEntrance = pickDifferent(STUDIO_ENTRANCES, current.entranceId);
    const nextCentrepiece = pickDifferent(
      CENTREPIECE_OPTIONS.filter((c) => c.id !== 'none'),
      current.centrepieces
    );

    get().updateActiveDesign((prev) => ({
      ...prev,
      paletteId: nextPalette.id,
      stageId: nextStage.id,
      ceilingId: nextCeiling.id,
      entranceId: nextEntrance.id,
      centrepieces: nextCentrepiece.id,
      floralDensity: Math.max(40, Math.min(92, prev.floralDensity + (Math.random() > 0.5 ? 10 : -10))),
    }));
  },

  fitToBudget: (targetPkr) => {
    const state = get();
    const current = state.events[state.activeEventIdx];
    if (!current) return { fittedPkr: 0, didFit: false };

    let working: EventDesignState = {
      ...current,
      layerEnabled: { ...current.layerEnabled },
    };

    const currentEstimate = () => computeManifest(working).estimatedBasePkr;

    if (currentEstimate() <= targetPkr) {
      return { fittedPkr: currentEstimate(), didFit: true };
    }

    // Step 1: Turn off optional FX & secondary sparkle before core architecture
    if (working.coldSparklers || working.lowFog || working.confetti || working.petalDrop) {
      working = {
        ...working,
        coldSparklers: false,
        lowFog: false,
        confetti: false,
        petalDrop: false,
      };
    }

    // Step 2: Iteratively dial down floral density
    while (currentEstimate() > targetPkr && working.floralDensity > 15) {
      working = { ...working, floralDensity: Math.max(15, working.floralDensity - 15) };
    }

    // Step 3: Swap costliest architectural layers for curated streamlined alternatives
    const swaps: Array<() => void> = [
      () => {
        working = { ...working, floorId: 'natural-lawn' };
      },
      () => {
        working = { ...working, farmhouseMarquee: false };
      },
      () => {
        working = { ...working, ceilingId: 'festoon-bulbs' };
      },
      () => {
        working = { ...working, entranceId: 'mirror-welcome' };
      },
      () => {
        working = { ...working, stageId: 'velvet-swag' };
      },
      () => {
        working = { ...working, seatingId: 'gold-chiavari', chairStyle: 'crossback-timber' };
      },
      () => {
        working = { ...working, ceilingId: 'open-sky', centrepieces: 'none' };
      },
      () => {
        working = { ...working, floralDensity: 10 };
      },
    ];

    for (const applySwap of swaps) {
      if (currentEstimate() <= targetPkr) break;
      applySwap();
    }

    state.updateActiveDesign(() => working, true);
    const finalCost = currentEstimate();
    return { fittedPkr: finalCost, didFit: finalCost <= targetPkr };
  },

  applyDreamRoomSpec: (spec) => {
    const validEventType = EVENT_TYPES.some((e) => e.id === spec.eventType) ? spec.eventType : undefined;
    const validVenue = STUDIO_VENUES.some((v) => v.id === spec.venue) ? spec.venue : undefined;
    const validWeather =
      spec.weather && ['clear', 'cloudy', 'starry', 'moonlit', 'rain'].includes(spec.weather)
        ? spec.weather
        : undefined;
    const validSeason =
      spec.season && ['spring', 'summer', 'autumn', 'winter'].includes(spec.season)
        ? spec.season
        : undefined;
    const validVibe = STUDIO_VIBES.some((v) => v.id === spec.vibe) ? spec.vibe : undefined;
    const validVar =
      spec.styleVariation === 'minimal' ||
      spec.styleVariation === 'signature' ||
      spec.styleVariation === 'maximal'
        ? spec.styleVariation
        : undefined;
    const validPalette = STUDIO_PALETTES.some((p) => p.id === spec.palette) ? spec.palette : undefined;
    const validStage = STUDIO_STAGES.some((s) => s.id === spec.stage) ? spec.stage : undefined;
    const validCeiling = STUDIO_CEILINGS.some((c) => c.id === spec.ceiling) ? spec.ceiling : undefined;
    const validFloor = STUDIO_FLOORS.some((f) => f.id === spec.floor) ? spec.floor : undefined;
    const validSeating = STUDIO_SEATING.some((s) => s.id === spec.seating) ? spec.seating : undefined;
    const validEntrance = STUDIO_ENTRANCES.some((e) => e.id === spec.entrance) ? spec.entrance : undefined;
    const validCouple = COUPLE_SEATING_OPTIONS.some((c) => c.id === spec.coupleSeating)
      ? (spec.coupleSeating as EventDesignState['coupleSeating'])
      : undefined;
    const validAisle = AISLE_MARKER_OPTIONS.some((a) => a.id === spec.aisleMarkers)
      ? (spec.aisleMarkers as EventDesignState['aisleMarkers'])
      : undefined;
    const validCp = CENTREPIECE_OPTIONS.some((c) => c.id === spec.centrepieces)
      ? (spec.centrepieces as EventDesignState['centrepieces'])
      : undefined;
    const validChair = CHAIR_STYLE_OPTIONS.some((c) => c.id === spec.chairStyle)
      ? (spec.chairStyle as EventDesignState['chairStyle'])
      : undefined;
    const validLinen = TABLE_LINEN_OPTIONS.some((l) => l.id === spec.tableLinen)
      ? (spec.tableLinen as EventDesignState['tableLinen'])
      : undefined;

    const validSuggestedProps = Array.isArray(spec.suggestedProps)
      ? spec.suggestedProps
          .filter((id) => PROP_CATALOGUE.some((p) => p.id === id))
          .slice(0, 3)
      : [];

    get().updateActiveDesign((prev) => {
      const nextProps = [...prev.placedProps];
      const spots: Array<[number, number, number]> = [
        [-2.75, -5.5, 0.25],
        [2.75, -5.5, -0.25],
        [-2.5, 8.5, 0],
      ];
      validSuggestedProps.forEach((bpId, idx) => {
        if (!nextProps.some((p) => p.blueprintId === bpId)) {
          const [sx, sz, rot] = spots[idx] ?? [2.5, 4.5, 0];
          nextProps.push({
            instanceId: `ai-prop-${Date.now().toString(36)}-${idx}`,
            blueprintId: bpId,
            x: sx,
            z: sz,
            rotY: rot,
            scale: 'M',
          });
        }
      });

      return {
        ...prev,
        ...(validEventType ? { eventTypeId: validEventType } : {}),
        ...(validVenue ? { venueId: validVenue } : {}),
        ...(validWeather ? { weather: validWeather } : {}),
        ...(validSeason ? { season: validSeason } : {}),
        ...(validVibe ? { vibeId: validVibe } : {}),
        ...(validVar ? { styleVariation: validVar } : {}),
        ...(validPalette ? { paletteId: validPalette, useCustomPalette: false } : {}),
        ...(validStage ? { stageId: validStage } : {}),
        ...(validCeiling ? { ceilingId: validCeiling } : {}),
        ...(validFloor ? { floorId: validFloor } : {}),
        ...(validSeating ? { seatingId: validSeating } : {}),
        ...(validEntrance ? { entranceId: validEntrance } : {}),
        ...(validCouple ? { coupleSeating: validCouple } : {}),
        ...(validAisle ? { aisleMarkers: validAisle } : {}),
        ...(validCp ? { centrepieces: validCp } : {}),
        ...(validChair ? { chairStyle: validChair } : {}),
        ...(validLinen ? { tableLinen: validLinen } : {}),
        ...(typeof spec.candlelight === 'boolean' ? { candlelight: spec.candlelight } : {}),
        ...(typeof spec.petalDrop === 'boolean' ? { petalDrop: spec.petalDrop } : {}),
        ...(typeof spec.coldSparklers === 'boolean' ? { coldSparklers: spec.coldSparklers } : {}),
        ...(typeof spec.lowFog === 'boolean' ? { lowFog: spec.lowFog } : {}),
        ...(typeof spec.confetti === 'boolean' ? { confetti: spec.confetti } : {}),
        ...(typeof spec.density === 'number' && Number.isFinite(spec.density)
          ? {
              floralDensity: Math.round(
                Math.max(0, Math.min(100, spec.density <= 1 ? spec.density * 100 : spec.density))
              ),
            }
          : {}),
        ...(typeof spec.time === 'number' && Number.isFinite(spec.time)
          ? {
              dayToNight: Math.round(
                Math.max(0, Math.min(100, spec.time <= 1 ? spec.time * 100 : spec.time))
              ),
            }
          : {}),
        ...(typeof spec.guests === 'number' && Number.isFinite(spec.guests)
          ? {
              guests: Math.round(Math.max(50, Math.min(1500, spec.guests)) / 10) * 10,
            }
          : {}),
        ...(validSuggestedProps.length > 0 ? { placedProps: nextProps } : {}),
      };
    });
  },

  undo: () =>
    set((s) => {
      if (s.history.length === 0) return s;
      const current = s.events[s.activeEventIdx];
      const previous = s.history[s.history.length - 1];
      const nextEvents = s.events.map((ev, i) => (i === s.activeEventIdx ? previous : ev));
      const { proposal: nextProposal, signatureNotice } = invalidateApprovalOnReplace(
        s.proposal,
        s.signatureNotice
      );
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: nextProposal });
      return {
        events: nextEvents,
        history: s.history.slice(0, -1),
        redoStack: current ? [...s.redoStack, current] : s.redoStack,
        proposal: nextProposal,
        signatureNotice,
      };
    }),

  redo: () =>
    set((s) => {
      if (s.redoStack.length === 0) return s;
      const current = s.events[s.activeEventIdx];
      const next = s.redoStack[s.redoStack.length - 1];
      const nextEvents = s.events.map((ev, i) => (i === s.activeEventIdx ? next : ev));
      const { proposal: nextProposal, signatureNotice } = invalidateApprovalOnReplace(
        s.proposal,
        s.signatureNotice
      );
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: nextProposal });
      return {
        events: nextEvents,
        history: current ? [...s.history, current] : s.history,
        redoStack: s.redoStack.slice(0, -1),
        proposal: nextProposal,
        signatureNotice,
      };
    }),

  addEvent: () =>
    set((s) => {
      const next = createDefaultDesign(`Event ${s.events.length + 1}`, 'serene-romantic');
      const nextEvents = [...s.events, next];
      const { proposal: nextProposal, signatureNotice } = invalidateApprovalOnReplace(
        s.proposal,
        s.signatureNotice
      );
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: nextProposal });
      return {
        events: nextEvents,
        activeEventIdx: nextEvents.length - 1,
        history: [],
        redoStack: [],
        selectedPropId: null,
        selectedLayer: null,
        proposal: nextProposal,
        signatureNotice,
      };
    }),

  removeEvent: (idx) =>
    set((s) => {
      if (s.events.length <= 1) return s;
      const nextEvents = s.events.filter((_, i) => i !== idx);
      const nextIdx = Math.min(s.activeEventIdx, nextEvents.length - 1);
      const { proposal: nextProposal, signatureNotice } = invalidateApprovalOnReplace(
        s.proposal,
        s.signatureNotice
      );
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: nextProposal });
      return {
        events: nextEvents,
        activeEventIdx: nextIdx,
        history: [],
        redoStack: [],
        selectedPropId: null,
        proposal: nextProposal,
        signatureNotice,
      };
    }),

  renameEvent: (idx, name) =>
    set((s) => {
      const nextEvents = s.events.map((ev, i) => (i === idx ? { ...ev, eventName: name } : ev));
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: s.proposal });
      return { events: nextEvents };
    }),

  planMehndiBaraatWalima: () =>
    set((s) => {
      const current = s.events[s.activeEventIdx];
      const guests = current?.guests ?? 250;
      const venueId = current?.venueId ?? 'lahore-fort';
      const mehndi = createDefaultDesign('Mehndi', 'mughal-heirloom');
      mehndi.guests = guests;
      mehndi.venueId = venueId;
      const baraat = createDefaultDesign('Baraat', 'radiant-evening');
      baraat.guests = guests;
      baraat.venueId = venueId;
      const walima = createDefaultDesign('Walima', 'candlelit-classic');
      walima.guests = guests;
      walima.venueId = venueId;
      const nextEvents = [mehndi, baraat, walima];
      persistState({ events: nextEvents, savedConcepts: s.savedConcepts, proposal: s.proposal });
      return {
        events: nextEvents,
        activeEventIdx: 0,
        history: [],
        redoStack: [],
        selectedPropId: null,
      };
    }),

  setSelectedLayer: (layer) => set({ selectedLayer: layer }),
  setSelectedPropId: (instanceId) => set({ selectedPropId: instanceId }),

  toggleFavoriteProp: (blueprintId) =>
    set((s) => {
      const exists = s.favoritePropIds.includes(blueprintId);
      const nextFavs = exists
        ? s.favoritePropIds.filter((id) => id !== blueprintId)
        : [blueprintId, ...s.favoritePropIds];
      persistState({
        events: s.events,
        savedConcepts: s.savedConcepts,
        proposal: s.proposal,
        favoritePropIds: nextFavs,
        recentPropIds: s.recentPropIds,
      });
      return { favoritePropIds: nextFavs };
    }),

  addProp: (blueprintId) => {
    const count = get().events[get().activeEventIdx]?.placedProps.length ?? 0;
    const offset = ((count % 5) - 2) * 0.75;
    const prop: PlacedProp = {
      instanceId: `prop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      blueprintId,
      x: snapToGrid(offset === 0 ? 1.75 : offset),
      z: snapToGrid(3.5 - (count % 4) * 1.5),
      rotY: 0,
      scale: 'M',
      locked: false,
      hidden: false,
    };
    const prevRecents = get().recentPropIds;
    const nextRecents = [blueprintId, ...prevRecents.filter((id) => id !== blueprintId)].slice(0, 12);
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: [...prev.placedProps, prop],
    }));
    set((s) => {
      persistState({
        events: s.events,
        savedConcepts: s.savedConcepts,
        proposal: s.proposal,
        favoritePropIds: s.favoritePropIds,
        recentPropIds: nextRecents,
      });
      return { selectedPropId: prop.instanceId, selectedLayer: null, recentPropIds: nextRecents };
    });
    return prop;
  },

  moveProp: (instanceId, x, z, recordHistory = false) => {
    const target = get().events[get().activeEventIdx]?.placedProps.find(
      (p) => p.instanceId === instanceId
    );
    if (target?.locked) return;
    const snappedX = Math.max(-13, Math.min(13, snapToGrid(x)));
    const snappedZ = Math.max(-11.5, Math.min(13.5, snapToGrid(z)));
    // A drag fires many moves: checkpoint history once at the start of each drag (first move for
    // this prop, or after a pause) so Undo restores the pre-drag position, not removes the prop.
    const now = Date.now();
    const newDragSession =
      lastPropDrag.id !== instanceId || now - lastPropDrag.at > PROP_DRAG_SESSION_GAP_MS;
    lastPropDrag = { id: instanceId, at: now };
    const shouldRecord = recordHistory || (newDragSession && (target?.x !== snappedX || target?.z !== snappedZ));
    get().updateActiveDesign(
      (prev) => ({
        ...prev,
        placedProps: prev.placedProps.map((p) =>
          p.instanceId === instanceId ? { ...p, x: snappedX, z: snappedZ } : p
        ),
      }),
      shouldRecord
    );
  },

  rotateProp: (instanceId, deltaRad = Math.PI / 6) => {
    const target = get().events[get().activeEventIdx]?.placedProps.find(
      (p) => p.instanceId === instanceId
    );
    if (target?.locked) return;
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.map((p) =>
        p.instanceId === instanceId ? { ...p, rotY: p.rotY + deltaRad } : p
      ),
    }));
  },

  scaleProp: (instanceId, scale) => {
    const target = get().events[get().activeEventIdx]?.placedProps.find(
      (p) => p.instanceId === instanceId
    );
    if (target?.locked) return;
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.map((p) =>
        p.instanceId === instanceId ? { ...p, scale } : p
      ),
    }));
  },

  toggleLockProp: (instanceId) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.map((p) =>
        p.instanceId === instanceId ? { ...p, locked: !p.locked } : p
      ),
    }));
  },

  toggleHideProp: (instanceId) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.map((p) =>
        p.instanceId === instanceId ? { ...p, hidden: !p.hidden } : p
      ),
    }));
  },

  setPropCustomHex: (instanceId, hex) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.map((p) =>
        p.instanceId === instanceId ? { ...p, customHex: hex } : p
      ),
    }));
  },

  applyPropToAllSimilar: (instanceId) => {
    const active = get().events[get().activeEventIdx];
    const source = active?.placedProps.find((p) => p.instanceId === instanceId);
    if (!source) return 0;
    const sourceBp = findPropBlueprint(source.blueprintId);
    let updatedCount = 0;
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.map((p) => {
        if (p.instanceId === instanceId) return p;
        const bp = findPropBlueprint(p.blueprintId);
        if (p.blueprintId === source.blueprintId || (sourceBp && bp && bp.kind === sourceBp.kind)) {
          updatedCount += 1;
          return {
            ...p,
            scale: source.scale ?? 'M',
            customHex: source.customHex,
          };
        }
        return p;
      }),
    }));
    return updatedCount;
  },

  autoArrangePlacedProps: () => {
    const active = get().events[get().activeEventIdx];
    if (!active) return;
    const count = active.layerEnabled.seating ? tableCount(active.guests, active.seatingId) : 0;
    const isBanquet =
      active.seatingId === 'velvet-banquets' || active.seatingId === 'royal-mirror-banquets';
    const rows = Math.max(2, Math.ceil(count / 2));
    const tables: TableFootprint[] = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const colTier = Math.floor(row / Math.max(3, Math.ceil(rows / 2)));
      const depthIdx = row % Math.max(3, Math.ceil(rows / 2));
      const x = side * (4.6 + colTier * 3.8);
      const z = -4.2 + depthIdx * 3.6;
      if (Math.abs(x) <= 13.5 && z <= 11.5) {
        tables.push({ index: i, x, z, isBanquet, radius: isBanquet ? 1.55 : 1.05 });
      }
    }
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: autoArrangeProps(prev.placedProps, tables),
    }));
  },

  mirrorPlacedProps: () => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: mirrorPropsSymmetry(prev.placedProps),
    }));
  },

  setMonogram: (patch) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      monogram: {
        ...prev.monogram,
        ...patch,
      },
    }));
  },

  applyTemplate: (templateId) => {
    const tpl = QUICK_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const pal = STUDIO_PALETTES.find((p) => p.id === tpl.paletteId) ?? STUDIO_PALETTES[0];
    const vibe = STUDIO_VIBES.find((v) => v.id === tpl.vibeId) ?? STUDIO_VIBES[0];
    const templateProps: PlacedProp[] = tpl.propIds.map((bpId, i) => ({
      instanceId: `tpl-prop-${Date.now().toString(36)}-${i}`,
      blueprintId: bpId,
      x: i === 0 ? -2.75 : i === 1 ? 2.75 : -8.5,
      z: i < 2 ? -5.5 : 4.5,
      rotY: i === 0 ? 0.22 : i === 1 ? -0.22 : 0,
      scale: 'M',
    }));
    get().updateActiveDesign((prev) => ({
      ...prev,
      eventTypeId: tpl.eventTypeId,
      venueId: tpl.venueId,
      vibeId: tpl.vibeId,
      styleVariation: tpl.variation,
      paletteId: tpl.paletteId,
      useCustomPalette: false,
      customPalette: {
        ...prev.customPalette,
        swatches: pal.swatches,
        metal: pal.metal,
      },
      stageId: tpl.stageId,
      ceilingId: tpl.ceilingId,
      floorId: tpl.floorId,
      seatingId: tpl.seatingId,
      entranceId: tpl.entranceId,
      chairStyle: vibe.chairStyle,
      tableLinen: vibe.tableLinen,
      candlelight: vibe.candlelight,
      petalDrop: vibe.petalDrop,
      floralDensity: tpl.floralDensity,
      dayToNight: tpl.dayToNight,
      guests: tpl.guests,
      placedProps: templateProps,
    }));
  },

  applyRemixLook: (remix) => {
    const pal = STUDIO_PALETTES.find((p) => p.id === remix.paletteId) ?? STUDIO_PALETTES[0];
    get().updateActiveDesign((prev) => ({
      ...prev,
      paletteId: remix.paletteId,
      useCustomPalette: false,
      customPalette: {
        ...prev.customPalette,
        swatches: pal.swatches,
        metal: pal.metal,
      },
      stageId: remix.stageId,
      ceilingId: remix.ceilingId,
      floorId: remix.floorId,
      floralDensity: remix.floralDensity,
      dayToNight: remix.dayToNight,
    }));
  },

  setTableGuests: (tableNum, guestList) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      seatingAssignments: {
        ...prev.seatingAssignments,
        [tableNum]: guestList,
      },
    }));
  },

  importSeatingAssignments: (map) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      seatingAssignments: {
        ...prev.seatingAssignments,
        ...map,
      },
    }));
  },

  duplicateProp: (instanceId) => {
    const cur = get().events[get().activeEventIdx]?.placedProps.find(
      (p) => p.instanceId === instanceId
    );
    if (!cur) return null;
    const copy: PlacedProp = {
      ...cur,
      instanceId: `prop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      x: snapToGrid(cur.x + 1.0),
      z: snapToGrid(cur.z + 0.75),
      locked: false,
    };
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: [...prev.placedProps, copy],
    }));
    set({ selectedPropId: copy.instanceId });
    return copy;
  },

  removeProp: (instanceId) => {
    get().updateActiveDesign((prev) => ({
      ...prev,
      placedProps: prev.placedProps.filter((p) => p.instanceId !== instanceId),
    }));
    set((s) => ({
      selectedPropId: s.selectedPropId === instanceId ? null : s.selectedPropId,
    }));
  },

  saveConcept: (name, thumbnail) => {
    const s = get();
    const current = s.events[s.activeEventIdx];
    const snapshot: SavedConcept = {
      id: `concept-${Date.now().toString(36)}`,
      name: name.trim() || `${current.eventName} (${s.savedConcepts.length + 1})`,
      savedAt: new Date().toLocaleDateString('en-PK', { month: 'short', day: 'numeric' }),
      thumbnail,
      design: migrateDesignState({ ...current, id: `snap-${Date.now().toString(36)}` }),
    };
    const nextConcepts = [snapshot, ...s.savedConcepts];
    persistState({ events: s.events, savedConcepts: nextConcepts, proposal: s.proposal });
    set({ savedConcepts: nextConcepts });
    return snapshot;
  },

  deleteSavedConcept: (id) =>
    set((s) => {
      const nextConcepts = s.savedConcepts.filter((c) => c.id !== id);
      persistState({ events: s.events, savedConcepts: nextConcepts, proposal: s.proposal });
      return { savedConcepts: nextConcepts };
    }),

  loadConceptIntoActive: (conceptId) => {
    const found = get().savedConcepts.find((c) => c.id === conceptId);
    if (!found) return;
    get().updateActiveDesign((prev) => ({
      ...migrateDesignState(found.design),
      id: prev.id,
      eventName: prev.eventName,
    }));
  },

  updateProposalField: (key, val) =>
    set((s) => {
      const hadSig = Boolean(s.proposal.signatureDataUrl) && key !== 'signatureDataUrl';
      const nextProposal: ProposalState = {
        ...s.proposal,
        [key]: val,
        ...(hadSig ? { signatureDataUrl: null } : {}),
      };
      persistState({ events: s.events, savedConcepts: s.savedConcepts, proposal: nextProposal });
      return {
        proposal: nextProposal,
        signatureNotice: hadSig
          ? 'Proposal details updated — client signature cleared for re-approval.'
          : key === 'signatureDataUrl' && val
            ? null
            : s.signatureNotice,
      };
    }),

  dismissSignatureNotice: () => set({ signatureNotice: null }),

  setCameraMode: (mode) => set({ cameraMode: mode }),

  triggerCameraPreset: (preset) =>
    set((s) => ({
      cameraMode: 'orbit',
      cameraPreset: preset,
      cameraPresetNonce: s.cameraPresetNonce + 1,
    })),

  saveNamedVersion: (name, authorNote = '') => {
    const s = get();
    const current = s.events[s.activeEventIdx];
    const ver: NamedVersion = {
      id: `ver-${Date.now().toString(36)}`,
      name: name.trim() || `Version ${s.namedVersions.length + 1}`,
      createdAt: new Date().toLocaleString('en-PK', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      authorNote: authorNote.trim(),
      design: migrateDesignState({ ...current }),
    };
    const nextVersions = [ver, ...s.namedVersions].slice(0, 15);
    persistState({
      events: s.events,
      savedConcepts: s.savedConcepts,
      namedVersions: nextVersions,
      proposal: s.proposal,
      plannerMode: s.plannerMode,
    });
    set({ namedVersions: nextVersions });
    return ver;
  },

  restoreNamedVersion: (id) => {
    const found = get().namedVersions.find((v) => v.id === id);
    if (!found) return;
    get().updateActiveDesign((prev) => ({
      ...migrateDesignState(found.design),
      id: prev.id,
      eventName: prev.eventName,
    }));
  },

  deleteNamedVersion: (id) =>
    set((s) => {
      const nextVersions = s.namedVersions.filter((v) => v.id !== id);
      persistState({
        events: s.events,
        savedConcepts: s.savedConcepts,
        namedVersions: nextVersions,
        proposal: s.proposal,
        plannerMode: s.plannerMode,
      });
      return { namedVersions: nextVersions };
    }),

  // NOTE: this PIN lives in client-side state and the default is readable in
  // the shipped JS bundle. It is a convenience gate against an accidental
  // glance at the planner's own screen, not a security boundary — anyone with
  // devtools access to this browser session can already read `plannerMode`
  // (including marginPercent/vendorNotes) regardless of `unlocked`. The
  // share-link and project-export serializers (studio-export-utils.ts) only
  // ever include the décor `events`, never `plannerMode`, so margin/vendor
  // data cannot leak through a shared link or exported file; do not add
  // plannerMode to either serializer without re-reviewing this.
  unlockPlannerMode: (pin) => {
    const clean = pin.trim();
    const expected = get().plannerMode.pinCode || '2700';
    if (clean === expected) {
      set((s) => ({ plannerMode: { ...s.plannerMode, unlocked: true } }));
      return true;
    }
    return false;
  },

  lockPlannerMode: () =>
    set((s) => ({ plannerMode: { ...s.plannerMode, unlocked: false } })),

  setPlannerConfig: (patch) =>
    set((s) => {
      const nextPlanner = { ...s.plannerMode, ...patch };
      persistState({
        events: s.events,
        savedConcepts: s.savedConcepts,
        namedVersions: s.namedVersions,
        proposal: s.proposal,
        plannerMode: nextPlanner,
      });
      return { plannerMode: nextPlanner };
    }),

  togglePlannerItemLock: (itemKey) =>
    set((s) => {
      const exists = s.plannerMode.lockedItems.includes(itemKey);
      const nextLocked = exists
        ? s.plannerMode.lockedItems.filter((k) => k !== itemKey)
        : [...s.plannerMode.lockedItems, itemKey];
      const nextPlanner = { ...s.plannerMode, lockedItems: nextLocked };
      persistState({
        events: s.events,
        savedConcepts: s.savedConcepts,
        namedVersions: s.namedVersions,
        proposal: s.proposal,
        plannerMode: nextPlanner,
      });
      return { plannerMode: nextPlanner };
    }),

  importProjectData: (rawEvents, rawVersions = []) => {
    const migratedEvents = rawEvents.map(migrateDesignState);
    const migratedVersions = rawVersions.map((v) => ({
      ...v,
      design: migrateDesignState(v.design),
    }));
    set((s) => {
      readOnlyPreviewActive = false;
      const { proposal: nextProposal, signatureNotice } = invalidateApprovalOnReplace(
        s.proposal,
        s.signatureNotice
      );
      persistState(
        {
          events: migratedEvents,
          savedConcepts: s.savedConcepts,
          namedVersions: migratedVersions,
          proposal: nextProposal,
          plannerMode: s.plannerMode,
        },
        { force: true }
      );
      return {
        events: migratedEvents,
        activeEventIdx: 0,
        namedVersions: migratedVersions,
        history: [],
        redoStack: [],
        selectedPropId: null,
        selectedLayer: null,
        isReadOnlyPreview: false,
        proposal: nextProposal,
        signatureNotice,
      };
    });
  },

  forkSharedPreviewToEditable: () =>
    set((s) => {
      readOnlyPreviewActive = false;
      persistState(
        {
          events: s.events,
          savedConcepts: s.savedConcepts,
          namedVersions: s.namedVersions,
          proposal: s.proposal,
          plannerMode: s.plannerMode,
        },
        { force: true }
      );
      if (typeof window !== 'undefined' && window.location.hash.includes('share=')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      return { isReadOnlyPreview: false };
    }),

  dismissRestoredBanner: () => set({ hasRestoredBanner: false }),

  resetStudioWorkspace: () =>
    set(() => {
      const fresh = [createDefaultDesign('Walima Reception', 'candlelit-classic')];
      readOnlyPreviewActive = false;
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      return {
        events: fresh,
        activeEventIdx: 0,
        history: [],
        redoStack: [],
        savedConcepts: [],
        namedVersions: [],
        proposal: DEFAULT_PROPOSAL,
        plannerMode: DEFAULT_PLANNER_MODE,
        selectedLayer: null,
        selectedPropId: null,
        isReadOnlyPreview: false,
        hasRestoredBanner: false,
        signatureNotice: null,
      };
    }),
}));

export function getPropBlueprint(id: PropBlueprintId) {
  return PROP_CATALOGUE.find((p) => p.id === id);
}
