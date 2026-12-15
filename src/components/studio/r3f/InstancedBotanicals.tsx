'use client';

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { QualityTier, StudioPalette } from '../../../lib/studio/catalogue';
import {
  getFlowerGeometries,
  mulberry32,
  type FlowerGeometries,
} from './proceduralTextures';

export interface FloralAnchor {
  pos: [number, number, number];
  radius: number;
  countBias?: number;
  kind?: 'mixed' | 'marigold' | 'rose' | 'wisteria' | 'tropical' | 'jasmine';
}

interface InstancedBotanicalsProps {
  anchors: readonly FloralAnchor[];
  density: number; // 0-100
  palette: StudioPalette;
  qualityTier?: QualityTier;
  seed?: number;
}

export type BotanicalSpeciesKey = Exclude<keyof FlowerGeometries, 'farBillboard'>;
type MeshBucketKey = keyof FlowerGeometries;

interface FlowerPlacement {
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
  color: string;
}

const ALL_BUCKET_KEYS: MeshBucketKey[] = [
  'rose',
  'standardRose',
  'babysBreath',
  'marigold',
  'peony',
  'ranunculus',
  'hydrangea',
  'orchid',
  'tulip',
  'lily',
  'callaLily',
  'carnation',
  'jasmine',
  'gajra',
  'lotus',
  'sunflower',
  'anthurium',
  'protea',
  'pampas',
  'eucalyptus',
  'ruscus',
  'monstera',
  'palm',
  'fern',
  'ivy',
  'wisteria',
  'cherryBlossom',
  'leaf',
  'farBillboard',
];

const TIER_CAPS: Record<QualityTier, number> = {
  low: 260,
  medium: 520,
  high: 850,
  ultra: 1200,
};

