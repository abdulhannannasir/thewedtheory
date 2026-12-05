export type MetalFinish = 'gold' | 'brass' | 'rose-gold' | 'silver' | 'chrome' | 'champagne';

export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';
export type ColorGradeMood = 'warm' | 'neutral' | 'cool' | 'rich';
export type StyleVariation = 'minimal' | 'signature' | 'maximal';
export type EventTypeCategory = 'wedding' | 'milestone' | 'corporate';
export type VenueCategory = 'heritage' | 'hotel' | 'outdoor' | 'destination' | 'home' | 'custom';
export type WeatherType = 'clear' | 'cloudy' | 'starry' | 'moonlit' | 'rain';
export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';
export type MonogramFrameId =
  | 'wreath'
  | 'mughal-arch'
  | 'octagon'
  | 'double-ring'
  | 'diamond'
  | 'botanical-oval'
  | 'minimal-crest'
  | 'hex-frame'
  | 'scallop-seal'
  | 'arch-crown';
export type MonogramFontId = 'serif' | 'script' | 'sans';

export interface MonogramConfig {
  enabled: boolean;
  initials: string;
  names: string;
  dateText: string;
  frameId: MonogramFrameId;
  fontId: MonogramFontId;
  placement: 'stage-crest' | 'floor-gobo' | 'welcome-board' | 'all';
}

export const DESIGN_SCHEMA_VERSION = 2;

export interface CustomHallConfig {
  widthM: number;
  lengthM: number;
  heightM: number;
  wallColor: string;
  floorMaterial: 'marble' | 'carpet' | 'wood' | 'lawn';
  ceilingType: 'flat' | 'coffered' | 'glass-atrium' | 'open';
  hasWindows: boolean;
  hasPillars: boolean;
  doorsCount: number;
}

export interface EventTypeOption {
  id: string;
  name: string;
  category: EventTypeCategory;
  defaultVibeId: string;
  defaultGuests: number;
  defaultDayToNight: number;
  summary: string;
}

export interface CustomPaletteConfig {
  name: string;
  swatches: readonly [string, string, string, string, string];
  metal: MetalFinish;
}

export type CoupleSeatingId = 'settee' | 'thrones' | 'none';
export type AisleMarkerId = 'floral' | 'lantern' | 'candelabra' | 'none';
export type CentrepieceId = 'tall' | 'low' | 'busts' | 'candelabra' | 'none';
export type ChairStyleId =
  | 'chiavari-gold'
  | 'ghost-acrylic'
  | 'velvet-dining'
  | 'crossback-timber';
export type TableLinenId =
  | 'ivory-matte'
  | 'champagne-satin'
  | 'sage-linen'
  | 'textured-raw-silk';

import {
  PROP_CATALOGUE,
  PROP_CATEGORIES,
  findPropBlueprint,
  getPropCostMultiplier,
  getPropScaleFactor,
  type PropArchetypeKind,
  type PropBlueprint,
  type PropBlueprintId,
  type PropCategory,
  type PropScale,
} from './props-catalogue.ts';

export {
  PROP_CATALOGUE,
  PROP_CATEGORIES,
  findPropBlueprint,
  getPropCostMultiplier,
  getPropScaleFactor,
  type PropArchetypeKind,
  type PropBlueprint,
  type PropBlueprintId,
  type PropCategory,
  type PropScale,
};

export type CameraPresetId =
  | 'overview'
  | 'entrance'
  | 'aisle'
  | 'stage'
  | 'guest-table'
  | 'birds-eye';

export interface StudioVenue {
  id: string;
  name: string;
  category: VenueCategory;
  type: 'outdoor' | 'indoor' | 'custom';
  summary: string;
  groundColor: string;
  wallColor: string;
  skyTop: string;
  skyHorizon: string;
  hasTruss: boolean;
  defaultNight: number;
}

export interface FlowerRecipeWeights {
  roses: number;
  babysBreath: number;
  marigolds: number;
  peonies: number;
  hydrangeas: number;
  greenery: number;
}

export interface StudioPalette {
  id: string;
  name: string;
  /** Exactly 5 curated swatches */
  swatches: readonly [string, string, string, string, string];
  flowerColors: readonly string[];
  deepTone: string;
  linen: string;
  metal: MetalFinish;
  metalHex: string;
  recipe: FlowerRecipeWeights;
}

export interface StudioVibe {
  id: string;
  name: string;
  paletteId: string;
  stageId: string;
  ceilingId: string;
  floorId: string;
  seatingId: string;
  entranceId: string;
  chairStyle: ChairStyleId;
  tableLinen: TableLinenId;
  floralDensity: number;
  dayToNight: number;
  candlelight: boolean;
  petalDrop: boolean;
  summary: string;
}

export interface LayerOption {
  id: string;
  name: string;
  note: string;
  costPKR: number;
  baseStems?: number;
}

export interface PlacedProp {
  instanceId: string;
  blueprintId: PropBlueprintId;
  x: number;
  z: number;
  rotY: number;
  scale?: PropScale;
  locked?: boolean;
  hidden?: boolean;
  customHex?: string;
  label?: string;
}

export interface CustomPhotoAlignment {
  dataUrl: string | null;
  fileName: string;
  horizonOffset: number; // -0.35 to 0.35 normalized vertical shift
  photoScale: number; // 0.6 to 1.8
}

export interface EventDesignState {
  version: number;
  id: string;
  eventName: string;
  eventTypeId: string;
  venueId: string;
  farmhouseMarquee: boolean;
  weather: WeatherType;
  season: SeasonType;
  customHall: CustomHallConfig;
  vibeId: string;
  styleVariation: StyleVariation;
  paletteId: string;
  useCustomPalette: boolean;
  customPalette: CustomPaletteConfig;
  stageId: string;
  ceilingId: string;
  floorId: string;
  seatingId: string;
  entranceId: string;
  coupleSeating: CoupleSeatingId;
  backdropFabric: boolean;
  aisleMarkers: AisleMarkerId;
  centrepieces: CentrepieceId;
  chairStyle: ChairStyleId;
  tableLinen: TableLinenId;
  candlelight: boolean;
  petalDrop: boolean;
  coldSparklers: boolean;
  lowFog: boolean;
  confetti: boolean;
  colorMood: ColorGradeMood;
  lightingTempK: number;
  layerEnabled: {
    stage: boolean;
    ceiling: boolean;
    floor: boolean;
    seating: boolean;
    entrance: boolean;
  };
  floralDensity: number; // 0-100
  dayToNight: number; // 0-100
  guests: number; // 50-1500
  placedProps: PlacedProp[];
  customPhoto: CustomPhotoAlignment;
  monogram: MonogramConfig;
  seatingAssignments: Record<number, string[]>;
}

export interface SavedConcept {
  id: string;
  name: string;
  savedAt: string;
  thumbnail: string | null;
  design: EventDesignState;
}

export interface ServiceTier {
  id: 'signature' | 'couture' | 'royale';
  name: string;
  markup: number;
  markupLabel: string;
  description: string;
}

