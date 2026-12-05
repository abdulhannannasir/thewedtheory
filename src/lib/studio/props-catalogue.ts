export type PropCategory =
  | 'Stages & Arches'
  | 'Couple Seating'
  | 'Guest Seating & Tables'
  | 'Tableware & Florals'
  | 'Ceilings'
  | 'Lighting & Neon/Gobo'
  | 'Entrances'
  | 'Mehndi & Dholki'
  | 'Food & Drink Counters'
  | 'Photo & 360 Booths'
  | 'AV, DJ & Dance Floor'
  | 'Greenery & Water Features'
  | 'Corporate'
  | 'Special FX';

export type PropArchetypeKind =
  | 'urn'
  | 'candle-cluster'
  | 'lantern'
  | 'swing'
  | 'photo-arch'
  | 'console-table'
  | 'welcome-easel'
  | 'arch-gate'
  | 'sofa-throne'
  | 'dining-set'
  | 'candelabra-centre'
  | 'chandelier-stand'
  | 'neon-gobo'
  | 'mehndi-canopy'
  | 'cart-bar'
  | 'booth-360'
  | 'dj-stage'
  | 'fountain-tree'
  | 'podium-logo'
  | 'fx-unit';

export type PropScale = 'S' | 'M' | 'L';
export type PropBlueprintId = string;

export interface PropBlueprint {
  id: PropBlueprintId;
  name: string;
  category: PropCategory;
  kind: PropArchetypeKind;
  note: string;
  costPKR: number;
  radius: number;
  stemCount: number;
  candleCount: number;
  variantSeed: number;
}

export const PROP_CATEGORIES: readonly PropCategory[] = [
  'Stages & Arches',
  'Couple Seating',
  'Guest Seating & Tables',
  'Tableware & Florals',
  'Ceilings',
  'Lighting & Neon/Gobo',
  'Entrances',
  'Mehndi & Dholki',
  'Food & Drink Counters',
  'Photo & 360 Booths',
  'AV, DJ & Dance Floor',
  'Greenery & Water Features',
  'Corporate',
  'Special FX',
] as const;

export function getPropScaleFactor(scale: PropScale = 'M'): number {
  if (scale === 'S') return 0.78;
  if (scale === 'L') return 1.32;
  return 1.0;
}

export function getPropCostMultiplier(scale: PropScale = 'M'): number {
  if (scale === 'S') return 0.85;
  if (scale === 'L') return 1.3;
  return 1.0;
}

interface RawPropDef {
  id: string;
  name: string;
  kind: PropArchetypeKind;
  note: string;
  costPKR: number;
  radius: number;
  stemCount: number;
  candleCount: number;
}

function catItems(category: PropCategory, items: RawPropDef[]): PropBlueprint[] {
  return items.map((item, idx) => ({
    ...item,
    category,
    variantSeed: (idx + 1) * 37 + category.length * 13,
  }));
}

