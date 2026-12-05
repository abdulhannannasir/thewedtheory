import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultDesign } from './catalogue.ts';
import {
  computeManifest,
  estimateProposalPkr,
  floralDensityLabel,
  mapPkrToBracket,
  tableCount,
} from './studio-manifest.ts';

test('tableCount calculates round (10), banquet (12), and lounge (8) tables accurately', () => {
  assert.equal(tableCount(250, 'round-tables'), 25);
  assert.equal(tableCount(240, 'velvet-banquets'), 20);
  assert.equal(tableCount(240, 'royal-mirror-banquets'), 20);
  assert.equal(tableCount(160, 'majlis-lounge'), 20);
  assert.equal(tableCount(160, 'haveli-daybeds'), 20);
});

test('computeManifest returns 10-rounded stem counts, specials, and structures', () => {
  const design = createDefaultDesign('Mehndi Night', 'mughal-heirloom');
  design.guests = 300;
  design.floralDensity = 80;
  const manifest = computeManifest(design);

  assert.equal(floralDensityLabel(80), 'Lush Botanical');
  assert.ok(manifest.totalStems > 1000);
  for (const flower of manifest.flowers) {
    assert.equal(flower.stems % 10, 0, `${flower.variety} should be rounded to 10`);
  }
  assert.ok(manifest.specialItems.some((item) => item.name.includes('Marigold')));
  assert.ok(manifest.structures.some((s) => s.includes('11 m × 5 m')));
  assert.ok(manifest.structures.some((s) => s.includes('Truss canopy')));
});

test('computeManifest includes placed props and effects in totals', () => {
  const base = createDefaultDesign('Walima', 'candlelit-classic');
  const baseManifest = computeManifest(base);

  const enhanced = createDefaultDesign('Walima', 'candlelit-classic');
  enhanced.coldSparklers = true;
  enhanced.lowFog = true;
  enhanced.placedProps = [
    { instanceId: 'p1', blueprintId: 'flower-urn', x: 2, z: 2, rotY: 0 },
    { instanceId: 'p2', blueprintId: 'candle-cluster', x: -2, z: 2, rotY: 0 },
  ];
  const enhancedManifest = computeManifest(enhanced);

  assert.ok(enhancedManifest.totalStems > baseManifest.totalStems);
  assert.ok(enhancedManifest.candleCount > baseManifest.candleCount);
  assert.ok(enhancedManifest.estimatedBasePkr > baseManifest.estimatedBasePkr);
  assert.ok(enhancedManifest.specialItems.some((i) => i.name.includes('Cold Sparkler')));
  assert.ok(enhancedManifest.specialItems.some((i) => i.name.includes('Dry-Ice')));
});

test('estimateProposalPkr applies tier markups and brackets properly', () => {
  const design = createDefaultDesign('Walima', 'candlelit-classic');
  const sig = estimateProposalPkr([design], 'signature');
  const cou = estimateProposalPkr([design], 'couture');
  const roy = estimateProposalPkr([design], 'royale');

  assert.ok(cou.rawTotal > sig.rawTotal);
  assert.ok(roy.rawTotal > cou.rawTotal);
  assert.equal(mapPkrToBracket(450000), 'Under 500,000');
  assert.equal(mapPkrToBracket(1200000), '500,000–1,500,000');
  assert.equal(mapPkrToBracket(2400000), '1,500,000–3,000,000');
  assert.equal(mapPkrToBracket(4500000), '3,000,000–6,000,000');
  assert.equal(mapPkrToBracket(7500000), '6,000,000 and above');
});

test('migrateDesignState preserves legacy v1 fields while upgrading schema to v2', async () => {
  const { migrateDesignState } = await import('./studio-store.ts');
  const v1Payload = {
    id: 'legacy-walima',
    eventName: 'Legacy Walima',
    venueId: 'lahore-fort',
    guests: 380,
    placedProps: [{ instanceId: 'p-1', blueprintId: 'lantern' as const, x: 2, z: 4, rotY: 0 }],
  };
  const migrated = migrateDesignState(v1Payload);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.guests, 380);
  assert.equal(migrated.colorMood, 'warm');
  assert.equal(migrated.lightingTempK, 2700);
  assert.equal(migrated.eventTypeId, 'walima');
  assert.equal(migrated.styleVariation, 'signature');
  assert.equal(migrated.useCustomPalette, false);
  assert.equal(migrated.customPalette.swatches.length, 5);
  assert.equal(migrated.placedProps.length, 1);
});