export const STUDIO_VENUES: readonly StudioVenue[] = [
  {
    id: 'lahore-fort',
    name: 'Lahore Fort Courtyard',
    category: 'heritage',
    type: 'outdoor',
    summary: 'Carved red sandstone arcades, Mughal skyline, manicured courtyard',
    groundColor: '#a8967c',
    wallColor: '#a86752',
    skyTop: '#242b3c',
    skyHorizon: '#d8b792',
    hasTruss: true,
    defaultNight: 65,
  },
  {
    id: 'shalimar-haveli',
    name: 'Shalimar Heritage Haveli',
    category: 'heritage',
    type: 'outdoor',
    summary: 'Limewashed cusped arches, carved jharoka gallery & central baradari pool',
    groundColor: '#cbbba2',
    wallColor: '#e8decb',
    skyTop: '#263042',
    skyHorizon: '#dfb992',
    hasTruss: true,
    defaultNight: 72,
  },
  {
    id: 'pc-ballroom',
    name: 'Pearl Continental Grand Ballroom',
    category: 'hotel',
    type: 'indoor',
    summary: 'Enclosed heritage ballroom, coffered plaster ceiling, crystal span',
    groundColor: '#d9d2c3',
    wallColor: '#e6dfd0',
    skyTop: '#2b2822',
    skyHorizon: '#423c31',
    hasTruss: false,
    defaultNight: 80,
  },
  {
    id: 'nishat-grand',
    name: 'The Nishat Hotel Ballroom',
    category: 'hotel',
    type: 'indoor',
    summary: 'Contemporary Gulberg grand hall with fluted brass wall panels & high soffits',
    groundColor: '#cfc6b5',
    wallColor: '#ede6d8',
    skyTop: '#24211c',
    skyHorizon: '#3c362e',
    hasTruss: false,
    defaultNight: 85,
  },
  {
    id: 'avelon-marquee',
    name: 'Royal Palm Glass Conservatory',
    category: 'hotel',
    type: 'indoor',
    summary: 'Botanical iron-and-glass conservatory flooded with twilight glow',
    groundColor: '#dcd5c5',
    wallColor: '#e8e2d5',
    skyTop: '#222b38',
    skyHorizon: '#a8b7c4',
    hasTruss: true,
    defaultNight: 60,
  },
  {
    id: 'bedian-farmhouse',
    name: 'Private Bedian Road Farmhouse',
    category: 'outdoor',
    type: 'outdoor',
    summary: 'Expansive lawn, mature tree belt, festoon poles & optional marquee',
    groundColor: '#4f6341',
    wallColor: '#ded8c8',
    skyTop: '#283649',
    skyHorizon: '#e5cfb3',
    hasTruss: true,
    defaultNight: 55,
  },
  {
    id: 'dha-lakeside',
    name: 'Lakeview Garden Promenade',
    category: 'outdoor',
    type: 'outdoor',
    summary: 'Manicured turf bordering reflecting water basin & cypress treeline',
    groundColor: '#4d6140',
    wallColor: '#d9d1c0',
    skyTop: '#203247',
    skyHorizon: '#dfc29d',
    hasTruss: true,
    defaultNight: 58,
  },
  {
    id: 'islamabad-margalla',
    name: 'Margalla Foothills Stone Terrace',
    category: 'destination',
    type: 'outdoor',
    summary: 'Elevated limestone terrace framing misty Margalla hillside silhouettes',
    groundColor: '#bfb5a2',
    wallColor: '#c9bfab',
    skyTop: '#233245',
    skyHorizon: '#dfc9b0',
    hasTruss: true,
    defaultNight: 48,
  },
  {
    id: 'northern-valley',
    name: 'Swat Cedar Meadow',
    category: 'destination',
    type: 'outdoor',
    summary: 'Highland pine meadow surrounded by alpine cedar ridges & crisp air',
    groundColor: '#4a5f3b',
    wallColor: '#cfc8b8',
    skyTop: '#1d2d44',
    skyHorizon: '#d0d8e2',
    hasTruss: true,
    defaultNight: 42,
  },
  {
    id: 'gulberg-home',
    name: 'Gulberg Residence Courtyard',
    category: 'home',
    type: 'outdoor',
    summary: 'Intimate private residence lawn with bougainvillea wall & family marquee',
    groundColor: '#526643',
    wallColor: '#e5dcc9',
    skyTop: '#273142',
    skyHorizon: '#e5ccb0',
    hasTruss: true,
    defaultNight: 68,
  },
  {
    id: 'custom-hall',
    name: 'Build My Venue (Custom Dimensions)',
    category: 'custom',
    type: 'indoor',
    summary: 'Set exact width, length, height, walls, floors, windows, pillars & doors',
    groundColor: '#dad3c4',
    wallColor: '#e8e2d5',
    skyTop: '#24221d',
    skyHorizon: '#3c382f',
    hasTruss: true,
    defaultNight: 70,
  },
  {
    id: 'custom-photo',
    name: 'Your own photo',
    category: 'custom',
    type: 'custom',
    summary: 'Upload a site photo and align 3D shadows & decor to your horizon',
    groundColor: '#b9b09f',
    wallColor: '#dad3c4',
    skyTop: '#2b2822',
    skyHorizon: '#dfd5c3',
    hasTruss: false,
    defaultNight: 60,
  },
] as const;

export const WEATHER_OPTIONS: ReadonlyArray<{ id: WeatherType; label: string; note: string }> = [
  { id: 'clear', label: 'Clear Sky', note: 'Crisp sunlit or twilight horizon' },
  { id: 'cloudy', label: 'Soft Cloud', note: 'Diffused overcast photography light' },
  { id: 'starry', label: 'Starry Night', note: 'Overhead starfield canopy after dusk' },
  { id: 'moonlit', label: 'Full Moon', note: 'Silvery moonlight rim highlight' },
  { id: 'rain', label: 'Light Rain', note: 'Drizzle streaks & canopy umbrellas' },
] as const;

export const SEASON_OPTIONS: ReadonlyArray<{ id: SeasonType; label: string }> = [
  { id: 'spring', label: 'Spring' },
  { id: 'summer', label: 'Summer' },
  { id: 'autumn', label: 'Autumn' },
  { id: 'winter', label: 'Winter' },
] as const;

export const MONOGRAM_FRAMES: ReadonlyArray<{ id: MonogramFrameId; label: string }> = [
  { id: 'wreath', label: 'Olive Wreath' },
  { id: 'mughal-arch', label: 'Mughal Arch' },
  { id: 'octagon', label: 'Octagon Seal' },
  { id: 'double-ring', label: 'Double Ring' },
  { id: 'diamond', label: 'Atelier Diamond' },
  { id: 'botanical-oval', label: 'Botanical Oval' },
  { id: 'minimal-crest', label: 'Minimal Line' },
  { id: 'hex-frame', label: 'Hexagon Frame' },
  { id: 'scallop-seal', label: 'Royal Scallop' },
  { id: 'arch-crown', label: 'Arch & Crown' },
] as const;

