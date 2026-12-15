'use client';

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import {
  TABLE_LINEN_OPTIONS,
  findPropBlueprint,
  getPropScaleFactor,
  type EventDesignState,
  type QualityTier,
  type StudioPalette,
} from '../../../lib/studio/catalogue';
import { tableCount } from '../../../lib/studio/studio-manifest';
import {
  createDrapedCurtainGeometry,
  detectSoftwareGl,
  getFabricNormalMap,
  getFabricWeaveTexture,
  getGotaSparkleNormalMap,
  getMarbleChequerTexture,
  getPersianRugTexture,
  getWoodGrainTexture,
  mulberry32,
} from './proceduralTextures';
import type { FloralAnchor } from './InstancedBotanicals';
import { CandleFlame } from './RoomEffectsAndLighting';
import { PlacedPropMesh } from './PlacedPropsLayer';

export interface CollisionAabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function getTablePositions(design: EventDesignState): Array<{ x: number; z: number; isBanquet: boolean }> {
  if (!design.layerEnabled.seating) return [];
  const count = tableCount(design.guests, design.seatingId);
  const isBanquet =
    design.seatingId === 'velvet-banquets' || design.seatingId === 'royal-mirror-banquets';
  // Two mirrored halves either side of a central aisle. Pitch shrinks as the count grows so that
  // every table the manifest and seating chart count is actually placed — nothing is dropped.
  const perSide = Math.ceil(count / 2);
  const xSpan = 13.5 - 4.6;
  const zMin = -4.2;
  const zSpan = 11.5 - zMin;
  const cols =
    perSide <= 15 ? Math.max(1, Math.ceil(perSide / 5)) : Math.ceil(Math.sqrt((perSide * xSpan) / zSpan));
  const rows = Math.max(1, Math.ceil(perSide / cols));
  const pitchX = cols > 1 ? Math.min(3.8, xSpan / (cols - 1)) : 0;
  const pitchZ = rows > 1 ? Math.min(3.6, zSpan / (rows - 1)) : 0;
  const out: Array<{ x: number; z: number; isBanquet: boolean }> = [];

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const idx = Math.floor(i / 2);
    const col = Math.floor(idx / rows);
    const row = idx % rows;
    out.push({ x: side * (4.6 + col * pitchX), z: zMin + row * pitchZ, isBanquet });
  }
  return out;
}

export function getCollisionBoxes(design: EventDesignState): CollisionAabb[] {
  const boxes: CollisionAabb[] = [];
  if (design.layerEnabled.stage) {
    boxes.push({ minX: -5.8, maxX: 5.8, minZ: -12.3, maxZ: -6.8 });
  }
  for (const t of getTablePositions(design)) {
    const halfW = t.isBanquet ? 1.55 : 1.05;
    const halfD = t.isBanquet ? 0.85 : 1.05;
    boxes.push({
      minX: t.x - halfW,
      maxX: t.x + halfW,
      minZ: t.z - halfD,
      maxZ: t.z + halfD,
    });
  }
  return boxes;
}

export function getRoomLayerFloralAnchors(design: EventDesignState): FloralAnchor[] {
  const anchors: FloralAnchor[] = [];

  if (design.layerEnabled.entrance) {
    const ez = 12.2;
    if (design.entranceId === 'floral-arch' || design.entranceId === 'floral-tunnel') {
      const steps = design.entranceId === 'floral-tunnel' ? 4 : 1;
      for (let s = 0; s < steps; s++) {
        const z = ez - s * 1.4;
        anchors.push({ pos: [-2.1, 2.2, z], radius: 0.55 });
        anchors.push({ pos: [2.1, 2.2, z], radius: 0.55 });
        anchors.push({ pos: [0, 3.6, z], radius: 0.65 });
      }
    } else if (design.entranceId === 'mirror-welcome') {
      anchors.push({ pos: [-1.4, 1.3, ez], radius: 0.48 });
      anchors.push({ pos: [1.4, 1.3, ez], radius: 0.48 });
    } else if (design.entranceId === 'brass-jaali-gate') {
      anchors.push({ pos: [-1.8, 2.4, ez], radius: 0.55 });
      anchors.push({ pos: [1.8, 2.4, ez], radius: 0.55 });
      anchors.push({ pos: [0, 3.6, ez], radius: 0.6 });
    } else {
      anchors.push({ pos: [-1.8, 2.8, ez], radius: 0.52 });
      anchors.push({ pos: [1.8, 2.8, ez], radius: 0.52 });
    }
  }

  if (design.layerEnabled.ceiling && design.ceilingId === 'suspended-wisteria') {
    for (let x = -6; x <= 6; x += 3) {
      for (let z = -6; z <= 8; z += 3.5) {
        anchors.push({ pos: [x, 6.2, z], radius: 0.65, kind: 'wisteria', countBias: 0.7 });
      }
    }
  }

  if (design.layerEnabled.ceiling && design.ceilingId === 'floral-ring-halo') {
    for (const cz of [-2.5, 4.5]) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        anchors.push({ pos: [Math.cos(a) * 2.2, 6.1, cz + Math.sin(a) * 2.2], radius: 0.55 });
      }
    }
  }

  if (design.layerEnabled.floor && design.floorId === 'mirrored-runner') {
    for (let z = -5.5; z <= 9.5; z += 3) {
      anchors.push({ pos: [-1.45, 0.25, z], radius: 0.35, countBias: 0.65 });
      anchors.push({ pos: [1.45, 0.25, z], radius: 0.35, countBias: 0.65 });
    }
  }

  if (design.aisleMarkers === 'floral') {
    for (let z = -5; z <= 9; z += 3.5) {
      anchors.push({ pos: [-1.95, 1.05, z], radius: 0.42 });
      anchors.push({ pos: [1.95, 1.05, z], radius: 0.42 });
    }
  }

  if (design.layerEnabled.seating && design.centrepieces !== 'none') {
    const tables = getTablePositions(design).slice(0, 14);
    for (const t of tables) {
      const cy = design.centrepieces === 'tall' ? 1.48 : 0.96;
      anchors.push({ pos: [t.x, cy, t.z], radius: 0.3, countBias: 0.5 });
    }
  }

  for (const prop of design.placedProps) {
    if (prop.hidden) continue;
    const bp = findPropBlueprint(prop.blueprintId);
    const scaleMult = getPropScaleFactor(prop.scale ?? 'M');
    if (!bp || bp.stemCount <= 0) continue;

    if (bp.kind === 'swing') {
      anchors.push({ pos: [prop.x - 1.1 * scaleMult, 2.3 * scaleMult, prop.z], radius: 0.42 * scaleMult });
      anchors.push({ pos: [prop.x + 1.1 * scaleMult, 2.3 * scaleMult, prop.z], radius: 0.42 * scaleMult });
    } else if (bp.kind === 'photo-arch' || bp.kind === 'arch-gate') {
      anchors.push({ pos: [prop.x, 2.55 * scaleMult, prop.z], radius: 0.5 * scaleMult });
    } else if (bp.kind === 'fountain-tree') {
      anchors.push({ pos: [prop.x, 2.25 * scaleMult, prop.z], radius: 0.62 * scaleMult, countBias: 0.75 });
    } else {
      anchors.push({ pos: [prop.x, 1.15 * scaleMult, prop.z], radius: 0.4 * scaleMult, countBias: 0.65 });
    }
  }

  return anchors;
}