test('Phase 2 catalogue exposes 24 event types, 29 vibes, 25 palettes and style intensity scales stems & cost', async () => {
  const { EVENT_TYPES, STUDIO_PALETTES, STUDIO_VIBES, resolveActivePalette } = await import('./catalogue.ts');
  assert.equal(EVENT_TYPES.length, 24);
  assert.equal(STUDIO_VIBES.length, 29);
  assert.equal(STUDIO_PALETTES.length, 25);

  const minDesign = createDefaultDesign('Walima', 'candlelit-classic');
  minDesign.styleVariation = 'minimal';
  const sigDesign = createDefaultDesign('Walima', 'candlelit-classic');
  sigDesign.styleVariation = 'signature';
  const maxDesign = createDefaultDesign('Walima', 'candlelit-classic');
  maxDesign.styleVariation = 'maximal';

  const minM = computeManifest(minDesign);
  const sigM = computeManifest(sigDesign);
  const maxM = computeManifest(maxDesign);
  assert.ok(minM.totalStems < sigM.totalStems);
  assert.ok(maxM.totalStems > sigM.totalStems);
  assert.ok(minM.estimatedBasePkr < sigM.estimatedBasePkr);
  assert.ok(maxM.estimatedBasePkr > sigM.estimatedBasePkr);

  sigDesign.useCustomPalette = true;
  sigDesign.customPalette = {
    name: 'Custom Emerald',
    swatches: ['#f8f5ec', '#cce0d2', '#2f6b48', '#c9a45c', '#182b20'],
    metal: 'brass',
  };
  const activePal = resolveActivePalette(sigDesign);
  assert.equal(activePal.id, 'custom-palette');
  assert.equal(activePal.deepTone, '#182b20');
  assert.equal(activePal.metal, 'brass');
});