export const STUDIO_PALETTES: readonly StudioPalette[] = [
  {
    id: 'ivory-champagne',
    name: 'Ivory & Champagne',
    swatches: ['#f8f5ec', '#e5dac3', '#c9a45c', '#6b675b', '#35342a'],
    flowerColors: ['#fbf9f3', '#efe6d5', '#e3d3b4', '#d4bf98'],
    deepTone: '#3a372e',
    linen: '#f3efe4',
    metal: 'champagne',
    metalHex: '#c9a45c',
    recipe: { roses: 0.44, babysBreath: 0.18, marigolds: 0.0, peonies: 0.14, hydrangeas: 0.08, greenery: 0.16 },
  },
  {
    id: 'blush-sage',
    name: 'Blush & Sage',
    swatches: ['#faf3f0', '#e7c6c0', '#8fa084', '#c9a45c', '#404b3a'],
    flowerColors: ['#faf3f0', '#ebc8c1', '#dfa9a1', '#95a789'],
    deepTone: '#404b3a',
    linen: '#f6f1ea',
    metal: 'brass',
    metalHex: '#c2a467',
    recipe: { roses: 0.36, babysBreath: 0.14, marigolds: 0.0, peonies: 0.24, hydrangeas: 0.1, greenery: 0.16 },
  },
  {
    id: 'burgundy-gold',
    name: 'Burgundy & Gold',
    swatches: ['#f1e7d9', '#99343d', '#6c2229', '#c9a45c', '#2c1719'],
    flowerColors: ['#70232a', '#99343d', '#f1e7d9', '#cfa64e'],
    deepTone: '#2c1719',
    linen: '#eee5d8',
    metal: 'gold',
    metalHex: '#cfa64e',
    recipe: { roses: 0.42, babysBreath: 0.08, marigolds: 0.0, peonies: 0.18, hydrangeas: 0.16, greenery: 0.16 },
  },
  {
    id: 'marigold-fuchsia',
    name: 'Marigold & Fuchsia',
    swatches: ['#f6eedb', '#f4bd33', '#e59a24', '#b7285d', '#3a221d'],
    flowerColors: ['#ea9c1f', '#f4bd33', '#c22962', '#f7e4b2'],
    deepTone: '#3a221d',
    linen: '#f4ebd7',
    metal: 'brass',
    metalHex: '#c89b44',
    recipe: { roses: 0.22, babysBreath: 0.08, marigolds: 0.46, peonies: 0.06, hydrangeas: 0.04, greenery: 0.14 },
  },
  {
    id: 'midnight-silver',
    name: 'Midnight & Silver',
    swatches: ['#f8f9fb', '#dde3ec', '#9ba8bc', '#1f2838', '#141923'],
    flowerColors: ['#f8f9fb', '#dde3ec', '#c9d3e3', '#9ba8bc'],
    deepTone: '#141923',
    linen: '#edf0f5',
    metal: 'silver',
    metalHex: '#c2c8d1',
    recipe: { roses: 0.36, babysBreath: 0.2, marigolds: 0.0, peonies: 0.12, hydrangeas: 0.18, greenery: 0.14 },
  },
  {
    id: 'sage-terracotta',
    name: 'Sage & Terracotta',
    swatches: ['#f5eee2', '#d2896a', '#b86346', '#849678', '#3d362c'],
    flowerColors: ['#f5eee2', '#c87355', '#db9a7d', '#87997b'],
    deepTone: '#3d362c',
    linen: '#f2ece0',
    metal: 'brass',
    metalHex: '#be9a5c',
    recipe: { roses: 0.34, babysBreath: 0.14, marigolds: 0.12, peonies: 0.14, hydrangeas: 0.08, greenery: 0.18 },
  },
  {
    id: 'lilac-pearl',
    name: 'Lilac & Pearl',
    swatches: ['#f8f6fa', '#eadce9', '#cbbbd8', '#9884ad', '#4a4352'],
    flowerColors: ['#f8f6fa', '#d3c2e0', '#eadce9', '#b89ec9'],
    deepTone: '#4a4352',
    linen: '#f5f2f7',
    metal: 'silver',
    metalHex: '#c5c9cf',
    recipe: { roses: 0.3, babysBreath: 0.16, marigolds: 0.0, peonies: 0.18, hydrangeas: 0.22, greenery: 0.14 },
  },
  {
    id: 'sage-pearl',
    name: 'Sage & Pearl',
    swatches: ['#faf8f2', '#e4ddd0', '#9db090', '#6d8062', '#2f3b2b'],
    flowerColors: ['#faf8f2', '#e4eadf', '#c7d3be', '#92a486'],
    deepTone: '#2f3b2b',
    linen: '#f3f0e6',
    metal: 'champagne',
    metalHex: '#c7b892',
    recipe: { roses: 0.36, babysBreath: 0.18, marigolds: 0.0, peonies: 0.16, hydrangeas: 0.1, greenery: 0.2 },
  },
  {
    id: 'emerald-ivory',
    name: 'Emerald & Ivory',
    swatches: ['#f0ede2', '#e5dac3', '#c9a45c', '#264432', '#1c2b21'],
    flowerColors: ['#faf7ee', '#e9e3d3', '#c9a45c', '#355e45'],
    deepTone: '#1c2b21',
    linen: '#f0ede2',
    metal: 'gold',
    metalHex: '#cca75a',
    recipe: { roses: 0.38, babysBreath: 0.14, marigolds: 0.0, peonies: 0.14, hydrangeas: 0.16, greenery: 0.18 },
  },
  // Phase 2 Additions (16 curated palettes -> 25 total)
  {
    id: 'dusty-rose-pewter',
    name: 'Dusty Rose & Pewter',
    swatches: ['#f7f3f0', '#dcc1c0', '#b58a8a', '#7c7e83', '#3d3739'],
    flowerColors: ['#f7f3f0', '#dcc1c0', '#c99c9d', '#a27a7b'],
    deepTone: '#3d3739',
    linen: '#f3eeea',
    metal: 'silver',
    metalHex: '#aeb3ba',
    recipe: { roses: 0.4, babysBreath: 0.14, marigolds: 0.0, peonies: 0.2, hydrangeas: 0.12, greenery: 0.14 },
  },
  {
    id: 'peacock-cobalt',
    name: 'Peacock & Cobalt Gold',
    swatches: ['#f6f2e9', '#1e6e72', '#18426b', '#d4a64a', '#102438'],
    flowerColors: ['#f6f2e9', '#d4a64a', '#247378', '#224f7c'],
    deepTone: '#102438',
    linen: '#efe9db',
    metal: 'gold',
    metalHex: '#d4a64a',
    recipe: { roses: 0.3, babysBreath: 0.12, marigolds: 0.1, peonies: 0.16, hydrangeas: 0.18, greenery: 0.14 },
  },
  {
    id: 'terracotta-olive',
    name: 'Terracotta & Olive Grove',
    swatches: ['#f5efe4', '#df9b7a', '#b66144', '#6d7a57', '#353a2b'],
    flowerColors: ['#f5efe4', '#df9b7a', '#c37151', '#77855f'],
    deepTone: '#353a2b',
    linen: '#f1eadc',
    metal: 'brass',
    metalHex: '#c09555',
    recipe: { roses: 0.34, babysBreath: 0.1, marigolds: 0.14, peonies: 0.14, hydrangeas: 0.08, greenery: 0.2 },
  },
  {
    id: 'coral-peach-cream',
    name: 'Amalfi Coral & Peach',
    swatches: ['#fbf6ed', '#f5ccb0', '#e3876e', '#f0c457', '#4e3f35'],
    flowerColors: ['#fbf6ed', '#f5ccb0', '#e3876e', '#f0c457'],
    deepTone: '#4e3f35',
    linen: '#f7f1e6',
    metal: 'brass',
    metalHex: '#c6a25c',
    recipe: { roses: 0.36, babysBreath: 0.12, marigolds: 0.16, peonies: 0.18, hydrangeas: 0.04, greenery: 0.14 },
  },
  {
    id: 'plum-antique-gold',
    name: 'Royal Plum & Gold',
    swatches: ['#f4ece4', '#b4879f', '#6b2f4d', '#c9a45c', '#291420'],
    flowerColors: ['#f4ece4', '#a86b8b', '#6b2f4d', '#cfa64e'],
    deepTone: '#291420',
    linen: '#efe6da',
    metal: 'gold',
    metalHex: '#cfa64e',
    recipe: { roses: 0.42, babysBreath: 0.08, marigolds: 0.0, peonies: 0.22, hydrangeas: 0.14, greenery: 0.14 },
  },
  {
    id: 'champagne-onyx',
    name: 'Champagne & Onyx',
    swatches: ['#faf7f0', '#e3d5ba', '#c9a45c', '#45423b', '#181715'],
    flowerColors: ['#faf7f0', '#efe4ce', '#d5c097', '#c9a45c'],
    deepTone: '#181715',
    linen: '#f4eee2',
    metal: 'champagne',
    metalHex: '#d2b270',
    recipe: { roses: 0.46, babysBreath: 0.14, marigolds: 0.0, peonies: 0.18, hydrangeas: 0.1, greenery: 0.12 },
  },
  {
    id: 'buttercream-honey',
    name: 'Buttercream & Honey',
    swatches: ['#fcf9ed', '#f4e3ad', '#e0ba68', '#9c7838', '#443723'],
    flowerColors: ['#fcf9ed', '#f4e3ad', '#e6c373', '#d4a64a'],
    deepTone: '#443723',
    linen: '#f9f4e4',
    metal: 'gold',
    metalHex: '#d6ae55',
    recipe: { roses: 0.34, babysBreath: 0.16, marigolds: 0.18, peonies: 0.14, hydrangeas: 0.04, greenery: 0.14 },
  },
  {
    id: 'ruby-velvet-rose',
    name: 'Ruby Velvet & Rose',
    swatches: ['#f7ecef', '#e3b3bd', '#a22c44', '#c9a45c', '#361119'],
    flowerColors: ['#f7ecef', '#df9aa8', '#a22c44', '#7e1d31'],
    deepTone: '#361119',
    linen: '#f3e9ec',
    metal: 'rose-gold',
    metalHex: '#cf9b86',
    recipe: { roses: 0.48, babysBreath: 0.1, marigolds: 0.0, peonies: 0.2, hydrangeas: 0.1, greenery: 0.12 },
  },
  {
    id: 'pistachio-almond',
    name: 'Pistachio & Almond Blossom',
    swatches: ['#f8f5ec', '#e5ddc8', '#b7c7a3', '#8ca178', '#3c4734'],
    flowerColors: ['#f8f5ec', '#ebdfc9', '#c2d1ae', '#9cb089'],
    deepTone: '#3c4734',
    linen: '#f2eee3',
    metal: 'champagne',
    metalHex: '#c7b58a',
    recipe: { roses: 0.34, babysBreath: 0.18, marigolds: 0.0, peonies: 0.18, hydrangeas: 0.1, greenery: 0.2 },
  },
  {
    id: 'lavender-mist',
    name: 'Provence Lavender & Mist',
    swatches: ['#f8f6fb', '#dcd3ea', '#a999cb', '#7a8a76', '#3d394a'],
    flowerColors: ['#f8f6fb', '#dcd3ea', '#b6a5d6', '#9281b5'],
    deepTone: '#3d394a',
    linen: '#f4f1f8',
    metal: 'silver',
    metalHex: '#c4c7cf',
    recipe: { roses: 0.3, babysBreath: 0.18, marigolds: 0.0, peonies: 0.16, hydrangeas: 0.2, greenery: 0.16 },
  },
  {
    id: 'cobalt-porcelain',
    name: 'Cobalt & Ming Porcelain',
    swatches: ['#fafbfd', '#dce6f3', '#496fa8', '#223e73', '#162442'],
    flowerColors: ['#fafbfd', '#dce6f3', '#6b8ec2', '#2f538c'],
    deepTone: '#162442',
    linen: '#f4f7fb',
    metal: 'chrome',
    metalHex: '#cfd5dd',
    recipe: { roses: 0.34, babysBreath: 0.14, marigolds: 0.0, peonies: 0.14, hydrangeas: 0.26, greenery: 0.12 },
  },
  {
    id: 'amber-spice',
    name: 'Autumn Amber & Spice',
    swatches: ['#f6ede1', '#e0a96d', '#b8622e', '#7c361e', '#382218'],
    flowerColors: ['#f6ede1', '#e0a96d', '#c76e34', '#943f22'],
    deepTone: '#382218',
    linen: '#efe4d4',
    metal: 'brass',
    metalHex: '#bf8c42',
    recipe: { roses: 0.3, babysBreath: 0.08, marigolds: 0.28, peonies: 0.12, hydrangeas: 0.06, greenery: 0.16 },
  },
  {
    id: 'cocoa-caramel',
    name: 'Espresso & Caramel Silk',
    swatches: ['#f7f0e6', '#dec4a4', '#b88e62', '#6e4e35', '#2d2018'],
    flowerColors: ['#f7f0e6', '#e4ccb0', '#c49d73', '#8c6544'],
    deepTone: '#2d2018',
    linen: '#f2e8da',
    metal: 'rose-gold',
    metalHex: '#c99679',
    recipe: { roses: 0.42, babysBreath: 0.12, marigolds: 0.0, peonies: 0.2, hydrangeas: 0.1, greenery: 0.16 },
  },
  {
    id: 'forest-fern-dew',
    name: 'Botanical Forest & Dew',
    swatches: ['#f7f5ee', '#d6dfd0', '#708c69', '#3f5a3e', '#1e2e20'],
    flowerColors: ['#faf8f2', '#d6dfd0', '#8fa888', '#52704e'],
    deepTone: '#1e2e20',
    linen: '#eef2ea',
    metal: 'brass',
    metalHex: '#bba062',
    recipe: { roses: 0.28, babysBreath: 0.16, marigolds: 0.0, peonies: 0.12, hydrangeas: 0.14, greenery: 0.3 },
  },
  {
    id: 'ivory-charcoal',
    name: 'Architectural Ivory & Slate',
    swatches: ['#faf9f5', '#e4e2dc', '#a4a29a', '#52524e', '#222220'],
    flowerColors: ['#faf9f5', '#eeece5', '#d9d6cd', '#b8b5ab'],
    deepTone: '#222220',
    linen: '#f3f1eb',
    metal: 'chrome',
    metalHex: '#c6c9cc',
    recipe: { roses: 0.46, babysBreath: 0.16, marigolds: 0.0, peonies: 0.14, hydrangeas: 0.12, greenery: 0.12 },
  },
  {
    id: 'sunset-bougainvillea',
    name: 'Lahore Sunset & Bougainvillea',
    swatches: ['#fbf0eb', '#f2b19d', '#d94d7a', '#f0a633', '#491d2b'],
    flowerColors: ['#f9e6df', '#e35584', '#f0a633', '#c23163'],
    deepTone: '#491d2b',
    linen: '#f6ebe5',
    metal: 'gold',
    metalHex: '#d2a24c',
    recipe: { roses: 0.3, babysBreath: 0.08, marigolds: 0.26, peonies: 0.14, hydrangeas: 0.08, greenery: 0.14 },
  },
] as const;