interface RoomLayersProps {
  design: EventDesignState;
  palette: StudioPalette;
  isNightFactor: number;
  qualityTier?: QualityTier;
  selectedPropId: string | null;
  onSelectLayer: (layer: 'ceiling' | 'floor' | 'seating' | 'entrance') => void;
  onSelectProp: (instanceId: string) => void;
  onMoveProp: (instanceId: string, x: number, z: number) => void;
  onDragStateChange: (dragging: boolean) => void;
}

export function RoomLayers({
  design,
  palette,
  isNightFactor,
  qualityTier = 'high',
  selectedPropId,
  onSelectLayer,
  onSelectProp,
  onMoveProp,
  onDragStateChange,
}: RoomLayersProps) {
  const isSoftwareGl = detectSoftwareGl();
  const useReflector = !isSoftwareGl && (qualityTier === 'high' || qualityTier === 'ultra');
  const marbleTex = useMemo(() => getMarbleChequerTexture(), []);
  const persianTex = useMemo(
    () => getPersianRugTexture(palette.deepTone, palette.metalHex),
    [palette.deepTone, palette.metalHex]
  );

  const linenOpt =
    TABLE_LINEN_OPTIONS.find((l) => l.id === design.tableLinen) ?? TABLE_LINEN_OPTIONS[0];
  const linenTex = useMemo(() => getFabricWeaveTexture(linenOpt.hexTint), [linenOpt.hexTint]);
  const fabricNormal = useMemo(() => getFabricNormalMap(), []);
  const gotaNormal = useMemo(() => getGotaSparkleNormalMap(), []);
  const woodTex = useMemo(() => getWoodGrainTexture('sheesham'), []);
  const ceilingSwagGeo = useMemo(() => createDrapedCurtainGeometry(3.8, 20, 8, 0.85, 0), []);

  const sculptBustGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0.02),
      new THREE.Vector2(0.06, 0.14),
      new THREE.Vector2(0.15, 0.25),
      new THREE.Vector2(0.06, 0.34),
      new THREE.Vector2(0.09, 0.46),
      new THREE.Vector2(0.0, 0.52),
    ];
    return new THREE.LatheGeometry(pts, 14);
  }, []);

  // Instanced Fairy-Light Bulbs for ceiling
  const fairyMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const fairyCount = 140;
  useLayoutEffect(() => {
    if (
      !design.layerEnabled.ceiling ||
      (design.ceilingId !== 'fairy-canopy' &&
        design.ceilingId !== 'festoon-bulbs' &&
        design.ceilingId !== 'gota-strands')
    ) {
      return;
    }
    const mesh = fairyMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const rand = mulberry32(912);
    for (let i = 0; i < fairyCount; i++) {
      const u = (i % 14) / 13 - 0.5;
      const v = Math.floor(i / 14) / 9 - 0.5;
      const sag = Math.cos(u * Math.PI) * 0.65;
      dummy.position.set(u * 22, 6.9 - sag + (rand() - 0.5) * 0.2, v * 21);
      dummy.scale.setScalar(design.ceilingId === 'festoon-bulbs' ? 1.7 : 1.0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [design.layerEnabled.ceiling, design.ceilingId]);

  // Instanced Rose Petals on aisle when rose-petal-carpet active
  const petalCarpetRef = useRef<THREE.InstancedMesh | null>(null);
  const petalCount = 220;
  useLayoutEffect(() => {
    if (!design.layerEnabled.floor || design.floorId !== 'rose-petal-carpet') return;
    const mesh = petalCarpetRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const rand = mulberry32(552);
    const col = new THREE.Color();
    for (let i = 0; i < petalCount; i++) {
      dummy.position.set((rand() - 0.5) * 2.5, 0.03, -6.5 + rand() * 19.5);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(1.2 + rand() * 0.6, 0.3, 1 + rand() * 0.6);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(palette.flowerColors[i % palette.flowerColors.length]);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [design.layerEnabled.floor, design.floorId, palette.flowerColors]);

  const tables = useMemo(() => getTablePositions(design), [design]);

  // Dragging handler for placed floor props (snaps to 0.25m floor grid)
  const [draggingId, setDraggingId] = useState<string | null>(null);

  React.useEffect(() => {
    if (!draggingId) return;
    const stopDrag = () => {
      setDraggingId(null);
      onDragStateChange(false);
    };
    window.addEventListener('pointerup', stopDrag);
    return () => window.removeEventListener('pointerup', stopDrag);
  }, [draggingId, onDragStateChange]);

  return (
    <group name="room-layers">
      {/* FLOOR DRAG PLANE (active only while dragging a prop) */}
      {draggingId && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.01, 0]}
          onPointerMove={(e) => {
            e.stopPropagation();
            onMoveProp(draggingId, e.point.x, e.point.z);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            setDraggingId(null);
            onDragStateChange(false);
          }}
        >
          <planeGeometry args={[48, 48]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* 1. FLOOR & AISLE RUNNER */}
      {design.layerEnabled.floor && design.floorId !== 'natural-lawn' && (
        <group
          name="floor-layer"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLayer('floor');
          }}
        >
          {design.floorId === 'glossy-acrylic' && (
            useReflector ? (
              <mesh position={[0, 0.025, 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[2.8, 19]} />
                <MeshReflectorMaterial
                  resolution={qualityTier === 'ultra' ? 512 : 256}
                  blur={[260, 80]}
                  mixBlur={0.9}
                  mixStrength={0.55}
                  mirror={0.42}
                  color="#f2eee4"
                  metalness={0.12}
                  roughness={0.14}
                />
              </mesh>
            ) : (
              <mesh position={[0, 0.015, 2.5]} receiveShadow>
                <boxGeometry args={[2.8, 0.03, 19]} />
                <meshPhysicalMaterial
                  color="#f7f4eb"
                  roughness={0.08}
                  metalness={0.14}
                  clearcoat={isSoftwareGl ? 0 : 1}
                  clearcoatRoughness={0.06}
                />
              </mesh>
            )
          )}
          {design.floorId === 'mirrored-runner' && (
            useReflector ? (
              <mesh position={[0, 0.025, 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[2.6, 19]} />
                <MeshReflectorMaterial
                  resolution={qualityTier === 'ultra' ? 512 : 256}
                  blur={[60, 20]}
                  mixBlur={0.15}
                  mixStrength={0.92}
                  mirror={0.86}
                  color="#dde6f0"
                  metalness={0.88}
                  roughness={0.08}
                />
              </mesh>
            ) : (
              <mesh position={[0, 0.015, 2.5]} receiveShadow>
                <boxGeometry args={[2.6, 0.03, 19]} />
                <meshStandardMaterial color="#e8eef4" metalness={0.92} roughness={0.07} />
              </mesh>
            )
          )}
          {design.floorId === 'persian-rug' && (
            <mesh position={[0, 0.015, 2.5]} receiveShadow>
              <boxGeometry args={[2.8, 0.03, 19]} />
              <meshStandardMaterial map={persianTex} normalMap={fabricNormal} roughness={0.92} />
            </mesh>
          )}
          {design.floorId === 'marble-chequer' && (
            useReflector ? (
              <mesh position={[0, 0.02, 2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[14, 20]} />
                <MeshReflectorMaterial
                  resolution={qualityTier === 'ultra' ? 512 : 256}
                  blur={[320, 120]}
                  mixBlur={1.0}
                  mixStrength={0.35}
                  mirror={0.28}
                  map={marbleTex}
                  roughness={0.22}
                  metalness={0.06}
                />
              </mesh>
            ) : (
              <mesh position={[0, 0.012, 2.5]} receiveShadow>
                <boxGeometry args={[14, 0.025, 20]} />
                <meshStandardMaterial map={marbleTex} roughness={0.18} metalness={0.08} />
              </mesh>
            )
          )}
          {design.floorId === 'rose-petal-carpet' && (
            <group>
              <mesh position={[0, 0.01, 2.5]} receiveShadow>
                <boxGeometry args={[2.6, 0.02, 19.5]} />
                <meshStandardMaterial color={palette.flowerColors[1] ?? '#ebc8c1'} roughness={0.9} />
              </mesh>
              <instancedMesh ref={petalCarpetRef} args={[undefined, undefined, petalCount]}>
                <dodecahedronGeometry args={[0.09, 0]} />
                <meshStandardMaterial roughness={0.75} />
              </instancedMesh>
            </group>
          )}
          {design.floorId === 'led-dancefloor' && (
            <group>
              <mesh position={[0, 0.02, 1.8]} receiveShadow>
                <boxGeometry args={[6.4, 0.03, 12.5]} />
                <meshStandardMaterial
                  color="#1a1c22"
                  emissive={palette.metalHex}
                  emissiveIntensity={0.22 + isNightFactor * 0.48}
                  roughness={0.14}
                  metalness={0.45}
                />
              </mesh>
              <mesh position={[0, 0.038, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.65, 1.75, 48]} />
                <meshStandardMaterial
                  color="#fff5dc"
                  emissive="#ffcf74"
                  emissiveIntensity={0.8 + isNightFactor * 1.4}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* 2. CEILINGS (9 Styles) */}
      {design.layerEnabled.ceiling && design.ceilingId !== 'open-sky' && (
        <group
          name="ceiling-layer"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLayer('ceiling');
          }}
        >
          {(design.ceilingId === 'fairy-canopy' ||
            design.ceilingId === 'festoon-bulbs' ||
            design.ceilingId === 'gota-strands') && (
            <group>
              <instancedMesh ref={fairyMeshRef} args={[undefined, undefined, fairyCount]}>
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshStandardMaterial
                  color={design.ceilingId === 'gota-strands' ? '#f4bd33' : '#fff3d6'}
                  normalMap={design.ceilingId === 'gota-strands' ? gotaNormal : undefined}
                  emissive="#ffca74"
                  emissiveIntensity={0.9 + isNightFactor * 2.2}
                />
              </instancedMesh>
            </group>
          )}

          {design.ceilingId === 'crystal-chandeliers' && (
            <group>
              {[
                [-5, -2],
                [5, -2],
                [0, 3.5],
                [-5, 8],
                [5, 8],
              ].map(([cx, cz], idx) => (
                <group key={`chand-${idx}`} position={[cx, 6.4, cz]}>
                  <mesh position={[0, 1.1, 0]}>
                    <cylinderGeometry args={[0.025, 0.025, 2.2, 6]} />
                    <meshStandardMaterial color={palette.metalHex} metalness={0.9} roughness={0.22} />
                  </mesh>
                  <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.88, 0.04, 8, 28]} />
                    <meshStandardMaterial
                      color={palette.metalHex}
                      metalness={0.86}
                      roughness={0.22}
                      emissive="#ffca74"
                      emissiveIntensity={0.22 + isNightFactor * 0.45}
                    />
                  </mesh>
                  <mesh position={[0, -0.22, 0]}>
                    <cylinderGeometry args={[0.82, 0.54, 0.5, 16, 1, true]} />
                    <meshPhysicalMaterial
                      color="#f7f4ec"
                      roughness={0.1}
                      metalness={0.18}
                      ior={2.0}
                      transmission={isSoftwareGl ? 0 : 0.42}
                      transparent
                      opacity={0.72}
                      emissive="#ffe2a8"
                      emissiveIntensity={0.25 + isNightFactor * 0.65}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh position={[0, -0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.48, 0.032, 8, 24]} />
                    <meshStandardMaterial
                      color={palette.metalHex}
                      metalness={0.88}
                      roughness={0.2}
                      emissive="#ffd68a"
                      emissiveIntensity={0.28 + isNightFactor * 0.5}
                    />
                  </mesh>
                  <mesh position={[0, -0.78, 0]}>
                    <octahedronGeometry args={[0.16, 0]} />
                    <meshStandardMaterial
                      color="#fff9eb"
                      emissive="#ffdb99"
                      emissiveIntensity={0.55 + isNightFactor * 0.75}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {design.ceilingId === 'draped-silk' && (
            <group position={[0, 7.35, 1]}>
              {[-6, -2, 2, 6].map((dx, i) => (
                <mesh
                  key={`silk-swag-${i}`}
                  geometry={ceilingSwagGeo}
                  position={[dx, 0, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <meshPhysicalMaterial
                    color={palette.linen}
                    normalMap={fabricNormal}
                    roughness={0.72}
                    sheen={isSoftwareGl ? 0 : 0.65}
                    transmission={isSoftwareGl ? 0 : 0.14}
                    thickness={0.1}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              ))}
            </group>
          )}

          {design.ceilingId === 'hanging-lanterns' && (
            <InstancedHangingLanterns metalHex={palette.metalHex} isNightFactor={isNightFactor} />
          )}

          {design.ceilingId === 'ribbon-canopy' && (
            <InstancedRibbonCanopy flowerColors={palette.flowerColors} />
          )}

          {design.ceilingId === 'floral-ring-halo' && (
            <group>
              {[-2.5, 4.5].map((cz, idx) => (
                <group key={`halo-${idx}`} position={[0, 6.2, cz]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[2.25, 0.08, 10, 42]} />
                    <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
                  </mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
                    <torusGeometry args={[1.35, 0.06, 8, 32]} />
                    <meshStandardMaterial
                      color={palette.metalHex}
                      metalness={0.86}
                      emissive="#ffd68a"
                      emissiveIntensity={0.35 + isNightFactor * 0.9}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {design.ceilingId === 'mirror-disco-cluster' && (
            <group>
              {[
                [0, 6.1, 1.5, 0.65],
                [-2.2, 6.5, 0.5, 0.42],
                [2.2, 6.4, 2.5, 0.42],
                [-1.4, 5.9, 3.6, 0.35],
                [1.5, 6.0, -0.8, 0.35],
              ].map(([dx, dy, dz, r], idx) => (
                <group key={`disco-${idx}`} position={[dx, dy, dz]}>
                  <mesh position={[0, 0.9, 0]}>
                    <cylinderGeometry args={[0.012, 0.012, 1.8, 4]} />
                    <meshStandardMaterial color={palette.metalHex} metalness={0.8} />
                  </mesh>
                  <mesh>
                    <icosahedronGeometry args={[r, 1]} />
                    <meshStandardMaterial
                      color="#f0f4f8"
                      metalness={0.96}
                      roughness={0.08}
                      emissive="#ffefc4"
                      emissiveIntensity={0.18 + isNightFactor * 0.45}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}
        </group>
      )}

      {/* 3. INSTANCED GUEST TABLES, CHAIR STYLES & CENTREPIECES */}
      {design.layerEnabled.seating && tables.length > 0 && (
        <group
          name="seating-layer"
          onClick={(e) => {
            e.stopPropagation();
            onSelectLayer('seating');
          }}
        >
          <InstancedSeatingCluster
            tables={tables}
            design={design}
            palette={palette}
            linenTex={linenTex}
            linenTint={linenOpt.hexTint}
            woodTex={woodTex}
            sculptBustGeo={sculptBustGeo}
            qualityTier={qualityTier}
            isSoftwareGl={isSoftwareGl}
          />
        </group>
      )}

      {/* 4. INSTANCED AISLE MARKERS */}
      {design.aisleMarkers !== 'none' && (
        <InstancedAisleMarkers
          markerType={design.aisleMarkers}
          candlelight={design.candlelight}
          palette={palette}
          isNightFactor={isNightFactor}
        />
      )}

      {/* 5. ENTRANCE STRUCTURES (7 types) */}
      {design.layerEnabled.entrance && (
        <group
          name="entrance-layer"
          position={[0, 0, 12.2]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectLayer('entrance');
          }}
        >
          {(design.entranceId === 'floral-arch' ||
            design.entranceId === 'floral-tunnel' ||
            design.entranceId === 'fairy-walkway') && (
            <group>
              {Array.from({ length: design.entranceId === 'floral-arch' ? 1 : 4 }).map((_, i) => (
                <group key={`en-rib-${i}`} position={[0, 0, -i * 1.4]}>
                  {[-2.1, 2.1].map((px) => (
                    <mesh key={`enp-${px}`} position={[px, 1.65, 0]} castShadow>
                      <cylinderGeometry args={[0.1, 0.12, 3.3, 10]} />
                      <meshStandardMaterial color={palette.metalHex} metalness={0.8} roughness={0.26} />
                    </mesh>
                  ))}
                  <mesh position={[0, 3.3, 0]}>
                    <torusGeometry args={[2.1, 0.1, 8, 28, Math.PI]} />
                    <meshStandardMaterial
                      color={palette.metalHex}
                      metalness={0.75}
                      emissive={design.entranceId === 'fairy-walkway' ? '#ffcb74' : '#000000'}
                      emissiveIntensity={
                        design.entranceId === 'fairy-walkway' ? 0.8 + isNightFactor * 1.6 : 0
                      }
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {design.entranceId === 'mirror-welcome' && (
            <group>
              <mesh position={[0, 1.15, 0]} rotation={[-0.12, 0, 0]} castShadow>
                <boxGeometry args={[1.3, 2.1, 0.08]} />
                <meshStandardMaterial color="#e9eef2" metalness={0.92} roughness={0.08} />
              </mesh>
              <mesh position={[0, 1.15, -0.05]} rotation={[-0.12, 0, 0]}>
                <boxGeometry args={[1.42, 2.22, 0.06]} />
                <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          )}

          {design.entranceId === 'pearl-drape' && (
            <group>
              {[-2.2, 2.2].map((px) => (
                <mesh key={`pd-${px}`} position={[px, 1.8, 0]} castShadow>
                  <cylinderGeometry args={[0.12, 0.15, 3.6, 10]} />
                  <meshStandardMaterial color={palette.linen} roughness={0.58} />
                </mesh>
              ))}
              <mesh position={[0, 3.55, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.08, 0.08, 4.6, 10]} />
                <meshStandardMaterial color={palette.metalHex} metalness={0.82} />
              </mesh>
            </group>
          )}

          {design.entranceId === 'satin-welcome' && (
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.6, 0.9, 0.9]} />
              <meshPhysicalMaterial color={linenOpt.hexTint} roughness={0.58} sheen={isSoftwareGl ? 0 : 0.7} />
            </mesh>
          )}

          {design.entranceId === 'balloon-arch' && (
            <group>
              {Array.from({ length: 11 }).map((_, bi) => {
                const a = (bi / 10) * Math.PI;
                return (
                  <mesh key={`bl-${bi}`} position={[Math.cos(a) * 2.2, 1.2 + Math.sin(a) * 2.1, 0]}>
                    <sphereGeometry args={[0.36 + (bi % 2) * 0.12, 12, 10]} />
                    <meshStandardMaterial
                      color={palette.flowerColors[bi % palette.flowerColors.length]}
                      roughness={0.35}
                    />
                  </mesh>
                );
              })}
            </group>
          )}

          {design.entranceId === 'brass-jaali-gate' && (
            <group>
              {[-2.1, 2.1].map((px) => (
                <mesh key={`jg-${px}`} position={[px, 1.85, 0]} castShadow>
                  <boxGeometry args={[0.42, 3.7, 0.34]} />
                  <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
                </mesh>
              ))}
              <mesh position={[0, 3.65, 0]} castShadow>
                <torusGeometry args={[2.1, 0.16, 8, 28, Math.PI]} />
                <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
              </mesh>
            </group>
          )}

          {design.entranceId === 'gobo-red-carpet' && (
            <group>
              <mesh position={[0, 0.02, -1.5]} receiveShadow>
                <boxGeometry args={[2.5, 0.03, 5.2]} />
                <meshStandardMaterial color={palette.deepTone} roughness={0.82} />
              </mesh>
              {[-1.4, 1.4].map((sx) =>
                [0, -2.5].map((sz) => (
                  <mesh key={`stan-${sx}-${sz}`} position={[sx, 0.5, sz]} castShadow>
                    <cylinderGeometry args={[0.04, 0.14, 1.0, 10]} />
                    <meshStandardMaterial color={palette.metalHex} metalness={0.88} />
                  </mesh>
                ))
              )}
            </group>
          )}
        </group>
      )}

      {/* 6. INTERACTIVE DRAGGABLE PLACED PROPS (150-Item Library) */}
      {design.placedProps.map((prop) => {
        const selected = selectedPropId === prop.instanceId;
        return (
          <PlacedPropMesh
            key={prop.instanceId}
            prop={prop}
            palette={palette}
            isNightFactor={isNightFactor}
            selected={selected}
            onPointerDown={() => {
              onSelectProp(prop.instanceId);
              if (!prop.locked) {
                setDraggingId(prop.instanceId);
                onDragStateChange(true);
              }
            }}
          />
        );
      })}
    </group>
  );
}

function InstancedHangingLanterns({
  metalHex,
  isNightFactor,
}: {
  metalHex: string;
  isNightFactor: number;
}) {
  const cableRef = useRef<THREE.InstancedMesh | null>(null);
  const bodyRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 12;

  useLayoutEffect(() => {
    const cMesh = cableRef.current;
    const bMesh = bodyRef.current;
    if (!cMesh || !bMesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const lx = ((i % 4) - 1.5) * 4.2;
      const lz = Math.floor(i / 4) * 5.2 - 3;
      const ly = 5.4 + (i % 3) * 0.55;
      dummy.position.set(lx, ly + 0.8, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
    }
    cMesh.instanceMatrix.needsUpdate = true;
    bMesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh ref={cableRef} args={[undefined, undefined, count]}>
        <cylinderGeometry args={[0.015, 0.015, 1.6, 4]} />
        <meshStandardMaterial color={metalHex} metalness={0.8} />
      </instancedMesh>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, count]}>
        <cylinderGeometry args={[0.24, 0.18, 0.52, 6]} />
        <meshStandardMaterial
          color={metalHex}
          metalness={0.82}
          roughness={0.25}
          emissive="#ffba5c"
          emissiveIntensity={0.6 + isNightFactor * 1.4}
        />
      </instancedMesh>
    </group>
  );
}

function InstancedRibbonCanopy({ flowerColors }: { flowerColors: readonly string[] }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 16;

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      dummy.position.set(-7.5 + i * 1, 6.8 + (i % 3) * 0.18, 1);
      dummy.rotation.set(0.04, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(flowerColors[i % flowerColors.length]);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [flowerColors]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[0.22, 0.02, 22]} />
      <meshStandardMaterial roughness={0.42} />
    </instancedMesh>
  );
}

function InstancedAisleMarkers({
  markerType,
  candlelight,
  palette,
  isNightFactor,
}: {
  markerType: Exclude<EventDesignState['aisleMarkers'], 'none'>;
  candlelight: boolean;
  palette: StudioPalette;
  isNightFactor: number;
}) {
  const bodyRef = useRef<THREE.InstancedMesh | null>(null);
  const bulbRef = useRef<THREE.InstancedMesh | null>(null);
  const coords = useMemo(() => {
    const out: Array<[number, number]> = [];
    for (const az of [-5, -1.5, 2, 5.5, 9]) {
      out.push([-1.95, az], [1.95, az]);
    }
    return out;
  }, []);

  useLayoutEffect(() => {
    const bMesh = bodyRef.current;
    if (!bMesh) return;
    const dummy = new THREE.Object3D();
    const gMesh = bulbRef.current;
    coords.forEach(([ax, az], idx) => {
      const yBody = markerType === 'lantern' ? 0.25 : markerType === 'candelabra' ? 0.6 : 0.45;
      dummy.position.set(ax, yBody, az);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bMesh.setMatrixAt(idx, dummy.matrix);

      if (gMesh && candlelight && (markerType === 'lantern' || markerType === 'candelabra')) {
        dummy.position.set(ax, markerType === 'lantern' ? 0.28 : 1.26, az);
        dummy.updateMatrix();
        gMesh.setMatrixAt(idx, dummy.matrix);
      }
    });
    bMesh.instanceMatrix.needsUpdate = true;
    if (gMesh) gMesh.instanceMatrix.needsUpdate = true;
  }, [coords, markerType, candlelight]);

  return (
    <group name="aisle-markers">
      {markerType === 'lantern' && (
        <instancedMesh ref={bodyRef} args={[undefined, undefined, coords.length]} castShadow>
          <boxGeometry args={[0.26, 0.5, 0.26]} />
          <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.25} />
        </instancedMesh>
      )}
      {markerType === 'candelabra' && (
        <instancedMesh ref={bodyRef} args={[undefined, undefined, coords.length]} castShadow>
          <cylinderGeometry args={[0.04, 0.14, 1.2, 8]} />
          <meshStandardMaterial color={palette.metalHex} metalness={0.88} roughness={0.2} />
        </instancedMesh>
      )}
      {markerType === 'floral' && (
        <instancedMesh ref={bodyRef} args={[undefined, undefined, coords.length]} castShadow>
          <cylinderGeometry args={[0.22, 0.15, 0.9, 10]} />
          <meshStandardMaterial color={palette.linen} roughness={0.45} />
        </instancedMesh>
      )}
      {candlelight && (markerType === 'lantern' || markerType === 'candelabra') && (
        <instancedMesh ref={bulbRef} args={[undefined, undefined, coords.length]}>
          <sphereGeometry args={[markerType === 'lantern' ? 0.06 : 0.05, 6, 6]} />
          <meshStandardMaterial
            color="#ffe8b0"
            emissive="#ffae42"
            emissiveIntensity={1.5 + isNightFactor * 1.8}
          />
        </instancedMesh>
      )}
    </group>
  );
}

function InstancedSeatingCluster({
  tables,
  design,
  palette,
  linenTex,
  linenTint,
  woodTex,
  sculptBustGeo,
  qualityTier,
  isSoftwareGl,
}: {
  tables: ReadonlyArray<{ x: number; z: number; isBanquet: boolean }>;
  design: EventDesignState;
  palette: StudioPalette;
  linenTex: THREE.Texture;
  linenTint: string;
  woodTex: THREE.Texture;
  sculptBustGeo: THREE.BufferGeometry;
  qualityTier: QualityTier;
  isSoftwareGl: boolean;
}) {
  const isLounge = design.seatingId === 'majlis-lounge' || design.seatingId === 'haveli-daybeds';
  const isBanquet = Boolean(tables[0]?.isBanquet);
  const tCount = tables.length;

  const topRef = useRef<THREE.InstancedMesh | null>(null);
  const baseRef = useRef<THREE.InstancedMesh | null>(null);
  const bolsterRef = useRef<THREE.InstancedMesh | null>(null);
  const coffeeRef = useRef<THREE.InstancedMesh | null>(null);
  const chairSeatRef = useRef<THREE.InstancedMesh | null>(null);
  const chairBackRef = useRef<THREE.InstancedMesh | null>(null);
  const chairTrimRef = useRef<THREE.InstancedMesh | null>(null);
  const centrepieceRef = useRef<THREE.InstancedMesh | null>(null);
  const candleStickRef = useRef<THREE.InstancedMesh | null>(null);

  const chairsPerTable = isLounge ? 0 : 4;
  const chairCount = tCount * chairsPerTable;

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const tMesh = topRef.current;
    const bMesh = baseRef.current;
    const bolMesh = bolsterRef.current;
    const cofMesh = coffeeRef.current;
    const csMesh = chairSeatRef.current;
    const cbMesh = chairBackRef.current;
    const ctMesh = chairTrimRef.current;
    const cpMesh = centrepieceRef.current;
    const caMesh = candleStickRef.current;

    let chairIdx = 0;
    tables.forEach((t, idx) => {
      if (isLounge) {
        if (bMesh) {
          dummy.position.set(t.x, 0.12, t.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bMesh.setMatrixAt(idx, dummy.matrix);
        }
        if (tMesh) {
          dummy.position.set(t.x, 0.34, t.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          tMesh.setMatrixAt(idx, dummy.matrix);
        }
        if (bolMesh) {
          [-0.82, 0.82].forEach((bx, bi) => {
            dummy.position.set(t.x + bx, 0.52, t.z);
            dummy.rotation.set(Math.PI / 2, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            bolMesh.setMatrixAt(idx * 2 + bi, dummy.matrix);
          });
        }
        if (cofMesh) {
          dummy.position.set(t.x, 0.48, t.z + 0.95);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          cofMesh.setMatrixAt(idx, dummy.matrix);
        }
      } else {
        if (tMesh) {
          dummy.position.set(t.x, 0.74, t.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          tMesh.setMatrixAt(idx, dummy.matrix);
        }
        if (bMesh) {
          dummy.position.set(t.x, 0.37, t.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bMesh.setMatrixAt(idx, dummy.matrix);
        }

        const chairPositions: Array<[number, number, number]> = t.isBanquet
          ? [
              [-0.85, -0.82, 0],
              [-0.85, 0.82, Math.PI],
              [0.85, -0.82, 0],
              [0.85, 0.82, Math.PI],
            ]
          : [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((ang) => [
              Math.cos(ang) * 1.18,
              Math.sin(ang) * 1.18,
              -ang + Math.PI / 2,
            ]);

        chairPositions.forEach(([cx, cz, rotY]) => {
          const sinR = Math.sin(rotY);
          const cosR = Math.cos(rotY);
          if (csMesh) {
            dummy.position.set(t.x + cx, 0.24, t.z + cz);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            csMesh.setMatrixAt(chairIdx, dummy.matrix);
          }
          if (cbMesh) {
            dummy.position.set(t.x + cx - sinR * 0.16, 0.64, t.z + cz - cosR * 0.16);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            cbMesh.setMatrixAt(chairIdx, dummy.matrix);
          }
          if (ctMesh) {
            dummy.position.set(t.x + cx, 0.48, t.z + cz);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            ctMesh.setMatrixAt(chairIdx, dummy.matrix);
          }
          chairIdx++;
        });
      }

      if (cpMesh) {
        const cy =
          design.centrepieces === 'tall'
            ? 1.1
            : design.centrepieces === 'candelabra'
              ? 1.06
              : 0.78;
        dummy.position.set(t.x, cy, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        cpMesh.setMatrixAt(idx, dummy.matrix);
      }

      if (caMesh && design.candlelight) {
        dummy.position.set(t.x + 0.35, 0.84, t.z + 0.25);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        caMesh.setMatrixAt(idx, dummy.matrix);
      }
    });

    [tMesh, bMesh, bolMesh, cofMesh, csMesh, cbMesh, ctMesh, cpMesh, caMesh].forEach((m) => {
      if (m) m.instanceMatrix.needsUpdate = true;
    });
  }, [tables, isLounge, design.centrepieces, design.candlelight]);

  const chairColor =
    design.chairStyle === 'chiavari-gold'
      ? palette.metalHex
      : design.chairStyle === 'ghost-acrylic'
        ? '#e8edf2'
        : design.chairStyle === 'velvet-dining'
          ? palette.deepTone
          : '#7d5a3f';
  const chairMetal =
    design.chairStyle === 'chiavari-gold' ? 0.85 : design.chairStyle === 'ghost-acrylic' ? 0.2 : 0.06;
  const chairRough = design.chairStyle === 'ghost-acrylic' ? 0.1 : 0.55;
  const chairTrans = design.chairStyle === 'ghost-acrylic';
  const chairOpacity = chairTrans ? 0.45 : 1;

  // Cap live shader flames to keep mobile GPU & draw-call count minimal
  const maxFlames = qualityTier === 'low' ? 2 : qualityTier === 'medium' ? 4 : 8;
  const flameTables = design.candlelight ? tables.slice(0, maxFlames) : [];

  return (
    <group>
      {isLounge ? (
        <>
          <instancedMesh ref={baseRef} args={[undefined, undefined, tCount]} castShadow receiveShadow>
            <boxGeometry args={[2.16, 0.24, 1.36]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.62} roughness={0.34} />
          </instancedMesh>
          <instancedMesh ref={topRef} args={[undefined, undefined, tCount]} castShadow receiveShadow>
            <boxGeometry args={[2.06, 0.22, 1.26]} />
            <meshStandardMaterial color={palette.deepTone} roughness={0.76} />
          </instancedMesh>
          <instancedMesh ref={bolsterRef} args={[undefined, undefined, tCount * 2]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.96, 10]} />
            <meshStandardMaterial color={linenTint} roughness={0.65} />
          </instancedMesh>
          <instancedMesh ref={coffeeRef} args={[undefined, undefined, tCount]} castShadow>
            <cylinderGeometry args={[0.45, 0.4, 0.36, 14]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.22} />
          </instancedMesh>
        </>
      ) : isBanquet ? (
        <>
          <instancedMesh ref={topRef} args={[undefined, undefined, tCount]} castShadow receiveShadow>
            <boxGeometry args={[2.76, 0.08, 1.16]} />
            <meshStandardMaterial
              map={linenTex}
              color={design.seatingId === 'royal-mirror-banquets' ? '#eef2f6' : linenTint}
              metalness={design.seatingId === 'royal-mirror-banquets' ? 0.85 : 0.05}
              roughness={design.seatingId === 'royal-mirror-banquets' ? 0.12 : 0.65}
            />
          </instancedMesh>
          <instancedMesh ref={baseRef} args={[undefined, undefined, tCount]} castShadow receiveShadow>
            <boxGeometry args={[2.56, 0.68, 0.98]} />
            <meshStandardMaterial map={linenTex} color={linenTint} roughness={0.78} />
          </instancedMesh>
        </>
      ) : (
        <>
          <instancedMesh ref={topRef} args={[undefined, undefined, tCount]} castShadow receiveShadow>
            <cylinderGeometry args={[0.98, 0.98, 0.07, 20]} />
            <meshPhysicalMaterial
              map={linenTex}
              color={linenTint}
              roughness={0.7}
              sheen={isSoftwareGl ? 0 : 0.45}
            />
          </instancedMesh>
          <instancedMesh ref={baseRef} args={[undefined, undefined, tCount]} castShadow receiveShadow>
            <cylinderGeometry args={[0.88, 0.94, 0.7, 20]} />
            <meshStandardMaterial map={linenTex} color={linenTint} roughness={0.82} />
          </instancedMesh>
        </>
      )}

      {chairCount > 0 && (
        <>
          <instancedMesh ref={chairSeatRef} args={[undefined, undefined, chairCount]} castShadow>
            <boxGeometry args={[0.38, 0.46, 0.38]} />
            <meshStandardMaterial
              map={design.chairStyle === 'crossback-timber' ? woodTex : undefined}
              color={chairColor}
              metalness={chairMetal}
              roughness={chairRough}
              transparent={chairTrans}
              opacity={chairOpacity}
            />
          </instancedMesh>
          <instancedMesh ref={chairBackRef} args={[undefined, undefined, chairCount]} castShadow>
            <boxGeometry args={[0.38, 0.46, 0.06]} />
            <meshStandardMaterial
              map={design.chairStyle === 'crossback-timber' ? woodTex : undefined}
              color={chairColor}
              metalness={chairMetal}
              roughness={chairRough}
              transparent={chairTrans}
              opacity={chairOpacity}
            />
          </instancedMesh>
          {design.chairStyle === 'velvet-dining' && (
            <instancedMesh ref={chairTrimRef} args={[undefined, undefined, chairCount]}>
              <boxGeometry args={[0.4, 0.04, 0.4]} />
              <meshStandardMaterial color={palette.metalHex} metalness={0.82} roughness={0.24} />
            </instancedMesh>
          )}
        </>
      )}

      {design.centrepieces === 'tall' && (
        <instancedMesh ref={centrepieceRef} args={[undefined, undefined, tCount]} castShadow>
          <cylinderGeometry args={[0.04, 0.08, 0.72, 10]} />
          <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.2} />
        </instancedMesh>
      )}
      {design.centrepieces === 'busts' && (
        <instancedMesh
          ref={centrepieceRef}
          args={[sculptBustGeo, undefined, tCount]}
          castShadow
        >
          <meshStandardMaterial color="#f2ece0" roughness={0.48} metalness={0.05} />
        </instancedMesh>
      )}
      {design.centrepieces === 'candelabra' && (
        <instancedMesh ref={centrepieceRef} args={[undefined, undefined, tCount]} castShadow>
          <cylinderGeometry args={[0.03, 0.1, 0.56, 8]} />
          <meshStandardMaterial color={palette.metalHex} metalness={0.88} roughness={0.2} />
        </instancedMesh>
      )}

      {design.candlelight && (
        <instancedMesh ref={candleStickRef} args={[undefined, undefined, tCount]}>
          <cylinderGeometry args={[0.025, 0.03, 0.16, 8]} />
          <meshPhysicalMaterial
            color="#fff6e0"
            roughness={0.38}
            transmission={isSoftwareGl ? 0 : 0.28}
            thickness={0.12}
            attenuationColor="#ffb45c"
            attenuationDistance={0.25}
          />
        </instancedMesh>
      )}

      {flameTables.map((t, idx) => (
        <React.Fragment key={`flame-${idx}`}>
          {design.centrepieces === 'candelabra' && (
            <CandleFlame position={[t.x, 1.42, t.z]} scale={0.95} phase={idx * 0.9} />
          )}
          <CandleFlame position={[t.x + 0.35, 0.96, t.z + 0.25]} scale={0.8} phase={idx * 1.3} />
        </React.Fragment>
      ))}
    </group>
  );
}