function jitterColor(baseHex: string, rand: () => number, outColor: THREE.Color): string {
  outColor.set(baseHex);
  const hsl = { h: 0, s: 0, l: 0 };
  outColor.getHSL(hsl);
  hsl.h = (hsl.h + (rand() - 0.5) * 0.025 + 1) % 1;
  hsl.s = Math.max(0.05, Math.min(0.98, hsl.s + (rand() - 0.5) * 0.1));
  hsl.l = Math.max(0.14, Math.min(0.95, hsl.l + (rand() - 0.5) * 0.08));
  outColor.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${outColor.getHexString()}`;
}

export function InstancedBotanicals({
  anchors,
  density,
  palette,
  qualityTier = 'high',
  seed = 1337,
}: InstancedBotanicalsProps) {
  const geos = useMemo(() => getFlowerGeometries(), []);

  const placements = useMemo(() => {
    const out: Record<MeshBucketKey, FlowerPlacement[]> = {
      rose: [],
      standardRose: [],
      babysBreath: [],
      marigold: [],
      peony: [],
      ranunculus: [],
      hydrangea: [],
      orchid: [],
      tulip: [],
      lily: [],
      callaLily: [],
      carnation: [],
      jasmine: [],
      gajra: [],
      lotus: [],
      sunflower: [],
      anthurium: [],
      protea: [],
      pampas: [],
      eucalyptus: [],
      ruscus: [],
      monstera: [],
      palm: [],
      fern: [],
      ivy: [],
      wisteria: [],
      cherryBlossom: [],
      leaf: [],
      farBillboard: [],
    };

    if (anchors.length === 0 || density <= 2) return out;

    const rand = mulberry32(seed + anchors.length * 31);
    const tierFactor =
      qualityTier === 'low'
        ? 0.45
        : qualityTier === 'medium'
          ? 0.72
          : qualityTier === 'ultra'
            ? 1.2
            : 1.0;
    const densityScale =
      (0.2 + (Math.max(0, Math.min(100, density)) / 100) * 1.15) * tierFactor;
    const maxPerSpecies = TIER_CAPS[qualityTier];
    const recipe = palette.recipe;

    const leafColors = ['#475b3e', '#596f4d', '#3e5035', '#687d5b', '#7b8e72'];
    const goldColor = '#ea9c1f';
    const brightGold = '#f4bd33';
    const tmpColor = new THREE.Color();

    // Pick species lists guided by palette recipe + natural clustering (3-5 blooms per micro-cluster)
    const focalPool: BotanicalSpeciesKey[] =
      recipe.marigolds > 0.2
        ? ['marigold', 'lotus', 'rose', 'sunflower']
        : recipe.peonies > 0.16
          ? ['peony', 'rose', 'ranunculus', 'anthurium']
          : ['rose', 'standardRose', 'peony', 'orchid', 'tulip'];

    const secondaryPool: BotanicalSpeciesKey[] =
      recipe.hydrangeas > 0.12
        ? ['hydrangea', 'carnation', 'lily', 'callaLily']
        : ['ranunculus', 'carnation', 'standardRose', 'cherryBlossom', 'protea'];

    const fillerPool: BotanicalSpeciesKey[] =
      recipe.marigolds > 0.25
        ? ['jasmine', 'gajra', 'babysBreath']
        : ['babysBreath', 'cherryBlossom', 'pampas', 'jasmine'];

    const greeneryPool: BotanicalSpeciesKey[] = ['eucalyptus', 'ruscus', 'leaf', 'fern', 'ivy', 'palm', 'monstera'];

    for (const anchor of anchors) {
      const totalForAnchor = Math.max(
        4,
        Math.round((8 + anchor.radius * 26) * (anchor.countBias ?? 1) * densityScale)
      );

      let placed = 0;
      while (placed < totalForAnchor) {
        // Generate micro-cluster center of 3-5 stems for natural floristry grouping
        const clusterSize = Math.min(totalForAnchor - placed, 3 + Math.floor(rand() * 3));
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const rCenter = Math.cbrt(rand()) * anchor.radius * 0.85;
        const cx = anchor.pos[0] + rCenter * Math.sin(phi) * Math.cos(theta);
        const cy =
          anchor.pos[1] +
          (anchor.kind === 'wisteria'
            ? -Math.abs(rCenter * Math.cos(phi)) * 1.4
            : rCenter * Math.cos(phi) * 0.65);
        const cz = anchor.pos[2] + rCenter * Math.sin(phi) * Math.sin(theta);

        // Choose cluster species using 30% focal, 30% secondary, 25% filler, 15% greenery recipe
        let chosen: BotanicalSpeciesKey;
        if (anchor.kind === 'marigold') {
          chosen = rand() < 0.72 ? 'marigold' : rand() < 0.86 ? 'jasmine' : 'leaf';
        } else if (anchor.kind === 'wisteria') {
          chosen = rand() < 0.76 ? 'wisteria' : rand() < 0.9 ? 'cherryBlossom' : 'ivy';
        } else if (anchor.kind === 'jasmine') {
          chosen = rand() < 0.6 ? 'jasmine' : rand() < 0.85 ? 'gajra' : 'eucalyptus';
        } else if (anchor.kind === 'tropical') {
          chosen = rand() < 0.45 ? 'monstera' : rand() < 0.75 ? 'palm' : 'anthurium';
        } else {
          const roll = rand();
          if (roll < 0.3) {
            chosen = focalPool[Math.floor(rand() * focalPool.length)];
          } else if (roll < 0.6) {
            chosen = secondaryPool[Math.floor(rand() * secondaryPool.length)];
          } else if (roll < 0.85) {
            chosen = fillerPool[Math.floor(rand() * fillerPool.length)];
          } else {
            chosen = greeneryPool[Math.floor(rand() * greeneryPool.length)];
          }
        }

        for (let m = 0; m < clusterSize; m++) {
          placed++;
          const spread = anchor.radius * 0.24;
          const x = cx + (rand() - 0.5) * spread;
          const y = cy + (rand() - 0.5) * spread * 0.7;
          const z = cz + (rand() - 0.5) * spread;

          // Gentle gravity droop based on height above stage/ground
          const droop = Math.min(0.45, Math.max(0, (y - 1.5) * 0.09));
          const rot: [number, number, number] = [
            (rand() - 0.5) * 0.95 + droop,
            rand() * Math.PI * 2,
            (rand() - 0.5) * 0.95,
          ];

          // Half-open bud vs full-bloom variation
          const openFactor = rand() < 0.24 ? 0.72 : 1.0;
          const baseScale = (1.55 + rand() * 0.95) * openFactor;
          const scale: [number, number, number] = [
            baseScale,
            chosen === 'pampas' || chosen === 'wisteria' ? baseScale * 1.15 : baseScale,
            baseScale,
          ];

          let rawHex = palette.flowerColors[Math.floor(rand() * palette.flowerColors.length)];
          if (
            chosen === 'leaf' ||
            chosen === 'eucalyptus' ||
            chosen === 'ruscus' ||
            chosen === 'monstera' ||
            chosen === 'palm' ||
            chosen === 'fern' ||
            chosen === 'ivy'
          ) {
            rawHex =
              chosen === 'eucalyptus'
                ? '#7e937d'
                : leafColors[Math.floor(rand() * leafColors.length)];
          } else if (chosen === 'babysBreath' || chosen === 'jasmine' || chosen === 'gajra') {
            rawHex = '#fcfaf2';
          } else if (chosen === 'marigold') {
            rawHex = rand() > 0.42 ? goldColor : brightGold;
          } else if (chosen === 'pampas') {
            rawHex = '#dfd0b8';
          } else if (chosen === 'sunflower') {
            rawHex = '#e9b027';
          }

          const finalColor = jitterColor(rawHex, rand, tmpColor);

          // Far billboard LOD for very distant perimeter flowers (> 22m from camera origin)
          const distFromCenter = Math.hypot(x, z - 6);
          const bucket: MeshBucketKey =
            qualityTier === 'low' && distFromCenter > 15
              ? 'farBillboard'
              : distFromCenter > 22
                ? 'farBillboard'
                : chosen;

          if (out[bucket].length >= maxPerSpecies) continue;
          out[bucket].push({
            pos: [x, y, z],
            rot,
            scale,
            color: finalColor,
          });
        }
      }
    }

    return out;
  }, [anchors, density, palette, qualityTier, seed]);

  return (
    <group name="instanced-botanicals">
      {ALL_BUCKET_KEYS.map((key) => {
        const items = placements[key];
        if (items.length === 0) return null;
        return (
          <BotanicalBucketMesh
            key={key}
            speciesKey={key}
            geometry={geos[key]}
            items={items}
          />
        );
      })}
    </group>
  );
}

function BotanicalBucketMesh({
  speciesKey,
  geometry,
  items,
}: {
  speciesKey: MeshBucketKey;
  geometry: THREE.BufferGeometry;
  items: FlowerPlacement[];
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const roughness =
    speciesKey === 'anthurium' || speciesKey === 'callaLily'
      ? 0.34
      : speciesKey === 'babysBreath' || speciesKey === 'pampas'
        ? 0.82
        : 0.6;

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const colorObj = new THREE.Color();
    mesh.count = items.length;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      dummy.rotation.set(it.rot[0], it.rot[1], it.rot[2]);
      dummy.scale.set(it.scale[0], it.scale[1], it.scale[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      colorObj.set(it.color);
      mesh.setColorAt(i, colorObj);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  return (
    <instancedMesh
      ref={meshRef}
      name={`botanical-${speciesKey}`}
      args={[geometry, undefined, items.length]}
      frustumCulled={false}
    >
      <meshStandardMaterial roughness={roughness} metalness={0.03} />
    </instancedMesh>
  );
}