export const STUDIO_STAGES: readonly LayerOption[] = [
  { id: 'mughal-jharoka', name: 'Mughal Jharoka Arch', note: '3 carved cusped arches, domes & brass gold leaf', costPKR: 480000, baseStems: 780 },
  { id: 'white-rose-wall', name: 'Monolithic White Rose Wall', note: 'Curved floor-to-ceiling floral mosaic wall', costPKR: 620000, baseStems: 1450 },
  { id: 'mirrored-tunnel', name: 'Mirrored Tunnel', note: '7 reflective geometric portal frames behind the couple', costPKR: 540000, baseStems: 620 },
  { id: 'marigold-jhoola', name: 'Marigold Jhoola', note: 'Carved timber swing hung before dense marigold strands', costPKR: 390000, baseStems: 880 },
  { id: 'floral-moon-gate', name: 'Floral Moon Gate', note: '6 m circular brass-framed crescent ring of garden blooms', costPKR: 460000, baseStems: 1020 },
  { id: 'velvet-swag', name: 'Velvet Swag Backdrop', note: 'Pleated velvet drape columns with antique brass sconces', costPKR: 340000, baseStems: 520 },
  { id: 'floral-pillar-garden', name: 'Floral Pillar Garden', note: '7 staggered botanical plinths at varied architectural heights', costPKR: 430000, baseStems: 1120 },
  { id: 'gota-lotus-bench', name: 'Gota Lotus Bench', note: 'Sculpted lotus backrest & mirror-bordered mehndi pavilion', costPKR: 360000, baseStems: 690 },
  { id: 'haveli-drape-sage', name: 'Haveli Drape & Sage', note: 'Limewashed haveli arches with sheer raw-silk swags', costPKR: 410000, baseStems: 680 },
  { id: 'garlanded-mandap', name: 'Garlanded Mandap Canopy', note: 'Four gilded pillars supporting a fabric & floral crown', costPKR: 510000, baseStems: 980 },
  { id: 'led-video-wall', name: 'Curved LED Video Wall Stage', note: 'Sleek curved LED backdrop framed in floral meadow borders', costPKR: 690000, baseStems: 540 },
  { id: 'qawwali-takt', name: 'Qawwali & Acoustic Takt', note: 'Carpets, bolster cushions, carved jharoka rail & warm lanterns', costPKR: 345000, baseStems: 420 },
] as const;

export const STUDIO_CEILINGS: readonly LayerOption[] = [
  { id: 'fairy-canopy', name: 'Fairy-Light Canopy', note: 'Warm 2700K canopy draped across room span', costPKR: 210000, baseStems: 0 },
  { id: 'suspended-wisteria', name: 'Suspended Wisteria', note: 'Hundreds of cascading overhead floral racemes', costPKR: 420000, baseStems: 650 },
  { id: 'crystal-chandeliers', name: 'Crystal Chandeliers', note: 'Tiered brass & crystal chandeliers on rigging', costPKR: 380000, baseStems: 80 },
  { id: 'draped-silk', name: 'Draped Silk Canopy', note: 'Billowing sheer ivory ceiling swags radiating from center', costPKR: 260000, baseStems: 0 },
  { id: 'hanging-lanterns', name: 'Hanging Lantern Sky', note: 'Warm perforated brass lanterns at staggered elevations', costPKR: 290000, baseStems: 0 },
  { id: 'ribbon-canopy', name: 'Canopy of Ribbons', note: 'Flowing satin streamers catching breeze and uplight', costPKR: 175000, baseStems: 0 },
  { id: 'festoon-bulbs', name: 'Festoon Bulb Strings', note: 'Warm Edison filament strings for open courtyards', costPKR: 140000, baseStems: 0 },
  { id: 'gota-strands', name: 'Gota Strand Canopy', note: 'Shimmering gota tassels and marigold strings overhead', costPKR: 195000, baseStems: 240 },
  { id: 'floral-ring-halo', name: 'Suspended Floral Halo Rings', note: 'Concentric gilded floral chandelier rings over the aisle', costPKR: 460000, baseStems: 720 },
  { id: 'mirror-disco-cluster', name: 'Faceted Mirror Globe Cluster', note: 'Reflective mirror orbs & pin-spots above the dancefloor', costPKR: 245000, baseStems: 0 },
  { id: 'open-sky', name: 'Open Sky', note: 'Unobstructed night sky or venue architecture', costPKR: 0, baseStems: 0 },
] as const;

export const STUDIO_FLOORS: readonly LayerOption[] = [
  { id: 'glossy-acrylic', name: 'Glossy Acrylic', note: 'High-sheen ivory stage deck & reflected aisle', costPKR: 220000 },
  { id: 'mirrored-runner', name: 'Mirrored Floral Runner', note: 'Reflective catwalk aisle bordered by low bloom troughs', costPKR: 260000, baseStems: 340 },
  { id: 'persian-rug', name: 'Persian Rug Walkway', note: 'Heirloom woven kilim & Persian carpet aisle runner', costPKR: 185000 },
  { id: 'marble-chequer', name: 'Marble Chequer Floor', note: 'Honed ivory and olive-veined marble dancefloor', costPKR: 295000 },
  { id: 'rose-petal-carpet', name: 'Rose-Petal Carpet', note: 'Thick hand-laid fresh petal aisle runner', costPKR: 145000, baseStems: 420 },
  { id: 'led-dancefloor', name: 'Illuminated Acrylic Dancefloor', note: 'Starlit & warm monogram border acrylic floor span', costPKR: 340000 },
  { id: 'natural-lawn', name: 'Natural Lawn', note: 'Existing manicured grass or venue limestone floor', costPKR: 0 },
] as const;

export const STUDIO_SEATING: readonly LayerOption[] = [
  { id: 'velvet-banquets', name: 'Velvet Banquets', note: 'Long 12-guest upholstered banquet runs along the aisle', costPKR: 240000 },
  { id: 'royal-mirror-banquets', name: 'Royal Mirror Banquet Tables', note: 'Reflective glass-top 12-seat banquet runs', costPKR: 320000 },
  { id: 'round-tables', name: 'Round Tables', note: 'Classic 10-seat draped round dining tables', costPKR: 190000 },
  { id: 'gold-chiavari', name: 'Gold Chiavari', note: 'Theatre & banquet rows of gold Chiavari chairs', costPKR: 175000 },
  { id: 'haveli-daybeds', name: 'Haveli Daybeds', note: 'Carved timber charpais & bolster cushions for Mehndi', costPKR: 260000 },
  { id: 'majlis-lounge', name: 'Majlis Lounge Seating', note: 'Low floor cushions, bolsters & brass coffee tables', costPKR: 280000 },
] as const;