test('Phase 2 color-palette-utils generates 5-swatch harmonies and extracts k-means colors from image pixels', async () => {
  const { extractPaletteFromPixels, generateHarmonyPalette } = await import('./color-palette-utils.ts');
  const h = generateHarmonyPalette('#99343d', 'royal-jewel');
  assert.equal(h.swatches.length, 5);
  assert.equal(h.metal, 'gold');

  // Build synthetic 10-pixel RGBA buffer with distinct cream, coral, sage, gold, deep plum clusters
  const cols: Array<[number, number, number]> = [
    [245, 240, 230],
    [245, 240, 230],
    [220, 120, 110],
    [220, 120, 110],
    [130, 155, 120],
    [130, 155, 120],
    [200, 165, 90],
    [200, 165, 90],
    [45, 25, 35],
    [45, 25, 35],
  ];
  const rgba = new Uint8ClampedArray(cols.length * 4);
  cols.forEach(([r, g, b], idx) => {
    rgba[idx * 4] = r;
    rgba[idx * 4 + 1] = g;
    rgba[idx * 4 + 2] = b;
    rgba[idx * 4 + 3] = 255;
  });
  const extracted = extractPaletteFromPixels(rgba, 5);
  assert.equal(extracted.length, 5);
  assert.match(extracted[0], /^#[0-9a-f]{6}$/);
  assert.match(extracted[4], /^#[0-9a-f]{6}$/);
});

test('Phase 3 supports categorized venues, custom-hall dimensions, and outdoor rain contingency pricing', async () => {
  const { STUDIO_VENUES } = await import('./catalogue.ts');
  const { roomDepthForGuests } = await import('./studio-manifest.ts');
  assert.ok(STUDIO_VENUES.length >= 12);
  assert.ok(STUDIO_VENUES.some((v) => v.id === 'custom-hall'));
  assert.ok(STUDIO_VENUES.some((v) => v.category === 'heritage'));
  assert.ok(STUDIO_VENUES.some((v) => v.category === 'destination'));

  assert.equal(roomDepthForGuests(250, 42), 42);

  const outdoorClear = createDefaultDesign('Lawn Reception', 'serene-romantic');
  outdoorClear.venueId = 'bedian-farmhouse';
  outdoorClear.weather = 'clear';
  const outdoorRain = { ...outdoorClear, weather: 'rain' as const };

  const clearM = computeManifest(outdoorClear);
  const rainM = computeManifest(outdoorRain);
  assert.ok(rainM.estimatedBasePkr > clearM.estimatedBasePkr);
  assert.ok(rainM.specialItems.some((item) => item.name.includes('Rain Contingency')));
});

test('Phase 4 provides 150 categorized props with unique IDs, scale multipliers, and hidden/lock handling', async () => {
  const { PROP_CATALOGUE, PROP_CATEGORIES } = await import('./catalogue.ts');
  assert.equal(PROP_CATEGORIES.length, 14);
  assert.equal(PROP_CATALOGUE.length, 150);

  const uniqueIds = new Set(PROP_CATALOGUE.map((p) => p.id));
  assert.equal(uniqueIds.size, 150);

  for (const legacyId of [
    'flower-urn',
    'candle-cluster',
    'lantern',
    'swing',
    'photo-booth',
    'dessert-table',
    'welcome-board',
  ]) {
    assert.ok(uniqueIds.has(legacyId), `Legacy prop ${legacyId} must remain in catalogue`);
  }

  const smallDesign = createDefaultDesign('Walima', 'candlelit-classic');
  smallDesign.placedProps = [
    { instanceId: 's1', blueprintId: 'arch-fluted-crescent', x: 2, z: 2, rotY: 0, scale: 'S' },
  ];
  const largeDesign = createDefaultDesign('Walima', 'candlelit-classic');
  largeDesign.placedProps = [
    { instanceId: 'l1', blueprintId: 'arch-fluted-crescent', x: 2, z: 2, rotY: 0, scale: 'L' },
  ];
  const hiddenDesign = createDefaultDesign('Walima', 'candlelit-classic');
  hiddenDesign.placedProps = [
    { instanceId: 'h1', blueprintId: 'arch-fluted-crescent', x: 2, z: 2, rotY: 0, scale: 'L', hidden: true },
  ];

  const smallM = computeManifest(smallDesign);
  const largeM = computeManifest(largeDesign);
  const hiddenM = computeManifest(hiddenDesign);
  assert.ok(largeM.estimatedBasePkr > smallM.estimatedBasePkr);
  assert.ok(largeM.totalStems >= smallM.totalStems);
  assert.ok(smallM.estimatedBasePkr > hiddenM.estimatedBasePkr);
});

test('Phase 5 handles 2D floor plan clearances (<1.2m), auto-arrange, mirror symmetry, seating CSV, 42 templates & monogram pricing', async () => {
  const {
    autoArrangeProps,
    computeFloorPlanWarnings,
    distanceBetweenPointsM,
    formatSeatingCsv,
    mirrorPropsSymmetry,
    parseSeatingCsv,
  } = await import('./floor-plan-utils.ts');
  const { QUICK_TEMPLATES, generateRemixLooks } = await import('./templates-catalogue.ts');
  const { MONOGRAM_FRAMES } = await import('./catalogue.ts');
  const { migrateDesignState } = await import('./studio-store.ts');

  assert.equal(MONOGRAM_FRAMES.length, 10);
  assert.ok(QUICK_TEMPLATES.length >= 42);
  assert.equal(distanceBetweenPointsM({ x: 0, z: 0 }, { x: 3, z: 4 }), 5);

  const tables = [{ index: 0, x: 4.6, z: -4.2, isBanquet: false, radius: 1.05 }];
  const blockingProps = [
    { instanceId: 'p1', blueprintId: 'flower-urn', x: 5.2, z: -4.2, rotY: 0, scale: 'M' as const },
    { instanceId: 'p2', blueprintId: 'candle-cluster', x: 0.2, z: 2.0, rotY: 0, scale: 'M' as const },
  ];
  const warnings = computeFloorPlanWarnings(tables, blockingProps, true, 1.2);
  assert.ok(warnings.length >= 2);

  const arranged = autoArrangeProps(blockingProps, tables);
  assert.equal(arranged.length, 2);
  assert.ok(Math.hypot(arranged[0].x - tables[0].x, arranged[0].z - tables[0].z) >= 2.0);

  const mirrored = mirrorPropsSymmetry([
    { instanceId: 'left-1', blueprintId: 'lantern', x: -3.5, z: 2.0, rotY: 0.25 },
  ]);
  assert.equal(mirrored.length, 2);
  assert.equal(mirrored[1].x, 3.5);

  const parsedCsv = parseSeatingCsv('Table,Guest Name\n1,Zara Khan\n1,Ahmed Malik\n2,"Ayesha, Tariq"');
  assert.deepEqual(parsedCsv[1], ['Zara Khan', 'Ahmed Malik']);
  assert.deepEqual(parsedCsv[2], ['Ayesha, Tariq']);
  const exportedCsv = formatSeatingCsv(parsedCsv);
  assert.ok(exportedCsv.includes('1,Zara Khan'));
  assert.ok(exportedCsv.includes('2,"Ayesha, Tariq"'));

  const base = createDefaultDesign('Walima', 'candlelit-classic');
  const remixes = generateRemixLooks(base);
  assert.equal(remixes.length, 4);
  assert.equal(remixes[0].swatches.length, 5);

  const baseM = computeManifest(base);
  const withMono = {
    ...base,
    monogram: { ...base.monogram, enabled: true, initials: 'Z & A' },
  };
  const monoM = computeManifest(withMono);
  assert.ok(monoM.estimatedBasePkr >= baseM.estimatedBasePkr + 38000);

  const legacyMigrated = migrateDesignState({ id: 'old', guests: 200 });
  assert.equal(legacyMigrated.monogram.frameId, 'wreath');
  assert.deepEqual(legacyMigrated.seatingAssignments, {});
});

test('Phase 6 handles #share compression (PII stripped), .twt.json roundtrip, version diffing, 50/40/10 milestones, rigging audit, planner pricing & Quick Start presets', async () => {
  const {
    applyPlannerPricing,
    computePaymentMilestones,
    computeRiggingLoadKg,
    decodeShareFragment,
    diffDesignVersions,
    encodeShareFragment,
    parseTwtProject,
    serializeTwtProject,
  } = await import('./studio-export-utils.ts');
  const { QUICK_START_TEMPLATE_IDS, QUICK_TEMPLATES } = await import('./templates-catalogue.ts');

  const base = createDefaultDesign('Walima Night', 'candlelit-classic');
  base.customPhoto = { ...base.customPhoto, dataUrl: 'data:image/png;base64,SECRET' };
  base.seatingAssignments = { 1: ['Private Guest Name'] };

  const fragment = encodeShareFragment([base]);
  assert.ok(fragment.startsWith('share='));
  const decoded = decodeShareFragment(fragment);
  assert.ok(decoded && decoded.length === 1);
  assert.equal(decoded[0].customPhoto.dataUrl, null);
  assert.deepEqual(decoded[0].seatingAssignments, {});

  const json = serializeTwtProject([base], [
    { id: 'v1', name: 'Initial', createdAt: 'Nov 22', authorNote: 'Draft', design: base },
  ]);
  const parsed = parseTwtProject(json);
  assert.ok(parsed);
  assert.equal(parsed.events.length, 1);
  assert.equal(parsed.namedVersions?.length, 1);
  assert.equal(parseTwtProject('{"invalid":true}'), null);

  const altered = { ...base, guests: 650, floralDensity: 95, stageId: 'mughal-jharoka' };
  const diff = diffDesignVersions(base, altered);
  assert.ok(diff.diffs.some((d) => d.field === 'guests'));
  assert.ok(diff.diffs.some((d) => d.field === 'floralDensity'));
  assert.notEqual(diff.costDeltaPkr, 0);

  const milestones = computePaymentMilestones(2500003);
  assert.equal(milestones.length, 3);
  assert.equal(
    milestones[0].amountPkr + milestones[1].amountPkr + milestones[2].amountPkr,
    2500003
  );
  assert.equal(milestones[0].percent, 50);
  assert.equal(milestones[1].percent, 40);
  assert.equal(milestones[2].percent, 10);

  const heavyDesign = createDefaultDesign('Marquee Reception', 'candlelit-classic');
  heavyDesign.venueId = 'bedian-farmhouse';
  heavyDesign.farmhouseMarquee = true;
  heavyDesign.ceilingId = 'crystal-chandeliers';
  const audit = computeRiggingLoadKg(heavyDesign);
  assert.equal(audit.status, 'overload');
  assert.ok(audit.warning && audit.warning.includes('420 kg'));

  assert.equal(applyPlannerPricing(1000000, 15, 50000), 1200000);
  assert.equal(applyPlannerPricing(1000000, -10, -25000), 875000);

  for (const id of QUICK_START_TEMPLATE_IDS) {
    const tpl = QUICK_TEMPLATES.find((t) => t.id === id);
    assert.ok(tpl, `Missing Quick Start template ${id}`);
    assert.ok(tpl.propIds.length >= 2, `Quick Start ${id} must define key props`);
  }
});