export const PROP_CATALOGUE: readonly PropBlueprint[] = [
  // 1. Stages & Arches (11 items)
  ...catItems('Stages & Arches', [
    { id: 'arch-fluted-crescent', name: 'Fluted Crescent Wing Arch', kind: 'arch-gate', note: '2.8m curved fluted plaster wing with floral corner crest', costPKR: 85000, radius: 1.15, stemCount: 180, candleCount: 0 },
    { id: 'arch-mughal-mehrab', name: 'Carved Mughal Mehrab Frame', kind: 'arch-gate', note: 'Freestanding cusped limewash arch with brass finial', costPKR: 92000, radius: 1.1, stemCount: 140, candleCount: 2 },
    { id: 'arch-brass-broken', name: 'Broken Floral Brass Arch', kind: 'arch-gate', note: 'Asymmetric dual brass pillars with cascading garden roses', costPKR: 78000, radius: 1.05, stemCount: 210, candleCount: 0 },
    { id: 'arch-acrylic-clear', name: 'Transparent Acrylic Plinth Arch', kind: 'arch-gate', note: 'Clear bevelled acrylic portal with suspended orchid spray', costPKR: 88000, radius: 1.05, stemCount: 150, candleCount: 0 },
    { id: 'arch-velvet-drape', name: 'Tie-Back Velvet Archway', kind: 'arch-gate', note: 'Gilded frame dressed with heavy velvet tie-back drapery', costPKR: 72000, radius: 1.1, stemCount: 90, candleCount: 0 },
    { id: 'arch-octagon-ring', name: 'Octagonal Brass Backdrop', kind: 'arch-gate', note: '2.6m geometric brass octagon accented with seasonal blooms', costPKR: 82000, radius: 1.2, stemCount: 160, candleCount: 0 },
    { id: 'stage-acrylic-riser', name: 'Illuminated Stage Step Riser', kind: 'dj-stage', note: 'Modular frosted acrylic riser with warm perimeter LED', costPKR: 48000, radius: 1.2, stemCount: 0, candleCount: 0 },
    { id: 'stage-floral-plinth-pair', name: 'Twin Sculpted Plinth Columns', kind: 'urn', note: 'Staggered marble-finish columns topped with lush florals', costPKR: 54000, radius: 0.7, stemCount: 190, candleCount: 0 },
    { id: 'stage-jaali-screen', name: 'Laser-Cut Brass Jaali Screen', kind: 'arch-gate', note: '2.4m geometric filigree divider screen for stage flanks', costPKR: 64000, radius: 0.95, stemCount: 40, candleCount: 4 },
    { id: 'stage-mirror-totem', name: 'Faceted Mirror Totem Trio', kind: 'urn', note: 'Three stepped mirror-clad display pedestals for stage wings', costPKR: 58000, radius: 0.8, stemCount: 120, candleCount: 6 },
    { id: 'stage-pleated-fan', name: 'Pleated Ivory Fan Backdrop', kind: 'arch-gate', note: 'Architectural pleated shell panel for intimate ceremonies', costPKR: 68000, radius: 1.1, stemCount: 110, candleCount: 0 },
  ]),

  // 2. Couple Seating (10 items)
  ...catItems('Couple Seating', [
    { id: 'seat-emerald-chester', name: 'Emerald Velvet Chesterfield', kind: 'sofa-throne', note: 'Deep-tufted luxury loveseat with antique brass legs', costPKR: 62000, radius: 1.1, stemCount: 0, candleCount: 0 },
    { id: 'seat-ivory-boucle', name: 'Curved Ivory Bouclé Settee', kind: 'sofa-throne', note: 'Sculptural rounded modern couple sofa in textured bouclé', costPKR: 68000, radius: 1.15, stemCount: 0, candleCount: 0 },
    { id: 'seat-mughal-diwan', name: 'Carved Sheesham Diwan', kind: 'sofa-throne', note: 'Hand-carved timber daybed with silk bolsters & brocade', costPKR: 75000, radius: 1.25, stemCount: 40, candleCount: 0 },
    { id: 'seat-royal-thrones', name: 'Pair of High-Back Brass Thrones', kind: 'sofa-throne', note: 'Twin winged ceremonial thrones with velvet cushions', costPKR: 84000, radius: 1.1, stemCount: 0, candleCount: 0 },
    { id: 'seat-rattan-peacock', name: 'Peacock Woven Rattan Chairs', kind: 'sofa-throne', note: 'Bohemian flared wicker chairs for garden showers & mayoun', costPKR: 46000, radius: 0.95, stemCount: 30, candleCount: 0 },
    { id: 'seat-mirrored-banquette', name: 'Mirrored Plinth Banquette', kind: 'sofa-throne', note: 'Low-profile velvet bench set on a reflective mirror skirt', costPKR: 58000, radius: 1.1, stemCount: 0, candleCount: 0 },
    { id: 'seat-canopy-swing-sofa', name: 'Gilded Double Swing Sofa', kind: 'swing', note: 'Cushioned floral jhoola wide enough for couple portraits', costPKR: 115000, radius: 1.25, stemCount: 240, candleCount: 0 },
    { id: 'seat-champagne-chaise', name: 'Champagne Silk Recamier Chaise', kind: 'sofa-throne', note: 'Asymmetric scrolled salon chaise for understated stages', costPKR: 56000, radius: 1.1, stemCount: 0, candleCount: 0 },
    { id: 'seat-floor-masnad', name: 'Royal Nikkah Floor Masnad', kind: 'mehndi-canopy', note: 'Low embroidered cushion platform with silver gao-takiyas', costPKR: 49000, radius: 1.2, stemCount: 60, candleCount: 4 },
    { id: 'seat-acrylic-lounger', name: 'Clear Acrylic Frame Settee', kind: 'sofa-throne', note: 'Contemporary ghost-framed sofa with linen seat pad', costPKR: 74000, radius: 1.1, stemCount: 0, candleCount: 0 },
  ]),

  // 3. Guest Seating & Tables (11 items)
  ...catItems('Guest Seating & Tables', [
    { id: 'tbl-serpentine-curve', name: 'Serpentine S-Curve Banquet', kind: 'dining-set', note: 'Sweeping curved dining run for 10 VIP family guests', costPKR: 54000, radius: 1.45, stemCount: 140, candleCount: 8 },
    { id: 'tbl-glass-estate', name: 'Clear Glass-Top Estate Table', kind: 'dining-set', note: 'Brass trestle estate table with visible under-table florals', costPKR: 62000, radius: 1.4, stemCount: 160, candleCount: 6 },
    { id: 'tbl-cocktail-highboy', name: 'Brass Cocktail Highboy Trio', kind: 'dining-set', note: '3 tall bistro cocktail tables draped in raw silk ties', costPKR: 32000, radius: 0.9, stemCount: 45, candleCount: 3 },
    { id: 'tbl-velvet-round-vip', name: 'VIP Velvet Draped Round', kind: 'dining-set', note: '10-seat luxury table with crushed velvet floor-length skirt', costPKR: 42000, radius: 1.3, stemCount: 80, candleCount: 6 },
    { id: 'tbl-outdoor-timber', name: 'Long Walnut Harvest Table', kind: 'dining-set', note: 'Unclothed polished walnut table with crossback timber chairs', costPKR: 48000, radius: 1.4, stemCount: 90, candleCount: 8 },
    { id: 'seat-vip-lounge-pod', name: 'VIP Velvet Lounge Pod (6-Seat)', kind: 'sofa-throne', note: 'Sofa, two armchairs, rug & brass marble coffee table', costPKR: 88000, radius: 1.5, stemCount: 30, candleCount: 4 },
    { id: 'seat-ottoman-pouf-cluster', name: 'Tufted Silk Pouf Quartet', kind: 'sofa-throne', note: '4 low cylindrical velvet & gota ottomans for lounge zones', costPKR: 28000, radius: 0.9, stemCount: 0, candleCount: 0 },
    { id: 'seat-bistro-cane-pair', name: 'French Cane Bistro Pair', kind: 'dining-set', note: 'Marble bistro round with woven cane café chairs', costPKR: 26000, radius: 0.85, stemCount: 20, candleCount: 2 },
    { id: 'seat-theatre-vip-row', name: 'Plush Velvet Front-Row Bench', kind: 'sofa-throne', note: '3-metre reserved family ceremony row with brass trim', costPKR: 38000, radius: 1.3, stemCount: 0, candleCount: 0 },
    { id: 'seat-bar-stool-set', name: 'Brass & Velvet Bar Stools (4)', kind: 'dining-set', note: 'Set of 4 high brass stools for juice or mocktail bars', costPKR: 34000, radius: 0.95, stemCount: 0, candleCount: 0 },
    { id: 'tbl-kids-picnic', name: 'Low Garden Picnic Table', kind: 'dining-set', note: 'Cushion-ringed low timber table for kids or casual dholki', costPKR: 29000, radius: 1.15, stemCount: 40, candleCount: 0 },
  ]),

  // 4. Tableware & Florals (12 items)
  ...catItems('Tableware & Florals', [
    { id: 'flower-urn', name: 'Flower Urn', kind: 'urn', note: 'Fluted pedestal bowl overflowing with roses & foliage', costPKR: 28000, radius: 0.55, stemCount: 90, candleCount: 0 },
    { id: 'floral-bridge-arch', name: 'Over-Table Floral Bridge', kind: 'arch-gate', note: '2.4m brass frame carrying suspended table blooms & tapers', costPKR: 46000, radius: 1.1, stemCount: 220, candleCount: 6 },
    { id: 'floral-meadow-box', name: 'Ground Floral Meadow Trough', kind: 'urn', note: '1.8m low garden box for stage edging and aisle borders', costPKR: 32000, radius: 0.9, stemCount: 160, candleCount: 0 },
    { id: 'floral-gold-compote', name: 'Antique Brass Compote Bowl', kind: 'urn', note: 'Pedestal footed brass vessel filled with garden peonies', costPKR: 19000, radius: 0.45, stemCount: 65, candleCount: 0 },
    { id: 'floral-acrylic-riser', name: 'Clear Cube Tall Risers (Pair)', kind: 'urn', note: 'Two 90cm acrylic floral stands with cascading orchids', costPKR: 38000, radius: 0.75, stemCount: 140, candleCount: 0 },
    { id: 'floral-candelabra-5arm', name: '5-Arm Floral Candelabra', kind: 'candelabra-centre', note: 'Tall gilded candelabra crowned with rose collar & tapers', costPKR: 24000, radius: 0.45, stemCount: 60, candleCount: 5 },
    { id: 'floral-bud-vase-trio', name: 'Cut-Crystal Bud Vase Trio', kind: 'candelabra-centre', note: 'Cluster of ribbed glass bud vases & brass votive cups', costPKR: 12000, radius: 0.4, stemCount: 30, candleCount: 3 },
    { id: 'floral-greek-amphora', name: 'Terracotta Amphora Urn', kind: 'urn', note: 'Aged limestone amphora brimming with olive & ruscus branches', costPKR: 26000, radius: 0.55, stemCount: 85, candleCount: 0 },
    { id: 'floral-lotus-bowl', name: 'Brass Urli Floating Lotus Bowl', kind: 'urn', note: 'Hammered brass water bowl filled with floating blooms & diyas', costPKR: 21000, radius: 0.65, stemCount: 50, candleCount: 6 },
    { id: 'floral-garland-runner', name: 'Lush 3m Table Garland', kind: 'urn', note: 'Dense ruscus, rose & eucalyptus runner draping off table ends', costPKR: 34000, radius: 0.95, stemCount: 150, candleCount: 4 },
    { id: 'table-charger-gold', name: 'Gilded Rim Charger Setting (10)', kind: 'candelabra-centre', note: 'Ten hammered brass chargers, crystal goblets & silk napkins', costPKR: 22000, radius: 0.5, stemCount: 0, candleCount: 2 },
    { id: 'floral-cherry-tree-cp', name: '2.2m Faux Cherry Blossom Tree', kind: 'fountain-tree', note: 'Sculpted sculptural tree centrepiece with warm hanging votives', costPKR: 48000, radius: 0.85, stemCount: 260, candleCount: 4 },
  ]),

  // 5. Ceilings (10 items)
  ...catItems('Ceilings', [
    { id: 'ceil-crystal-drop-pod', name: 'Suspended Crystal Chandelier Rig', kind: 'chandelier-stand', note: 'Freestanding 4.5m truss arch suspending tiered crystal chandelier', costPKR: 95000, radius: 1.0, stemCount: 40, candleCount: 0 },
    { id: 'ceil-floral-halo-ring', name: '3m Hanging Floral Halo Pod', kind: 'chandelier-stand', note: 'Elevated ring truss wrapped in hanging wisteria & roses', costPKR: 110000, radius: 1.35, stemCount: 280, candleCount: 0 },
    { id: 'ceil-woven-cane-pendant', name: 'Woven Rattan Pendant Cluster', kind: 'chandelier-stand', note: '5 staggered boho woven basket shades on warm filament drop', costPKR: 48000, radius: 1.0, stemCount: 0, candleCount: 0 },
    { id: 'ceil-moroccan-globe-rig', name: 'Perforated Brass Orb Cluster', kind: 'chandelier-stand', note: '7 pierced Moroccan brass globes throwing lacy shadow patterns', costPKR: 64000, radius: 1.05, stemCount: 0, candleCount: 0 },
    { id: 'ceil-disco-mirror-cluster', name: 'Mirror Sphere Constellation', kind: 'chandelier-stand', note: 'Cluster of 5 faceted mirror spheres for reception dancefloor', costPKR: 52000, radius: 1.0, stemCount: 0, candleCount: 0 },
    { id: 'ceil-silk-paranda-drop', name: 'Suspended Gota & Choorian Drop', kind: 'chandelier-stand', note: 'Overhead colorful mehndi bangle & tassel umbrella rig', costPKR: 58000, radius: 1.15, stemCount: 90, candleCount: 0 },
    { id: 'ceil-edison-pole-span', name: 'Timber Festoon Light Pole', kind: 'chandelier-stand', note: 'Weighted 4.2m festoon anchor pole wrapped in ivy', costPKR: 26000, radius: 0.55, stemCount: 50, candleCount: 0 },
    { id: 'ceil-greenery-cloud', name: 'Suspended Baby’s Breath Cloud', kind: 'chandelier-stand', note: 'Billowing overhead gypsophila cloud installation above tables', costPKR: 92000, radius: 1.3, stemCount: 340, candleCount: 0 },
    { id: 'ceil-brass-caged-bulb', name: 'Industrial Brass Cage Pendants', kind: 'chandelier-stand', note: 'Linear truss bar holding warm amber filament bulbs', costPKR: 44000, radius: 0.95, stemCount: 0, candleCount: 0 },
    { id: 'ceil-origami-cranes', name: 'Floating Ivory Silk Lanterns', kind: 'chandelier-stand', note: 'Glowing rice-paper & silk sky lanterns on invisible line', costPKR: 39000, radius: 1.0, stemCount: 0, candleCount: 0 },
  ]),

  // 6. Lighting & Neon/Gobo (11 items)
  ...catItems('Lighting & Neon/Gobo', [
    { id: 'candle-cluster', name: 'Candle Cluster', kind: 'candle-cluster', note: 'Cluster of five staggered glass hurricane pillar candles', costPKR: 18000, radius: 0.45, stemCount: 0, candleCount: 5 },
    { id: 'lantern', name: 'Heritage Lantern', kind: 'lantern', note: 'Tall brass Moroccan lantern on carved plinth', costPKR: 14000, radius: 0.4, stemCount: 0, candleCount: 1 },
    { id: 'light-neon-script', name: 'Custom Script Neon Sign', kind: 'neon-gobo', note: 'Warm 2700K LED neon phrase mounted on clear acrylic stand', costPKR: 28000, radius: 0.85, stemCount: 20, candleCount: 0 },
    { id: 'light-gobo-projector', name: 'Floor Gobo Monogram Projector', kind: 'neon-gobo', note: 'Tripod beam projector casting couple crest onto aisle floor', costPKR: 32000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'light-brass-uplight-pair', name: 'Wireless Amber Wall Uplights (4)', kind: 'lantern', note: '4 rechargeable warm-wash par cans for architectural pillars', costPKR: 22000, radius: 0.45, stemCount: 0, candleCount: 0 },
    { id: 'light-mirror-lantern-tower', name: 'Mirror-Framed Candle Tower', kind: 'candle-cluster', note: '1.6m glass & brass floor tower housing 9 tiered tapers', costPKR: 36000, radius: 0.55, stemCount: 0, candleCount: 9 },
    { id: 'light-marquee-letters', name: '1.2m Bulb Marquee Initials', kind: 'neon-gobo', note: 'Oversized warm-bulb monogram letters for stage or lawn', costPKR: 42000, radius: 1.0, stemCount: 0, candleCount: 0 },
    { id: 'light-moving-head-totem', name: 'Draped Beam Totem Truss', kind: 'lantern', note: '2.5m white-lycra truss totem topped with moving spot light', costPKR: 38000, radius: 0.55, stemCount: 0, candleCount: 0 },
    { id: 'light-fairy-tree', name: '2.4m Warm Fairy-Light Willow', kind: 'fountain-tree', note: 'Sculpted metallic weeping tree laced with 800 warm micro-LEDs', costPKR: 49000, radius: 0.85, stemCount: 0, candleCount: 0 },
    { id: 'light-floating-candle-vases', name: 'Floating Cylinder Trio (Large)', kind: 'candle-cluster', note: 'Tall glass cylinders with submerged roses & floating candles', costPKR: 16000, radius: 0.45, stemCount: 20, candleCount: 3 },
    { id: 'light-diya-brass-tree', name: '5-Tier Heritage Brass Diya Tree', kind: 'candelabra-centre', note: 'Traditional standing brass lamp tree with 25 oil wicks', costPKR: 29000, radius: 0.55, stemCount: 20, candleCount: 12 },
  ]),

  // 7. Entrances (10 items)
  ...catItems('Entrances', [
    { id: 'welcome-board', name: 'Welcome Board', kind: 'welcome-easel', note: 'Calligraphed easel framed with trailing foliage', costPKR: 32000, radius: 0.6, stemCount: 70, candleCount: 2 },
    { id: 'ent-mirror-arch-sign', name: 'Gilded Arch Mirror Sign', kind: 'welcome-easel', note: '2m gold-leaf arched mirror with vinyl calligraphy & urn', costPKR: 42000, radius: 0.7, stemCount: 90, candleCount: 2 },
    { id: 'ent-acrylic-frosted-sign', name: 'Frosted Acrylic Welcome Panel', kind: 'welcome-easel', note: 'Freestanding arched acrylic monolith in floral meadow base', costPKR: 38000, radius: 0.65, stemCount: 110, candleCount: 0 },
    { id: 'ent-seating-chart-wall', name: 'Brass Escort Card Display Wall', kind: 'welcome-easel', note: '2.2m linen-backed frame displaying guest table cards & blooms', costPKR: 56000, radius: 0.95, stemCount: 120, candleCount: 0 },
    { id: 'ent-brass-turnstile-urns', name: 'Pair of Grand Heritage Urns', kind: 'urn', note: 'Flanking 1.6m carved stone urns for dramatic doorway framing', costPKR: 54000, radius: 0.75, stemCount: 220, candleCount: 0 },
    { id: 'ent-velvet-stanchion-line', name: 'Brass Stanchions & Velvet Ropes', kind: 'podium-logo', note: '4 polished brass queue posts with ivory or burgundy velvet cord', costPKR: 24000, radius: 0.9, stemCount: 0, candleCount: 0 },
    { id: 'ent-salami-petal-stand', name: 'Salami Basket & Attar Station', kind: 'console-table', note: 'Rose-water & jasmine gajra welcome console for arrival ritual', costPKR: 36000, radius: 0.9, stemCount: 140, candleCount: 2 },
    { id: 'ent-umbrella-parasol-rack', name: 'Lace & Cotton Parasol Stand', kind: 'urn', note: 'Brass stand holding 16 sunlit garden parasols for guests', costPKR: 28000, radius: 0.65, stemCount: 30, candleCount: 0 },
    { id: 'ent-gift-salami-box', name: 'Acrylic Keepsake Gift Pedestal', kind: 'console-table', note: 'Locked glass & brass card box on draped welcome pedestal', costPKR: 26000, radius: 0.65, stemCount: 40, candleCount: 2 },
    { id: 'ent-wooden-door-portal', name: 'Vintage Carved Haveli Doors', kind: 'arch-gate', note: 'Antique timber double doors propped ajar with marigold garlands', costPKR: 98000, radius: 1.25, stemCount: 160, candleCount: 4 },
  ]),

  // 8. Mehndi & Dholki (11 items)
  ...catItems('Mehndi & Dholki', [
    { id: 'swing', name: 'Floral Swing', kind: 'swing', note: 'Suspended photo swing laced with blossoms & greenery', costPKR: 95000, radius: 1.15, stemCount: 220, candleCount: 0 },
    { id: 'mehndi-truck-art-rickshaw', name: 'Truck-Art Decorated Rickshaw', kind: 'cart-bar', note: 'Hand-painted Pakistani rickshaw with pom-poms & marigold frame', costPKR: 88000, radius: 1.35, stemCount: 110, candleCount: 0 },
    { id: 'mehndi-charpai-lounge', name: 'Colorful Charpai & Takia Set', kind: 'mehndi-canopy', note: 'Woven jute charpai dressed in gota, mirrorwork & bolsters', costPKR: 34000, radius: 1.15, stemCount: 30, candleCount: 0 },
    { id: 'mehndi-bangle-cart', name: 'Choorian & Gajra Bazaar Cart', kind: 'cart-bar', note: 'Traditional wooden cart stacked with glass bangles & motia trays', costPKR: 46000, radius: 1.1, stemCount: 180, candleCount: 0 },
    { id: 'mehndi-gota-umbrella', name: '5-Umbrella Gota Photo Corner', kind: 'mehndi-canopy', note: 'Cluster of vibrant embroidered parasols & marigold drapes', costPKR: 48000, radius: 1.15, stemCount: 140, candleCount: 2 },
    { id: 'mehndi-dhol-stage', name: 'Carpeted Dholki Takt Platform', kind: 'mehndi-canopy', note: 'Low persian-carpeted riser with brass dhols & cushion ring', costPKR: 52000, radius: 1.35, stemCount: 40, candleCount: 6 },
    { id: 'mehndi-paranda-wall', name: 'Silk Paranda & Tassel Screen', kind: 'arch-gate', note: '2.4m frame of braided colorful silk parandas & brass bells', costPKR: 58000, radius: 1.05, stemCount: 80, candleCount: 0 },
    { id: 'mehndi-henna-corner', name: 'Henna Artist Gazebo Canopy', kind: 'mehndi-canopy', note: 'Draped corner pavilion with cushioned stools & brass lanterns', costPKR: 44000, radius: 1.25, stemCount: 60, candleCount: 4 },
    { id: 'mehndi-matka-pyramid', name: 'Hand-Painted Matka Tower', kind: 'urn', note: 'Stacked clay pots lit with warm fairy lights & genda blooms', costPKR: 24000, radius: 0.6, stemCount: 70, candleCount: 4 },
    { id: 'mehndi-kite-backdrop', name: 'Basant Patang & Genda Arch', kind: 'photo-arch', note: 'Playful kite-motif arch framed in saffron marigold curtains', costPKR: 52000, radius: 1.05, stemCount: 150, candleCount: 0 },
    { id: 'mehndi-paan-cart', name: 'Heritage Brass Paan & Kahwa Cart', kind: 'cart-bar', note: 'Canopied timber pushcart serving artisanal paan & green tea', costPKR: 55000, radius: 1.15, stemCount: 50, candleCount: 2 },
  ]),

  // 9. Food & Drink Counters (11 items)
  ...catItems('Food & Drink Counters', [
    { id: 'dessert-table', name: 'Dessert Table', kind: 'console-table', note: 'Draped console with tiered cake pedestals & tapers', costPKR: 65000, radius: 1.25, stemCount: 110, candleCount: 4 },
    { id: 'food-mocktail-bar', name: 'Fluted Brass Mocktail Bar', kind: 'cart-bar', note: '2.8m illuminated marble-top bar counter with back-bar shelves', costPKR: 95000, radius: 1.4, stemCount: 60, candleCount: 4 },
    { id: 'food-chai-dhaba', name: 'Artisanal Chai & Kashmeeri Bar', kind: 'cart-bar', note: 'Copper samovar station with rustic timber canopy & kulhads', costPKR: 62000, radius: 1.25, stemCount: 40, candleCount: 2 },
    { id: 'food-gelato-cart', name: 'Vintage Gelato & Sorbet Cart', kind: 'cart-bar', note: 'Striped awning pushcart with brass trim & flower garland', costPKR: 58000, radius: 1.15, stemCount: 50, candleCount: 0 },
    { id: 'food-grazing-island', name: 'Charcuterie & Grazing Table', kind: 'console-table', note: '3m timber slab island styled with marble risers & herbs', costPKR: 72000, radius: 1.4, stemCount: 90, candleCount: 6 },
    { id: 'food-champagne-tower', name: '5-Tier Coupe Sparkle Tower', kind: 'candelabra-centre', note: 'Illuminated acrylic plinth bearing stacked crystal coupes', costPKR: 48000, radius: 0.7, stemCount: 30, candleCount: 4 },
    { id: 'food-kulfi-station', name: 'Lahori Falooda & Kulfi Counter', kind: 'cart-bar', note: 'Heritage brass matka cooler station with floral awning', costPKR: 54000, radius: 1.15, stemCount: 45, candleCount: 2 },
    { id: 'food-espresso-bar', name: 'Specialty Espresso & Matcha Cart', kind: 'cart-bar', note: 'Clean contemporary linen bar cart with menu easel', costPKR: 52000, radius: 1.1, stemCount: 25, candleCount: 0 },
    { id: 'food-cake-swing-plinth', name: 'Suspended Floral Cake Stand', kind: 'swing', note: 'Botanical brass arch suspending a floating marble cake disc', costPKR: 68000, radius: 0.95, stemCount: 160, candleCount: 4 },
    { id: 'food-mithai-buffet', name: 'Royal Mithai & Box Favours Bar', kind: 'console-table', note: 'Mirrored console displaying brass gift boxes & petals', costPKR: 56000, radius: 1.2, stemCount: 70, candleCount: 4 },
    { id: 'food-salad-island', name: 'Round Canopy Buffet Station', kind: 'console-table', note: 'Circular buffet island under 3m draped central floral pole', costPKR: 85000, radius: 1.45, stemCount: 140, candleCount: 0 },
  ]),

  // 10. Photo & 360 Booths (10 items)
  ...catItems('Photo & 360 Booths', [
    { id: 'photo-booth', name: 'Photo-Booth Frame', kind: 'photo-arch', note: 'Arch portrait portal with floral corner spray', costPKR: 75000, radius: 1.0, stemCount: 160, candleCount: 0 },
    { id: 'photo-360-spin', name: '360° Video Spin Platform', kind: 'booth-360', note: 'Illuminated LED glass platform with orbiting motorized arm', costPKR: 85000, radius: 1.35, stemCount: 0, candleCount: 0 },
    { id: 'photo-magazine-box', name: 'Editorial Magazine Cover Box', kind: 'photo-arch', note: 'Walk-in illuminated white studio box with custom headline glass', costPKR: 98000, radius: 1.25, stemCount: 40, candleCount: 0 },
    { id: 'photo-mirror-selfie', name: 'Interactive Magic Mirror Booth', kind: 'welcome-easel', note: 'Full-length gilded touch-mirror kiosk in velvet stanchions', costPKR: 78000, radius: 0.85, stemCount: 50, candleCount: 0 },
    { id: 'photo-shimmer-wall', name: 'Champagne Sequin Shimmer Wall', kind: 'photo-arch', note: '2.4m wind-reactive gold sequin backdrop with neon halo', costPKR: 68000, radius: 1.1, stemCount: 90, candleCount: 0 },
    { id: 'photo-telephone-booth', name: 'Audio Guestbook Phone Booth', kind: 'photo-arch', note: 'Painted vintage booth housing rotary audio guestbook phone', costPKR: 64000, radius: 0.85, stemCount: 60, candleCount: 0 },
    { id: 'photo-flower-tunnel-pod', name: 'Selfie Crescent Rose Pod', kind: 'photo-arch', note: 'Walk-through floral crescent with velvet bench & ring light', costPKR: 82000, radius: 1.1, stemCount: 220, candleCount: 0 },
    { id: 'photo-polaroid-wall', name: 'Velvet Polaroid Keepsake Frame', kind: 'welcome-easel', note: 'Grid display wall with hanging brass clips & polaroid desk', costPKR: 46000, radius: 0.9, stemCount: 50, candleCount: 2 },
    { id: 'photo-neon-boxwood', name: 'Boxwood Hedge & Neon Frame', kind: 'photo-arch', note: 'Lush faux boxwood portrait wall with script neon & roses', costPKR: 62000, radius: 1.15, stemCount: 120, candleCount: 0 },
    { id: 'photo-mirror-cube', name: 'Infinite Mirror Portrait Cube', kind: 'booth-360', note: '3-sided infinity LED mirror corner for dramatic portraits', costPKR: 92000, radius: 1.25, stemCount: 0, candleCount: 0 },
  ]),

  // 11. AV, DJ & Dance Floor (11 items)
  ...catItems('AV, DJ & Dance Floor', [
    { id: 'av-mirror-dj-booth', name: 'Mirrored Faceted DJ Console', kind: 'dj-stage', note: 'Sleek mirror-clad DJ fascia with dual pioneer decks & uplights', costPKR: 75000, radius: 1.35, stemCount: 40, candleCount: 0 },
    { id: 'av-floral-dj-front', name: 'Floral Meadow DJ Booth', kind: 'dj-stage', note: 'Brass DJ deck overflowing with dense lower-border florals', costPKR: 88000, radius: 1.35, stemCount: 210, candleCount: 0 },
    { id: 'av-acrylic-dancefloor', name: 'White Glossy Dancefloor Pod', kind: 'dj-stage', note: '4m × 4m high-gloss dancefloor decal pad with gold border', costPKR: 96000, radius: 1.6, stemCount: 0, candleCount: 0 },
    { id: 'av-led-pixel-dance', name: 'Starlit LED Pixel Dancefloor', kind: 'dj-stage', note: '4m × 4m twinkle & warm animated acrylic dance surface', costPKR: 135000, radius: 1.6, stemCount: 0, candleCount: 0 },
    { id: 'av-line-array-pair', name: 'Concealed Column Speaker Pair', kind: 'podium-logo', note: 'Two slim linen-wrapped acoustic line-array columns', costPKR: 45000, radius: 0.55, stemCount: 0, candleCount: 0 },
    { id: 'av-acoustic-band-riser', name: 'Live Qawwali & Band Riser', kind: 'dj-stage', note: '3.6m carpeted timber deck with Persian rug & brass lamps', costPKR: 68000, radius: 1.5, stemCount: 30, candleCount: 4 },
    { id: 'av-grand-piano-shell', name: 'Ivory Baby Grand Piano Shell', kind: 'dj-stage', note: 'Polished white lacquer piano shell topped with trailing roses', costPKR: 120000, radius: 1.4, stemCount: 150, candleCount: 4 },
    { id: 'av-led-screen-totem', name: 'Vertical P2 LED Media Totem', kind: 'neon-gobo', note: '2.5m fine-pitch vertical LED totem for monogram loops', costPKR: 65000, radius: 0.75, stemCount: 0, candleCount: 0 },
    { id: 'av-violinst-pedestal', name: 'Solo Violinist Floral Plinth', kind: 'urn', note: 'Elevated round brass plinth framed with candles & garden blooms', costPKR: 42000, radius: 0.85, stemCount: 90, candleCount: 6 },
    { id: 'av-dance-stage-canopy', name: 'Dancefloor Truss Square Halo', kind: 'chandelier-stand', note: 'Overhead square rigging truss with spotlights & crystal drops', costPKR: 92000, radius: 1.45, stemCount: 60, candleCount: 0 },
    { id: 'av-silent-disco-desk', name: 'After-Party Lounge DJ Stand', kind: 'dj-stage', note: 'Compact timber & brass cocktail-hour DJ turntable console', costPKR: 48000, radius: 1.0, stemCount: 25, candleCount: 2 },
  ]),

  // 12. Greenery & Water Features (10 items)
  ...catItems('Greenery & Water Features', [
    { id: 'green-olive-tree', name: '3.4m Potted Olive Tree', kind: 'fountain-tree', note: 'Sculptural Mediterranean olive tree in aged limestone planter', costPKR: 42000, radius: 0.9, stemCount: 180, candleCount: 0 },
    { id: 'green-topiary-pair', name: 'Boxwood Ball Topiary Pair', kind: 'fountain-tree', note: 'Twin manicured boxwood spheres in fluted Versailles planters', costPKR: 34000, radius: 0.7, stemCount: 120, candleCount: 0 },
    { id: 'green-cypress-column', name: 'Italian Cypress Hedge Trio', kind: 'fountain-tree', note: 'Three slender upright cypress trees for courtyard rhythm', costPKR: 38000, radius: 0.8, stemCount: 150, candleCount: 0 },
    { id: 'water-tiered-fountain', name: 'Carved Stone Tiered Fountain', kind: 'fountain-tree', note: '2.1m recirculating sandstone water fountain with rose petals', costPKR: 88000, radius: 1.25, stemCount: 80, candleCount: 4 },
    { id: 'water-mughal-chadar', name: 'Illuminated Mughal Water Channel', kind: 'fountain-tree', note: '3m shallow dark reflective trough with floating lotus candles', costPKR: 76000, radius: 1.35, stemCount: 60, candleCount: 10 },
    { id: 'green-wisteria-tree', name: '3.2m Weeping Wisteria Tree', kind: 'fountain-tree', note: 'Canopy tree dripping with cascading white & lilac racemes', costPKR: 58000, radius: 1.05, stemCount: 320, candleCount: 0 },
    { id: 'green-palm-planter', name: 'Areca Palm Brass Planter', kind: 'fountain-tree', note: 'Lush tropical palm fronds in hammered antique brass urn', costPKR: 28000, radius: 0.75, stemCount: 110, candleCount: 0 },
    { id: 'green-moss-sculpture', name: 'Botanical Moss Monolith', kind: 'urn', note: 'Living-moss covered architectural block with orchid stems', costPKR: 36000, radius: 0.7, stemCount: 130, candleCount: 0 },
    { id: 'green-fern-divider', name: 'Modular Hedge Privacy Screen', kind: 'photo-arch', note: '2.2m dense greenery wall to screen catering or lounge zones', costPKR: 44000, radius: 1.1, stemCount: 180, candleCount: 0 },
    { id: 'green-bougainvillea-trellis', name: 'Bougainvillea Timber Trellis', kind: 'arch-gate', note: 'Sun-washed trellis covered in magenta & cream bougainvillea', costPKR: 52000, radius: 1.05, stemCount: 240, candleCount: 0 },
  ]),

  // 13. Corporate (11 items)
  ...catItems('Corporate', [
    { id: 'corp-acrylic-lectern', name: 'Minimalist Acrylic & Brass Podium', kind: 'podium-logo', note: 'Clear lectern with warm-lit front plaque & microphone gooseneck', costPKR: 32000, radius: 0.65, stemCount: 20, candleCount: 0 },
    { id: 'corp-timber-lectern', name: 'Walnut Architectural Lectern', kind: 'podium-logo', note: 'Fluted walnut keynote podium with brushed brass logo strip', costPKR: 36000, radius: 0.65, stemCount: 20, candleCount: 0 },
    { id: 'corp-step-repeat-wall', name: '3m Brand Press Media Wall', kind: 'photo-arch', note: 'Seamless matte tension backdrop for red-carpet arrivals', costPKR: 58000, radius: 1.35, stemCount: 40, candleCount: 0 },
    { id: 'corp-product-pedestal', name: 'Illuminated Product Display Plinth', kind: 'urn', note: 'Museum-grade glass-vitrine pedestal with focused pin-spot', costPKR: 34000, radius: 0.6, stemCount: 0, candleCount: 0 },
    { id: 'corp-fireside-armchairs', name: 'Panel Talk Swivel Armchairs (3)', kind: 'sofa-throne', note: 'Three tailored cream leather/velvet chairs + glass side tables', costPKR: 64000, radius: 1.35, stemCount: 25, candleCount: 0 },
    { id: 'corp-registration-desk', name: 'Fluted Concierge Check-In Desk', kind: 'cart-bar', note: '2.4m branded badge & hospitality registration counter', costPKR: 54000, radius: 1.25, stemCount: 35, candleCount: 0 },
    { id: 'corp-award-trophy-table', name: 'Velvet Trophy & Crest Pedestal', kind: 'console-table', note: 'Backstage-flanked console displaying crystal awards & tray', costPKR: 32000, radius: 0.95, stemCount: 30, candleCount: 0 },
    { id: 'corp-wayfinding-totem', name: 'Dual-Sided Wayfinding Monolith', kind: 'podium-logo', note: 'Sleek charcoal & brass directional blade signage post', costPKR: 24000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'corp-charging-lounge', name: 'Executive Espresso & Power Bar', kind: 'cart-bar', note: 'Seated high-table with concealed power outlets & baristas', costPKR: 62000, radius: 1.25, stemCount: 20, candleCount: 0 },
    { id: 'corp-flag-pole-pair', name: 'Ceremonial Brass Flag Standards', kind: 'podium-logo', note: 'Twin weighted brass ceremonial poles for formal summits', costPKR: 18000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'corp-digital-kiosk', name: '55" Digital Schedule Totem', kind: 'neon-gobo', note: 'Standing slim touchscreen agenda & sponsor display totem', costPKR: 48000, radius: 0.6, stemCount: 0, candleCount: 0 },
  ]),

  // 14. Special FX (11 items)
  ...catItems('Special FX', [
    { id: 'fx-sparkular-pair', name: 'Cold Sparkler Fountain Pair', kind: 'fx-unit', note: '2 DMX-triggered smokeless 4m cold spark jets for entrances', costPKR: 24000, radius: 0.45, stemCount: 0, candleCount: 0 },
    { id: 'fx-low-fog-cloud', name: 'Dry-Ice Dancing-on-Clouds Unit', kind: 'fx-unit', note: 'Floor-hugging dense chilled mist generator for first dance', costPKR: 35000, radius: 0.65, stemCount: 0, candleCount: 0 },
    { id: 'fx-co2-confetti', name: 'Gold Leaf Confetti Cannon Pod', kind: 'fx-unit', note: '2 electric stadium cannons launching biodegradable metallic foil', costPKR: 26000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'fx-haze-machine', name: 'Silent Atmospheric Haze Unit', kind: 'fx-unit', note: 'Fine optical haze machine revealing chandelier & spot beams', costPKR: 22000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'fx-bubble-smoke', name: 'Smoke-Filled Bubble Machine', kind: 'fx-unit', note: 'Magical milky-vapor bubbles floating across garden lawns', costPKR: 24000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'fx-petal-blower', name: 'Overhead Rose-Petal Drop Rig', kind: 'chandelier-stand', note: 'Concealed truss canister releasing fresh petals on cue', costPKR: 32000, radius: 0.8, stemCount: 120, candleCount: 0 },
    { id: 'fx-flame-brazier', name: 'Warm Gas Torchier Lantern', kind: 'fx-unit', note: 'Outdoor courtyard copper flame pillar for heritage paths', costPKR: 28000, radius: 0.5, stemCount: 0, candleCount: 3 },
    { id: 'fx-patio-heater', name: 'Brass Pyramid Patio Heater', kind: 'fx-unit', note: 'Winter-garden glass-tube flame heater for outdoor dining', costPKR: 18000, radius: 0.55, stemCount: 0, candleCount: 1 },
    { id: 'fx-mist-fan', name: 'Concealed Brass Mist Cooler', kind: 'fx-unit', note: 'Whisper-quiet brass courtyard cooling mist column for summer', costPKR: 19000, radius: 0.5, stemCount: 0, candleCount: 0 },
    { id: 'fx-laser-sky-beam', name: 'Warm Architectural Pin-Spot', kind: 'fx-unit', note: 'Focused narrow-beam fixture highlighting centrepieces & cake', costPKR: 16000, radius: 0.45, stemCount: 0, candleCount: 0 },
    { id: 'fx-firework-launch-rack', name: 'Low-Noise Courtyard Finale Rack', kind: 'fx-unit', note: 'Licensed low-smoke silver fountain finale frame (outdoor)', costPKR: 55000, radius: 0.9, stemCount: 0, candleCount: 0 },
  ]),
] as const;

export function findPropBlueprint(id: string): PropBlueprint | undefined {
  return PROP_CATALOGUE.find((p) => p.id === id);
}