export const STUDIO_ENTRANCES: readonly LayerOption[] = [
  { id: 'floral-arch', name: 'Floral Entrance Arch', note: 'Grand freestanding arch dense with seasonal blooms', costPKR: 165000, baseStems: 320 },
  { id: 'mirror-welcome', name: 'Mirror Welcome Sign', note: 'Framed mirror easel flanked by floral urns', costPKR: 85000, baseStems: 140 },
  { id: 'pearl-drape', name: 'Pearl & Drape Doorway', note: 'Sheer silk portals strung with warm pearl swags', costPKR: 155000, baseStems: 180 },
  { id: 'satin-welcome', name: 'Satin Welcome Table', note: 'Draped console table with brass tapers and florals', costPKR: 95000, baseStems: 150 },
  { id: 'balloon-arch', name: 'Balloon Arch Backdrop', note: 'Sculpted matte palette balloon & botanical arc', costPKR: 110000, baseStems: 90 },
  { id: 'floral-tunnel', name: 'Floral Arch Tunnel', note: '6 m walk-through arch corridor wrapped in foliage', costPKR: 310000, baseStems: 620 },
  { id: 'fairy-walkway', name: 'Fairy-Light Walkway', note: 'Arched steel ribs laced with warm twinkle lights', costPKR: 225000, baseStems: 140 },
  { id: 'brass-jaali-gate', name: 'Mughal Brass Jaali Portal', note: 'Carved filigree brass arrival gate flanked by torches', costPKR: 215000, baseStems: 210 },
  { id: 'gobo-red-carpet', name: 'Gobo Carpet Welcome', note: 'Velvet arrival runner with stanchions & overhead crest light', costPKR: 145000, baseStems: 120 },
] as const;

export const STUDIO_VIBES: readonly StudioVibe[] = [
  {
    id: 'candlelit-classic',
    name: 'Candlelit Classic',
    paletteId: 'ivory-champagne',
    stageId: 'haveli-drape-sage',
    ceilingId: 'crystal-chandeliers',
    floorId: 'glossy-acrylic',
    seatingId: 'velvet-banquets',
    entranceId: 'pearl-drape',
    chairStyle: 'velvet-dining',
    tableLinen: 'ivory-matte',
    floralDensity: 65,
    dayToNight: 78,
    candlelight: true,
    petalDrop: false,
    summary: 'Long ivory tables, beeswax tapers, antique gold, and quiet proportion.',
  },
  {
    id: 'serene-romantic',
    name: 'Serene Romantic',
    paletteId: 'sage-pearl',
    stageId: 'floral-moon-gate',
    ceilingId: 'draped-silk',
    floorId: 'natural-lawn',
    seatingId: 'round-tables',
    entranceId: 'mirror-welcome',
    chairStyle: 'crossback-timber',
    tableLinen: 'sage-linen',
    floralDensity: 45,
    dayToNight: 32,
    candlelight: true,
    petalDrop: false,
    summary: 'Diffused daylight, raw silk drapery, soft sage foliage, and breathing room.',
  },
  {
    id: 'garden-in-bloom',
    name: 'Garden in Bloom',
    paletteId: 'blush-sage',
    stageId: 'floral-pillar-garden',
    ceilingId: 'suspended-wisteria',
    floorId: 'rose-petal-carpet',
    seatingId: 'gold-chiavari',
    entranceId: 'floral-tunnel',
    chairStyle: 'chiavari-gold',
    tableLinen: 'textured-raw-silk',
    floralDensity: 88,
    dayToNight: 50,
    candlelight: true,
    petalDrop: true,
    summary: 'Suspended wisteria, lush garden roses, and organic botanical movement.',
  },
  {
    id: 'radiant-evening',
    name: 'Radiant Evening',
    paletteId: 'emerald-ivory',
    stageId: 'white-rose-wall',
    ceilingId: 'fairy-canopy',
    floorId: 'mirrored-runner',
    seatingId: 'royal-mirror-banquets',
    entranceId: 'fairy-walkway',
    chairStyle: 'ghost-acrylic',
    tableLinen: 'champagne-satin',
    floralDensity: 75,
    dayToNight: 92,
    candlelight: true,
    petalDrop: false,
    summary: 'Crystal chandeliers, fairy-light ceilings, and mirror-topped banquet runs.',
  },
  {
    id: 'mughal-heirloom',
    name: 'Mughal Heirloom',
    paletteId: 'marigold-fuchsia',
    stageId: 'mughal-jharoka',
    ceilingId: 'hanging-lanterns',
    floorId: 'persian-rug',
    seatingId: 'haveli-daybeds',
    entranceId: 'floral-arch',
    chairStyle: 'crossback-timber',
    tableLinen: 'textured-raw-silk',
    floralDensity: 80,
    dayToNight: 68,
    candlelight: true,
    petalDrop: true,
    summary: 'Carved jharoka arches, marigold strands, Persian rugs, and brass lanterns.',
  },
  // Phase 2 Additions (24 more curated styles -> 29 total)
  {
    id: 'royal-darbar',
    name: 'Royal Darbar',
    paletteId: 'burgundy-gold',
    stageId: 'mughal-jharoka',
    ceilingId: 'crystal-chandeliers',
    floorId: 'persian-rug',
    seatingId: 'velvet-banquets',
    entranceId: 'floral-arch',
    chairStyle: 'velvet-dining',
    tableLinen: 'champagne-satin',
    floralDensity: 82,
    dayToNight: 82,
    candlelight: true,
    petalDrop: true,
    summary: 'Regal crimson velvet, antique brass finials, and palace courtyard proportion.',
  },
  {
    id: 'french-chateau',
    name: 'French Château',
    paletteId: 'champagne-onyx',
    stageId: 'haveli-drape-sage',
    ceilingId: 'crystal-chandeliers',
    floorId: 'marble-chequer',
    seatingId: 'round-tables',
    entranceId: 'pearl-drape',
    chairStyle: 'chiavari-gold',
    tableLinen: 'ivory-matte',
    floralDensity: 70,
    dayToNight: 64,
    candlelight: true,
    petalDrop: false,
    summary: 'Checkered limestone floor, sculptural urns, and Parisian crystal chandeliers.',
  },
  {
    id: 'amalfi-citrus',
    name: 'Amalfi Citrus Courtyard',
    paletteId: 'coral-peach-cream',
    stageId: 'floral-moon-gate',
    ceilingId: 'festoon-bulbs',
    floorId: 'natural-lawn',
    seatingId: 'round-tables',
    entranceId: 'floral-arch',
    chairStyle: 'crossback-timber',
    tableLinen: 'ivory-matte',
    floralDensity: 68,
    dayToNight: 28,
    candlelight: true,
    petalDrop: false,
    summary: 'Sun-washed coral roses, warm Edison festoons, and timber bistro seating.',
  },
  {
    id: 'minimalist-architectural',
    name: 'Minimalist Architectural',
    paletteId: 'ivory-charcoal',
    stageId: 'white-rose-wall',
    ceilingId: 'open-sky',
    floorId: 'glossy-acrylic',
    seatingId: 'royal-mirror-banquets',
    entranceId: 'mirror-welcome',
    chairStyle: 'ghost-acrylic',
    tableLinen: 'ivory-matte',
    floralDensity: 40,
    dayToNight: 55,
    candlelight: true,
    petalDrop: false,
    summary: 'Clean sculptural geometry, monochrome ivory blooms, and negative space.',
  },
  {
    id: 'mirror-acrylic-modern',
    name: 'Mirror & Acrylic Modern',
    paletteId: 'midnight-silver',
    stageId: 'mirrored-tunnel',
    ceilingId: 'crystal-chandeliers',
    floorId: 'mirrored-runner',
    seatingId: 'royal-mirror-banquets',
    entranceId: 'mirror-welcome',
    chairStyle: 'ghost-acrylic',
    tableLinen: 'champagne-satin',
    floralDensity: 72,
    dayToNight: 88,
    candlelight: true,
    petalDrop: false,
    summary: 'Seven mirrored portals reflecting chandeliers over gleaming banquet runs.',
  },
  {
    id: 'pearl-monochrome',
    name: 'Pearl Monochrome',
    paletteId: 'sage-pearl',
    stageId: 'white-rose-wall',
    ceilingId: 'draped-silk',
    floorId: 'glossy-acrylic',
    seatingId: 'velvet-banquets',
    entranceId: 'pearl-drape',
    chairStyle: 'chiavari-gold',
    tableLinen: 'ivory-matte',
    floralDensity: 84,
    dayToNight: 48,
    candlelight: true,
    petalDrop: false,
    summary: 'Layered ivory roses, billowing silk canopies, and high-gloss floor reflections.',
  },
  {
    id: 'boho-pampas-desert',
    name: 'Boho Pampas & Clay',
    paletteId: 'sage-terracotta',
    stageId: 'floral-moon-gate',
    ceilingId: 'ribbon-canopy',
    floorId: 'persian-rug',
    seatingId: 'majlis-lounge',
    entranceId: 'satin-welcome',
    chairStyle: 'crossback-timber',
    tableLinen: 'textured-raw-silk',
    floralDensity: 58,
    dayToNight: 46,
    candlelight: true,
    petalDrop: false,
    summary: 'Dried pampas plumes, terracotta linens, woven kilims, and amber sunset light.',
  },
  {
    id: 'sufi-qawwali-night',
    name: 'Sufi Qawwali Courtyard',
    paletteId: 'ruby-velvet-rose',
    stageId: 'velvet-swag',
    ceilingId: 'hanging-lanterns',
    floorId: 'persian-rug',
    seatingId: 'majlis-lounge',
    entranceId: 'fairy-walkway',
    chairStyle: 'velvet-dining',
    tableLinen: 'champagne-satin',
    floralDensity: 64,
    dayToNight: 94,
    candlelight: true,
    petalDrop: true,
    summary: 'Intimate low majlis bolsters, perforated brass lanterns, and deep ruby velvet.',
  },
  {
    id: 'moroccan-riad',
    name: 'Moroccan Riad',
    paletteId: 'peacock-cobalt',
    stageId: 'mughal-jharoka',
    ceilingId: 'hanging-lanterns',
    floorId: 'marble-chequer',
    seatingId: 'majlis-lounge',
    entranceId: 'pearl-drape',
    chairStyle: 'velvet-dining',
    tableLinen: 'textured-raw-silk',
    floralDensity: 60,
    dayToNight: 76,
    candlelight: true,
    petalDrop: false,
    summary: 'Lantern constellations, jewel cobalt tones, and carved arch silhouettes.',
  },
  {
    id: 'rajasthani-marigold',
    name: 'Basant Marigold Mela',
    paletteId: 'sunset-bougainvillea',
    stageId: 'marigold-jhoola',
    ceilingId: 'gota-strands',
    floorId: 'rose-petal-carpet',
    seatingId: 'haveli-daybeds',
    entranceId: 'floral-arch',
    chairStyle: 'crossback-timber',
    tableLinen: 'textured-raw-silk',
    floralDensity: 90,
    dayToNight: 38,
    candlelight: true,
    petalDrop: true,
    summary: 'Abundant saffron genda curtains, bougainvillea accents, and sparkling gota.',
  },
  {
    id: 'emerald-forest',
    name: 'Emerald Enchanted Forest',
    paletteId: 'forest-fern-dew',
    stageId: 'floral-pillar-garden',
    ceilingId: 'suspended-wisteria',
    floorId: 'natural-lawn',
    seatingId: 'velvet-banquets',
    entranceId: 'floral-tunnel',
    chairStyle: 'velvet-dining',
    tableLinen: 'sage-linen',
    floralDensity: 88,
    dayToNight: 62,
    candlelight: true,
    petalDrop: false,
    summary: 'Fern & eucalyptus canopies, mossy botanical plinths, and deep woodland velvet.',
  },
  {
    id: 'celestial-starlight',
    name: 'Celestial Starlight',
    paletteId: 'cobalt-porcelain',
    stageId: 'mirrored-tunnel',
    ceilingId: 'fairy-canopy',
    floorId: 'mirrored-runner',
    seatingId: 'royal-mirror-banquets',
    entranceId: 'fairy-walkway',
    chairStyle: 'ghost-acrylic',
    tableLinen: 'champagne-satin',
    floralDensity: 62,
    dayToNight: 96,
    candlelight: true,
    petalDrop: false,
    summary: 'Midnight sapphire glow, mirrored catwalks, and dense warm starlight canopies.',
  },
  {
    id: 'art-deco-gatsby',
    name: 'Art Deco Brass Soirée',
    paletteId: 'champagne-onyx',
    stageId: 'mirrored-tunnel',
    ceilingId: 'crystal-chandeliers',
    floorId: 'marble-chequer',
    seatingId: 'velvet-banquets',
    entranceId: 'mirror-welcome',
    chairStyle: 'chiavari-gold',
    tableLinen: 'champagne-satin',
    floralDensity: 66,
    dayToNight: 88,
    candlelight: true,
    petalDrop: false,
    summary: 'Gilded geometry, black-and-ivory symmetry, and dramatic evening uplighting.',
  },
  {
    id: 'pastel-tea-garden',
    name: 'Pastel Tea Conservatory',
    paletteId: 'pistachio-almond',
    stageId: 'floral-moon-gate',
    ceilingId: 'ribbon-canopy',
    floorId: 'natural-lawn',
    seatingId: 'round-tables',
    entranceId: 'floral-arch',
    chairStyle: 'crossback-timber',
    tableLinen: 'ivory-matte',
    floralDensity: 72,
    dayToNight: 18,
    candlelight: false,
    petalDrop: false,
    summary: 'Daylight conservatory atmosphere with pistachio sage, ribbons, and garden blooms.',
  },
  {
    id: 'terracotta-mediterranean',
    name: 'Terracotta Olive Villa',
    paletteId: 'terracotta-olive',
    stageId: 'haveli-drape-sage',
    ceilingId: 'festoon-bulbs',
    floorId: 'natural-lawn',
    seatingId: 'round-tables',
    entranceId: 'satin-welcome',
    chairStyle: 'crossback-timber',
    tableLinen: 'textured-raw-silk',
    floralDensity: 56,
    dayToNight: 42,
    candlelight: true,
    petalDrop: false,
    summary: 'Sun-baked clay warmth, trailing olive foliage, and casual courtyard hospitality.',
  },
  {
    id: 'cherry-blossom-spring',
    name: 'Blossom Spring Canopy',
    paletteId: 'blush-sage',
    stageId: 'garlanded-mandap',
    ceilingId: 'suspended-wisteria',
    floorId: 'rose-petal-carpet',
    seatingId: 'gold-chiavari',
    entranceId: 'floral-tunnel',
    chairStyle: 'chiavari-gold',
    tableLinen: 'ivory-matte',
    floralDensity: 92,
    dayToNight: 35,
    candlelight: true,
    petalDrop: true,
    summary: 'Cascading blush blossom canopies and softly drifting rose-petal aisles.',
  },
  {
    id: 'midnight-velvet-noir',
    name: 'Midnight Velvet Noir',
    paletteId: 'plum-antique-gold',
    stageId: 'velvet-swag',
    ceilingId: 'crystal-chandeliers',
    floorId: 'glossy-acrylic',
    seatingId: 'velvet-banquets',
    entranceId: 'pearl-drape',
    chairStyle: 'velvet-dining',
    tableLinen: 'champagne-satin',
    floralDensity: 70,
    dayToNight: 95,
    candlelight: true,
    petalDrop: false,
    summary: 'Moody plum drapery, antique brass candle clusters, and theatrical shadows.',
  },
  {
    id: 'vintage-english-library',
    name: 'Heirloom Salon',
    paletteId: 'cocoa-caramel',
    stageId: 'velvet-swag',
    ceilingId: 'hanging-lanterns',
    floorId: 'persian-rug',
    seatingId: 'velvet-banquets',
    entranceId: 'satin-welcome',
    chairStyle: 'velvet-dining',
    tableLinen: 'textured-raw-silk',
    floralDensity: 54,
    dayToNight: 72,
    candlelight: true,
    petalDrop: false,
    summary: 'Caramel silk, walnut timber undertones, and intimate dinner-salon warmth.',
  },
  {
    id: 'lavender-provence',
    name: 'Lavender Provence Lawn',
    paletteId: 'lavender-mist',
    stageId: 'floral-pillar-garden',
    ceilingId: 'draped-silk',
    floorId: 'natural-lawn',
    seatingId: 'round-tables',
    entranceId: 'floral-arch',
    chairStyle: 'crossback-timber',
    tableLinen: 'ivory-matte',
    floralDensity: 74,
    dayToNight: 36,
    candlelight: true,
    petalDrop: false,
    summary: 'Lilac & hydrangea garden clusters veiled under soft sheer ceiling swags.',
  },
  {
    id: 'copper-industrial-loft',
    name: 'Burnished Brass Pavilion',
    paletteId: 'amber-spice',
    stageId: 'haveli-drape-sage',
    ceilingId: 'festoon-bulbs',
    floorId: 'marble-chequer',
    seatingId: 'round-tables',
    entranceId: 'fairy-walkway',
    chairStyle: 'crossback-timber',
    tableLinen: 'textured-raw-silk',
    floralDensity: 52,
    dayToNight: 66,
    candlelight: true,
    petalDrop: false,
    summary: 'Warm Edison bulbs, burnished spice florals, and modern loft architecture.',
  },
  {
    id: 'white-sculpture-gallery',
    name: 'White Gallery & Busts',
    paletteId: 'ivory-champagne',
    stageId: 'white-rose-wall',
    ceilingId: 'draped-silk',
    floorId: 'glossy-acrylic',
    seatingId: 'royal-mirror-banquets',
    entranceId: 'mirror-welcome',
    chairStyle: 'ghost-acrylic',
    tableLinen: 'ivory-matte',
    floralDensity: 60,
    dayToNight: 44,
    candlelight: true,
    petalDrop: false,
    summary: 'Gallery-white pedestals, sculpted busts, and crisp diffused studio light.',
  },
  {
    id: 'tropical-palm-courtyard',
    name: 'Tropical Palm & Lotus',
    paletteId: 'emerald-ivory',
    stageId: 'gota-lotus-bench',
    ceilingId: 'festoon-bulbs',
    floorId: 'natural-lawn',
    seatingId: 'majlis-lounge',
    entranceId: 'floral-tunnel',
    chairStyle: 'crossback-timber',
    tableLinen: 'sage-linen',
    floralDensity: 76,
    dayToNight: 52,
    candlelight: true,
    petalDrop: false,
    summary: 'Verdant palm fronds, lotus accents, and warm courtyard lounge clusters.',
  },
  {
    id: 'autumn-amber-harvest',
    name: 'Autumn Amber Banquet',
    paletteId: 'buttercream-honey',
    stageId: 'garlanded-mandap',
    ceilingId: 'hanging-lanterns',
    floorId: 'persian-rug',
    seatingId: 'velvet-banquets',
    entranceId: 'floral-arch',
    chairStyle: 'chiavari-gold',
    tableLinen: 'champagne-satin',
    floralDensity: 78,
    dayToNight: 60,
    candlelight: true,
    petalDrop: false,
    summary: 'Honeyed gold blooms, beeswax glow, and crisp October evening twilight.',
  },
  {
    id: 'winter-ice-crystal',
    name: 'Winter Crystal Frost',
    paletteId: 'dusty-rose-pewter',
    stageId: 'mirrored-tunnel',
    ceilingId: 'crystal-chandeliers',
    floorId: 'glossy-acrylic',
    seatingId: 'royal-mirror-banquets',
    entranceId: 'pearl-drape',
    chairStyle: 'ghost-acrylic',
    tableLinen: 'ivory-matte',
    floralDensity: 68,
    dayToNight: 84,
    candlelight: true,
    petalDrop: false,
    summary: 'Silver pewter, crisp crystal shimmer, and cool winter twilight ambiance.',
  },
] as const;

export const EVENT_TYPES: readonly EventTypeOption[] = [
  // Weddings (11)
  { id: 'walima', name: 'Walima Reception', category: 'wedding', defaultVibeId: 'candlelit-classic', defaultGuests: 300, defaultDayToNight: 78, summary: 'Evening formal reception with tailored candlelight and classical staging.' },
  { id: 'baraat', name: 'Baraat Ceremony', category: 'wedding', defaultVibeId: 'royal-darbar', defaultGuests: 400, defaultDayToNight: 82, summary: 'Grand processional welcome, regal stage framing, and abundant florals.' },
  { id: 'mehndi', name: 'Mehndi Celebration', category: 'wedding', defaultVibeId: 'mughal-heirloom', defaultGuests: 250, defaultDayToNight: 68, summary: 'Vibrant marigold curtains, low haveli daybeds, and gota details.' },
  { id: 'mayoun', name: 'Mayoun Courtyard', category: 'wedding', defaultVibeId: 'rajasthani-marigold', defaultGuests: 120, defaultDayToNight: 25, summary: 'Sunlit genda curtains, jasmine motia, and intimate floor bolsters.' },
  { id: 'dholki', name: 'Dholki Evening', category: 'wedding', defaultVibeId: 'sufi-qawwali-night', defaultGuests: 100, defaultDayToNight: 86, summary: 'Warm courtyard cushions, brass lanterns, and close family circle.' },
  { id: 'nikkah', name: 'Nikkah Ceremony', category: 'wedding', defaultVibeId: 'serene-romantic', defaultGuests: 180, defaultDayToNight: 30, summary: 'Serene daylight florals, sheer ivory drapery, and refined aisle proportion.' },
  { id: 'shendi', name: 'Shendi Fusion', category: 'wedding', defaultVibeId: 'cherry-blossom-spring', defaultGuests: 350, defaultDayToNight: 70, summary: 'Joyful fusion of heritage botanicals with modern reception staging.' },
  { id: 'engagement', name: 'Engagement Soirée', category: 'wedding', defaultVibeId: 'pearl-monochrome', defaultGuests: 150, defaultDayToNight: 62, summary: 'Monochrome ivory roses, mirrored runway accents, and twilight toast.' },
  { id: 'baat-pakki', name: 'Baat Pakki Dinner', category: 'wedding', defaultVibeId: 'vintage-english-library', defaultGuests: 70, defaultDayToNight: 72, summary: 'Intimate family banquet table, silk runners, and warm taper glow.' },
  { id: 'milad-qawwali', name: 'Milad / Qawwali Night', category: 'wedding', defaultVibeId: 'sufi-qawwali-night', defaultGuests: 200, defaultDayToNight: 88, summary: 'Carpeted floor seating, lantern canopy, and acoustic courtyard intimacy.' },
  { id: 'bridal-shower', name: 'Bridal Tea Party', category: 'wedding', defaultVibeId: 'pastel-tea-garden', defaultGuests: 60, defaultDayToNight: 18, summary: 'Sunlit garden rounds, pastel florals, and delicate ribbon accents.' },
  // Milestones (6)
  { id: 'milestone-birthday', name: 'Milestone Birthday', category: 'milestone', defaultVibeId: 'art-deco-gatsby', defaultGuests: 120, defaultDayToNight: 85, summary: 'Bold candlelit tables, sculptural focal wall, and dancefloor energy.' },
  { id: 'first-birthday', name: 'First Birthday Garden', category: 'milestone', defaultVibeId: 'pastel-tea-garden', defaultGuests: 90, defaultDayToNight: 20, summary: 'Soft pastel balloons & blooms framed for family daytime portraits.' },
  { id: 'anniversary', name: 'Silver / Golden Anniversary', category: 'milestone', defaultVibeId: 'candlelit-classic', defaultGuests: 110, defaultDayToNight: 76, summary: 'Timeless tapered candles, heritage florals, and intimate dinner layout.' },
  { id: 'baby-shower', name: 'Baby Shower', category: 'milestone', defaultVibeId: 'lavender-provence', defaultGuests: 70, defaultDayToNight: 22, summary: 'Gentle botanical arches, soft linens, and daytime terrace ambiance.' },
  { id: 'aqiqah', name: 'Aqiqah Luncheon', category: 'milestone', defaultVibeId: 'terracotta-mediterranean', defaultGuests: 140, defaultDayToNight: 20, summary: 'Welcoming daytime family lawn tables with understated florals.' },
  { id: 'graduation', name: 'Graduation Dinner', category: 'milestone', defaultVibeId: 'copper-industrial-loft', defaultGuests: 80, defaultDayToNight: 68, summary: 'Warm festooned dining with celebration cake display and marquee light.' },
  // Corporate & Social (7)
  { id: 'corporate-gala', name: 'Corporate Awards Gala', category: 'corporate', defaultVibeId: 'mirror-acrylic-modern', defaultGuests: 450, defaultDayToNight: 90, summary: 'Sleek mirrored stage portals, monochrome table runs, and architectural light.' },
  { id: 'product-launch', name: 'Luxury Product Launch', category: 'corporate', defaultVibeId: 'minimalist-architectural', defaultGuests: 160, defaultDayToNight: 75, summary: 'Clean gallery plinths, spotlight washes, and crisp brand-color florals.' },
  { id: 'conference-stage', name: 'Executive Summit', category: 'corporate', defaultVibeId: 'white-sculpture-gallery', defaultGuests: 300, defaultDayToNight: 25, summary: 'Sightline-optimized stage deck, balanced daylighting, and clean seating.' },
  { id: 'brand-pop-up', name: 'Brand Pop-Up Lounge', category: 'corporate', defaultVibeId: 'amalfi-citrus', defaultGuests: 120, defaultDayToNight: 40, summary: 'Editorial photo portals, lounge vignettes, and custom signature palette.' },
  { id: 'fashion-runway', name: 'Couture Runway Show', category: 'corporate', defaultVibeId: 'celestial-starlight', defaultGuests: 320, defaultDayToNight: 92, summary: '19m mirrored runway aisle with crisp architectural front-row seating.' },
  { id: 'charity-dinner', name: 'Patron Charity Dinner', category: 'corporate', defaultVibeId: 'french-chateau', defaultGuests: 260, defaultDayToNight: 80, summary: 'Elegant candlelit rounds, elevated floral centrepieces, and warm stage.' },
  { id: 'private-soiree', name: 'Private Lawn Soirée', category: 'corporate', defaultVibeId: 'emerald-forest', defaultGuests: 90, defaultDayToNight: 65, summary: 'Botanical canopy, festoon poles, and relaxed evening lounge hosting.' },
] as const;

export function styleIntensityMultiplier(variation: StyleVariation = 'signature'): number {
  if (variation === 'minimal') return 0.82;
  if (variation === 'maximal') return 1.26;
  return 1.0;
}

export function metalFinishHex(metal: MetalFinish): string {
  switch (metal) {
    case 'gold':
      return '#cfa64e';
    case 'brass':
      return '#c2a467';
    case 'rose-gold':
      return '#cf9b86';
    case 'silver':
      return '#c4c8d0';
    case 'chrome':
      return '#d5dae2';
    case 'champagne':
    default:
      return '#c9a45c';
  }
}

export function resolveActivePalette(design: EventDesignState): StudioPalette {
  if (design.useCustomPalette && design.customPalette?.swatches?.length === 5) {
    const sw = design.customPalette.swatches;
    const metal = design.customPalette.metal ?? 'champagne';
    const base = STUDIO_PALETTES.find((p) => p.id === design.paletteId) ?? STUDIO_PALETTES[0];
    return {
      id: 'custom-palette',
      name: design.customPalette.name || 'Custom Palette',
      swatches: sw,
      flowerColors: [sw[0], sw[1], sw[2], sw[3]],
      deepTone: sw[4],
      linen: sw[0],
      metal,
      metalHex: metalFinishHex(metal),
      recipe: base.recipe,
    };
  }
  return STUDIO_PALETTES.find((p) => p.id === design.paletteId) ?? STUDIO_PALETTES[0];
}

export const STUDIO_QUESTIONS = [
  {
    id: 'feeling',
    prompt: 'What should the room feel like?',
    options: [
      { id: 'candlelit', label: 'Candlelit & Intimate', vibeId: 'candlelit-classic' },
      { id: 'serene', label: 'Airy & Silk-Draped', vibeId: 'serene-romantic' },
      { id: 'garden', label: 'Garden in Full Bloom', vibeId: 'garden-in-bloom' },
      { id: 'radiant', label: 'Grand & Glittering', vibeId: 'radiant-evening' },
      { id: 'heirloom', label: 'Mughal Heritage', vibeId: 'mughal-heirloom' },
    ],
  },
  {
    id: 'colors',
    prompt: 'Which palette carries the celebration?',
    options: [
      { id: 'ivory-champagne', label: 'Ivory & Champagne', paletteId: 'ivory-champagne' },
      { id: 'blush-sage', label: 'Blush & Sage', paletteId: 'blush-sage' },
      { id: 'burgundy-gold', label: 'Burgundy & Gold', paletteId: 'burgundy-gold' },
      { id: 'marigold-fuchsia', label: 'Marigold & Fuchsia', paletteId: 'marigold-fuchsia' },
      { id: 'emerald-ivory', label: 'Emerald & Ivory', paletteId: 'emerald-ivory' },
    ],
  },
  {
    id: 'focal',
    prompt: 'What stands at the head of the room?',
    options: [
      { id: 'jharoka', label: 'Mughal Jharoka Arch', stageId: 'mughal-jharoka' },
      { id: 'rose-wall', label: 'Monolithic Rose Wall', stageId: 'white-rose-wall' },
      { id: 'mirror-tunnel', label: 'Mirrored Arch Tunnel', stageId: 'mirrored-tunnel' },
      { id: 'jhoola', label: 'Marigold Jhoola', stageId: 'marigold-jhoola' },
      { id: 'moon-gate', label: 'Floral Moon Gate', stageId: 'floral-moon-gate' },
    ],
  },
  {
    id: 'overhead',
    prompt: 'And overhead when guests look up?',
    options: [
      { id: 'fairy', label: 'Fairy-Light Canopy', ceilingId: 'fairy-canopy' },
      { id: 'wisteria', label: 'Suspended Wisteria', ceilingId: 'suspended-wisteria' },
      { id: 'chandeliers', label: 'Crystal Chandeliers', ceilingId: 'crystal-chandeliers' },
      { id: 'silk', label: 'Draped Silk Canopy', ceilingId: 'draped-silk' },
      { id: 'open-sky', label: 'Open Night Sky', ceilingId: 'open-sky' },
    ],
  },
] as const;

export const COUPLE_SEATING_OPTIONS: ReadonlyArray<{ id: CoupleSeatingId; label: string }> = [
  { id: 'settee', label: 'Tailored Settee' },
  { id: 'thrones', label: 'Carved Thrones' },
  { id: 'none', label: 'Standing / Open' },
] as const;

export const AISLE_MARKER_OPTIONS: ReadonlyArray<{ id: AisleMarkerId; label: string }> = [
  { id: 'floral', label: 'Floral Urns' },
  { id: 'lantern', label: 'Brass Lanterns' },
  { id: 'candelabra', label: 'Tall Candelabras' },
  { id: 'none', label: 'None' },
] as const;

export const CENTREPIECE_OPTIONS: ReadonlyArray<{ id: CentrepieceId; label: string }> = [
  { id: 'tall', label: 'Tall Elevated' },
  { id: 'low', label: 'Low Compote' },
  { id: 'busts', label: 'Sculpted Busts' },
  { id: 'candelabra', label: 'Candelabra & Roses' },
  { id: 'none', label: 'Minimal Taper Only' },
] as const;

export const CHAIR_STYLE_OPTIONS: ReadonlyArray<{ id: ChairStyleId; label: string; costPerChairPKR: number }> = [
  { id: 'chiavari-gold', label: 'Gold Chiavari', costPerChairPKR: 1350 },
  { id: 'ghost-acrylic', label: 'Acrylic Ghost', costPerChairPKR: 1650 },
  { id: 'velvet-dining', label: 'Upholstered Velvet', costPerChairPKR: 1550 },
  { id: 'crossback-timber', label: 'Crossback Timber', costPerChairPKR: 1250 },
] as const;

export const TABLE_LINEN_OPTIONS: ReadonlyArray<{ id: TableLinenId; label: string; hexTint: string }> = [
  { id: 'ivory-matte', label: 'Ivory Cotton Linen', hexTint: '#f3efe4' },
  { id: 'champagne-satin', label: 'Champagne Duchess Satin', hexTint: '#e7dac0' },
  { id: 'sage-linen', label: 'Pale Sage Linen', hexTint: '#dce2d5' },
  { id: 'textured-raw-silk', label: 'Textured Raw Silk', hexTint: '#ede4d2' },
] as const;

// PROP_CATALOGUE is maintained in ./props-catalogue and re-exported at top of file.

export const CAMERA_PRESETS: ReadonlyArray<{
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}> = [
  { id: 'overview', label: 'Overview', position: [14.5, 8.2, 16.5], target: [0, 2.2, -1] },
  { id: 'entrance', label: 'Entrance', position: [0, 2.1, 17.5], target: [0, 2.3, 4] },
  { id: 'aisle', label: 'Aisle', position: [0, 1.85, 9.8], target: [0, 2.4, -8.5] },
  { id: 'stage', label: 'Stage', position: [2.8, 2.3, -1.8], target: [0, 2.5, -10.8] },
  { id: 'guest-table', label: 'Guest table', position: [6.4, 2.0, 2.4], target: [4.2, 1.0, -0.5] },
  { id: 'birds-eye', label: "Bird's eye", position: [0.01, 24.5, 5.5], target: [0, 0, -1] },
] as const;

export const SERVICE_TIERS: readonly ServiceTier[] = [
  {
    id: 'signature',
    name: 'Signature',
    markup: 0,
    markupLabel: '+0%',
    description: 'Concept architecture, fabrication, floral styling & on-site installation.',
  },
  {
    id: 'couture',
    name: 'Couture',
    markup: 0.18,
    markupLabel: '+18%',
    description: 'Adds full planning, vendor curation, contracts & day-of direction.',
  },
  {
    id: 'royale',
    name: 'Royale',
    markup: 0.35,
    markupLabel: '+35%',
    description: 'Adds multi-event creative direction, hospitality desk & guest logistics.',
  },
] as const;

export function createDefaultDesign(
  eventName = 'Walima Reception',
  vibeId = 'candlelit-classic'
): EventDesignState {
  const vibe = STUDIO_VIBES.find((v) => v.id === vibeId) ?? STUDIO_VIBES[0];
  const pal = STUDIO_PALETTES.find((p) => p.id === vibe.paletteId) ?? STUDIO_PALETTES[0];
  return {
    version: DESIGN_SCHEMA_VERSION,
    id: `evt-${Math.random().toString(36).slice(2, 8)}`,
    eventName,
    eventTypeId: 'walima',
    venueId: 'lahore-fort',
    farmhouseMarquee: false,
    weather: 'clear',
    season: 'spring',
    customHall: {
      widthM: 28,
      lengthM: 28,
      heightM: 8.5,
      wallColor: '#e8e0cf',
      floorMaterial: 'marble',
      ceilingType: 'coffered',
      hasWindows: true,
      hasPillars: true,
      doorsCount: 2,
    },
    vibeId: vibe.id,
    styleVariation: 'signature',
    paletteId: vibe.paletteId,
    useCustomPalette: false,
    customPalette: {
      name: 'Bespoke Studio Palette',
      swatches: pal.swatches,
      metal: pal.metal,
    },
    stageId: vibe.stageId,
    ceilingId: vibe.ceilingId,
    floorId: vibe.floorId,
    seatingId: vibe.seatingId,
    entranceId: vibe.entranceId,
    coupleSeating: 'settee',
    backdropFabric: true,
    aisleMarkers: 'lantern',
    centrepieces: 'low',
    chairStyle: vibe.chairStyle,
    tableLinen: vibe.tableLinen,
    candlelight: vibe.candlelight,
    petalDrop: vibe.petalDrop,
    coldSparklers: false,
    lowFog: false,
    confetti: false,
    colorMood: 'warm',
    lightingTempK: 2700,
    layerEnabled: {
      stage: true,
      ceiling: true,
      floor: true,
      seating: true,
      entrance: true,
    },
    floralDensity: vibe.floralDensity,
    dayToNight: vibe.dayToNight,
    guests: 250,
    placedProps: [],
    customPhoto: {
      dataUrl: null,
      fileName: '',
      horizonOffset: 0,
      photoScale: 1,
    },
    monogram: {
      enabled: false,
      initials: 'Z & A',
      names: 'Zara & Ahmed',
      dateText: 'December 2026',
      frameId: 'wreath',
      fontId: 'serif',
      placement: 'all',
    },
    seatingAssignments: {},
  };
}
