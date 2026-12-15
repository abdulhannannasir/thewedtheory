'use client';

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { EventDesignState, StudioPalette } from '../../../lib/studio/catalogue';
import type { FloralAnchor } from './InstancedBotanicals';
import {
  createDrapedCurtainGeometry,
  detectSoftwareGl,
  getFabricNormalMap,
  getFabricWeaveTexture,
  getGotaSparkleNormalMap,
  getMetalRoughnessMap,
} from './proceduralTextures';

interface StageStructuresProps {
  design: EventDesignState;
  palette: StudioPalette;
  isNightFactor: number;
  onSelectStage?: () => void;
  selected?: boolean;
}

export function getStageFloralAnchors(design: EventDesignState): FloralAnchor[] {
  if (!design.layerEnabled.stage) return [];
  const z = -9.6;

  switch (design.stageId) {
    case 'white-rose-wall': {
      const anchors: FloralAnchor[] = [];
      for (let x = -4.2; x <= 4.2; x += 1.4) {
        for (let y = 1.1; y <= 4.2; y += 1.05) {
          anchors.push({ pos: [x, y, z + 0.35], radius: 0.72, kind: 'rose' });
        }
      }
      return anchors;
    }
    case 'marigold-jhoola': {
      const anchors: FloralAnchor[] = [];
      for (let x = -3.4; x <= 3.4; x += 0.85) {
        anchors.push({ pos: [x, 3.4, z + 0.1], radius: 0.55, kind: 'marigold' });
        anchors.push({ pos: [x, 2.1, z - 0.15], radius: 0.45, kind: 'marigold' });
      }
      anchors.push({ pos: [-2.8, 0.9, z + 0.8], radius: 0.6, kind: 'marigold' });
      anchors.push({ pos: [2.8, 0.9, z + 0.8], radius: 0.6, kind: 'marigold' });
      return anchors;
    }
    case 'floral-moon-gate': {
      const anchors: FloralAnchor[] = [];
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 1.45 - Math.PI * 0.25;
        anchors.push({
          pos: [Math.cos(a) * 2.85, 2.75 + Math.sin(a) * 2.45, z + 0.25],
          radius: 0.58,
          countBias: 1.1,
        });
      }
      return anchors;
    }
    case 'floral-pillar-garden': {
      return [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((x, idx) => ({
        pos: [x, 1.9 + (idx % 3) * 0.75, z + 0.35] as [number, number, number],
        radius: 0.68,
        countBias: 1.25,
      }));
    }
    case 'garlanded-mandap': {
      const anchors: FloralAnchor[] = [];
      for (const x of [-3.4, 3.4]) {
        for (const pz of [z - 1.4, z + 1.4]) {
          anchors.push({ pos: [x, 3.85, pz], radius: 0.65 });
          anchors.push({ pos: [x, 2.3, pz], radius: 0.42 });
        }
      }
      for (let x = -3.0; x <= 3.0; x += 1.2) {
        anchors.push({ pos: [x, 4.15, z + 1.45], radius: 0.52 });
      }
      return anchors;
    }
    case 'mirrored-tunnel': {
      return [
        { pos: [-3.4, 1.1, z + 0.9], radius: 0.6 },
        { pos: [3.4, 1.1, z + 0.9], radius: 0.6 },
        { pos: [-2.2, 4.2, z + 0.1], radius: 0.55 },
        { pos: [2.2, 4.2, z + 0.1], radius: 0.55 },
      ];
    }
    case 'led-video-wall': {
      return [
        { pos: [-4.2, 0.9, z + 0.85], radius: 0.72 },
        { pos: [-2.4, 0.85, z + 1.05], radius: 0.6 },
        { pos: [2.4, 0.85, z + 1.05], radius: 0.6 },
        { pos: [4.2, 0.9, z + 0.85], radius: 0.72 },
      ];
    }
    case 'qawwali-takt': {
      return [
        { pos: [-3.6, 1.05, z + 0.85], radius: 0.65, kind: 'marigold' },
        { pos: [3.6, 1.05, z + 0.85], radius: 0.65, kind: 'marigold' },
        { pos: [0, 3.6, z - 0.6], radius: 0.6, kind: 'rose' },
      ];
    }
    default:
      return [
        { pos: [-3.6, 1.1, z + 0.85], radius: 0.68 },
        { pos: [-1.8, 3.9, z + 0.25], radius: 0.55 },
        { pos: [0, 4.4, z + 0.2], radius: 0.62 },
        { pos: [1.8, 3.9, z + 0.25], radius: 0.55 },
        { pos: [3.6, 1.1, z + 0.85], radius: 0.68 },
      ];
  }
}

export function StageStructures({
  design,
  palette,
  isNightFactor,
  onSelectStage,
  selected,
}: StageStructuresProps) {
  const isSoftwareGl = detectSoftwareGl();
  const groupRef = useRef<THREE.Group | null>(null);
  const fabricTex = useMemo(() => getFabricWeaveTexture(palette.linen), [palette.linen]);
  const fabricNormal = useMemo(() => getFabricNormalMap(), []);
  const metalRough = useMemo(() => getMetalRoughnessMap(), []);
  const gotaNormal = useMemo(() => getGotaSparkleNormalMap(), []);
  const stageCurtainGeo = useMemo(() => createDrapedCurtainGeometry(2.2, 4.6, 7, 0.24, 0.26), []);
  const swagCurtainGeo = useMemo(() => createDrapedCurtainGeometry(4.4, 4.3, 10, 0.34, 0.18), []);

  // Smooth spring pop-in when switching stages
  const animScaleRef = useRef(0.92);
  const lastStageKey = useRef(`${design.stageId}-${design.coupleSeating}`);
  if (lastStageKey.current !== `${design.stageId}-${design.coupleSeating}`) {
    lastStageKey.current = `${design.stageId}-${design.coupleSeating}`;
    animScaleRef.current = 0.92;
  }

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      animScaleRef.current = 1;
      groupRef.current.scale.setScalar(1);
      return;
    }
    if (animScaleRef.current < 0.998) {
      animScaleRef.current = THREE.MathUtils.damp(animScaleRef.current, 1, 9, delta);
      groupRef.current.scale.setScalar(animScaleRef.current);
      state.invalidate();
    } else {
      groupRef.current.scale.setScalar(1);
    }
  });

  if (!design.layerEnabled.stage) return null;

  const z = -9.6;
  const plinthColor = design.floorId === 'glossy-acrylic' ? '#f6f2e9' : palette.linen;

  return (
    <group
      ref={groupRef}
      name="stage-layer"
      position={[0, 0, 0]}
      onClick={(e) => {
        if (onSelectStage) {
          e.stopPropagation();
          onSelectStage();
        }
      }}
    >
      {/* 11m x 5m Stepped Stage Plinth & Skirting */}
      <mesh position={[0, 0.28, z]} receiveShadow castShadow>
        <boxGeometry args={[11, 0.56, 5]} />
        <meshStandardMaterial
          color={plinthColor}
          roughness={design.floorId === 'glossy-acrylic' ? 0.14 : 0.62}
          metalness={design.floorId === 'glossy-acrylic' ? 0.18 : 0.05}
        />
      </mesh>
      {/* Brass/Gold Trim Molding around Stage */}
      <mesh position={[0, 0.57, z + 2.48]}>
        <boxGeometry args={[11.04, 0.05, 0.08]} />
        <meshStandardMaterial color={palette.metalHex} metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Stepped Entry Stair */}
      <mesh position={[0, 0.14, z + 2.8]} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.28, 0.7]} />
        <meshStandardMaterial color={plinthColor} roughness={0.48} />
      </mesh>

      {/* Gold Selection Outline Ring when stage is selected */}
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, z]}>
          <ringGeometry args={[5.8, 6.0, 48]} />
          <meshBasicMaterial color="#c9a45c" />
        </mesh>
      )}

      {/* Optional Silk/Chiffon Backdrop Drapery (pleated catenary geometry + sheen + translucency) */}
      {design.backdropFabric && (
        <group position={[0, 2.8, z - 1.9]}>
          {[-4.2, -2.1, 0, 2.1, 4.2].map((dx, i) => (
            <mesh
              key={`drape-${i}`}
              geometry={stageCurtainGeo}
              position={[dx, 0, (i % 2) * 0.08]}
              receiveShadow
            >
              <meshPhysicalMaterial
                color={palette.linen}
                map={fabricTex}
                normalMap={fabricNormal}
                normalScale={new THREE.Vector2(0.45, 0.45)}
                roughness={0.68}
                sheen={isSoftwareGl ? 0 : 0.78}
                sheenRoughness={0.5}
                sheenColor={palette.metalHex}
                transmission={isSoftwareGl ? 0 : 0.16}
                thickness={0.12}
                transparent={!isSoftwareGl}
                opacity={isSoftwareGl ? 1 : 0.94}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 1. MUGHAL JHAROKA ARCH (3 cusped arches + domes + gold leaf pilasters) */}
      {design.stageId === 'mughal-jharoka' && (
        <group position={[0, 0.56, z - 0.9]}>
          {[-3.1, 0, 3.1].map((ax, idx) => {
            const h = idx === 1 ? 4.2 : 3.4;
            const w = idx === 1 ? 3.2 : 2.3;
            return (
              <group key={`jharoka-${idx}`} position={[ax, 0, idx === 1 ? 0.25 : 0]}>
                {/* Left & Right Carved Sandstone Pillars */}
                {[-w / 2, w / 2].map((px) => (
                  <mesh key={`p-${px}`} position={[px, h / 2, 0]} castShadow>
                    <boxGeometry args={[0.38, h, 0.42]} />
                    <meshStandardMaterial color="#e6decb" roughness={0.52} />
                  </mesh>
                ))}
                {/* Arch Crown */}
                <mesh position={[0, h - 0.1, 0]} castShadow>
                  <torusGeometry args={[w / 2, 0.22, 10, 24, Math.PI]} />
                  <meshStandardMaterial color={palette.metalHex} metalness={0.78} roughness={0.28} />
                </mesh>
                {/* Onion Chhatri Dome & Finial */}
                <mesh position={[0, h + 1.05, 0]} castShadow>
                  <sphereGeometry args={[idx === 1 ? 0.72 : 0.5, 16, 12]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.4} />
                </mesh>
                <mesh position={[0, h + 1.9, 0]}>
                  <coneGeometry args={[0.08, 0.45, 8]} />
                  <meshStandardMaterial color={palette.metalHex} metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* 2. MONOLITHIC WHITE ROSE WALL */}
      {design.stageId === 'white-rose-wall' && (
        <group position={[0, 0.56, z - 0.8]}>
          <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.4, 4.4, 0.55]} />
            <meshStandardMaterial color={palette.flowerColors[0]} roughness={0.78} />
          </mesh>
          <mesh position={[0, 2.3, 0.29]}>
            <torusGeometry args={[2.1, 0.06, 8, 40]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* 3. MIRRORED TUNNEL (7 reflective geometric arches) */}
      {design.stageId === 'mirrored-tunnel' && (
        <group position={[0, 0.56, z - 0.3]}>
          {Array.from({ length: 7 }).map((_, i) => {
            const scale = 1 - i * 0.08;
            const depth = -i * 0.34;
            return (
              <group key={`mt-${i}`} position={[0, 0, depth]} scale={[scale, scale, 1]}>
                {[-3.4, 3.4].map((x) => (
                  <mesh key={`mt-p-${x}`} position={[x, 2.1, 0]} castShadow>
                    <boxGeometry args={[0.22, 4.2, 0.16]} />
                    <meshStandardMaterial
                      color="#eef2f6"
                      metalness={0.92}
                      roughness={0.08}
                    />
                  </mesh>
                ))}
                <mesh position={[0, 4.2, 0]}>
                  <torusGeometry args={[3.4, 0.14, 8, 28, Math.PI]} />
                  <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.18} />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* 4. MARIGOLD JHOOLA */}
      {design.stageId === 'marigold-jhoola' && (
        <group position={[0, 0.56, z - 0.2]}>
          {/* Gilded A-Frame Canopy */}
          {[-2.4, 2.4].map((x) => (
            <mesh key={`jh-col-${x}`} position={[x, 2.1, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.15, 4.2, 10]} />
              <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.24} />
            </mesh>
          ))}
          <mesh position={[0, 4.15, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 5.2, 10]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.24} />
          </mesh>
          {/* Brass Chains & Suspended Velvet Seat */}
          {[-1.15, 1.15].map((cx) => (
            <mesh key={`chain-${cx}`} position={[cx, 2.4, 0.1]}>
              <cylinderGeometry args={[0.025, 0.025, 3.2, 6]} />
              <meshStandardMaterial color="#cfa64e" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, 0.78, 0.1]} castShadow>
            <boxGeometry args={[2.5, 0.22, 0.95]} />
            <meshStandardMaterial color={palette.deepTone} roughness={0.68} />
          </mesh>
          {/* Marigold Ladi Curtain Backdrop */}
          {Array.from({ length: 14 }).map((_, i) => (
            <mesh key={`m-strand-${i}`} position={[-3.2 + i * 0.48, 2.2, -0.55]}>
              <cylinderGeometry args={[0.06, 0.05, 3.6, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#ea9c1f' : '#f4bd33'} roughness={0.72} />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. FLORAL MOON GATE (6m ring) */}
      {design.stageId === 'floral-moon-gate' && (
        <group position={[0, 0.56, z - 0.5]}>
          <mesh position={[0, 2.8, 0]} castShadow>
            <torusGeometry args={[2.85, 0.14, 12, 48]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.2} />
          </mesh>
          <mesh position={[0, 2.8, -0.05]}>
            <torusGeometry args={[2.55, 0.06, 8, 48]} />
            <meshStandardMaterial color={palette.linen} roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* 6. VELVET SWAG BACKDROP */}
      {design.stageId === 'velvet-swag' && (
        <group position={[0, 0.56, z - 0.9]}>
          {[-2.2, 2.2].map((sx) => (
            <mesh key={`vswag-${sx}`} geometry={swagCurtainGeo} position={[sx, 2.2, 0.06]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={palette.deepTone}
                normalMap={fabricNormal}
                normalScale={new THREE.Vector2(0.5, 0.5)}
                roughness={0.8}
                sheen={isSoftwareGl ? 0 : 0.9}
                sheenColor={palette.metalHex}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
          <mesh position={[0, 2.2, -0.15]} receiveShadow>
            <boxGeometry args={[8.8, 4.4, 0.16]} />
            <meshStandardMaterial color={palette.deepTone} roughness={0.85} />
          </mesh>
          {[-3.2, 3.2].map((sx) => (
            <mesh key={`sconce-${sx}`} position={[sx, 2.6, 0.25]}>
              <cylinderGeometry args={[0.14, 0.08, 0.6, 8]} />
              <meshStandardMaterial
                color={palette.metalHex}
                roughnessMap={metalRough}
                metalness={0.86}
                emissive="#ffbe6a"
                emissiveIntensity={0.4 + isNightFactor * 1.4}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 7. FLORAL PILLAR GARDEN (7 plinths of varied heights) */}
      {design.stageId === 'floral-pillar-garden' && (
        <group position={[0, 0.56, z - 0.5]}>
          {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((px, idx) => {
            const h = 1.6 + (idx % 3) * 0.72;
            return (
              <mesh key={`fp-${idx}`} position={[px, h / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.32, 0.36, h, 14]} />
                <meshStandardMaterial color={palette.linen} roughness={0.42} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* 8. GOTA LOTUS BENCH */}
      {design.stageId === 'gota-lotus-bench' && (
        <group position={[0, 0.56, z - 0.4]}>
          {[-1.5, -0.75, 0, 0.75, 1.5].map((px, idx) => {
            const h = 3.2 - Math.abs(idx - 2) * 0.45;
            return (
              <mesh key={`petal-back-${idx}`} position={[px, h / 2, -0.25]} castShadow>
                <capsuleGeometry args={[0.38, h - 0.6, 6, 12]} />
                <meshStandardMaterial
                  color={idx % 2 === 0 ? palette.flowerColors[0] : palette.metalHex}
                  normalMap={idx % 2 === 1 ? gotaNormal : fabricNormal}
                  roughness={idx % 2 === 1 ? 0.28 : 0.52}
                  metalness={idx % 2 === 0 ? 0.1 : 0.78}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* 9. HAVELI DRAPE & SAGE */}
      {design.stageId === 'haveli-drape-sage' && (
        <group position={[0, 0.56, z - 0.7]}>
          {[-3.6, -1.2, 1.2, 3.6].map((px) => (
            <group key={`haveli-pilaster-${px}`} position={[px, 0, 0]}>
              <mesh position={[0, 2.1, 0]} castShadow>
                <boxGeometry args={[0.45, 4.2, 0.45]} />
                <meshStandardMaterial color="#d8decb" roughness={0.68} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 4.25, 0]} castShadow>
            <boxGeometry args={[8.2, 0.35, 0.55]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.75} roughness={0.28} />
          </mesh>
        </group>
      )}

      {/* 10. GARLANDED MANDAP CANOPY (4 gilded pillars, fabric crown) */}
      {design.stageId === 'garlanded-mandap' && (
        <group position={[0, 0.56, z]}>
          {[-3.4, 3.4].map((x) =>
            [-1.4, 1.4].map((dz) => (
              <mesh key={`mandap-post-${x}-${dz}`} position={[x, 1.95, dz]} castShadow>
                <cylinderGeometry args={[0.14, 0.18, 3.9, 12]} />
                <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.22} />
              </mesh>
            ))
          )}
          {/* Fabric Pavilion Crown */}
          <mesh position={[0, 4.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[4.9, 1.2, 4]} />
            <meshPhysicalMaterial
              color={palette.linen}
              roughness={0.65}
              sheen={isSoftwareGl ? 0 : 0.7}
            />
          </mesh>
        </group>
      )}

      {/* 11. CURVED LED VIDEO WALL STAGE */}
      {design.stageId === 'led-video-wall' && (
        <group position={[0, 0.56, z - 0.75]}>
          <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[5.2, 5.2, 4.2, 24, 1, true, Math.PI * 0.78, Math.PI * 0.44]} />
            <meshStandardMaterial
              color="#1b1c20"
              emissive={palette.flowerColors[0]}
              emissiveIntensity={0.32 + isNightFactor * 0.42}
              roughness={0.22}
              metalness={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          {[-4.3, 4.3].map((lx) => (
            <mesh key={`led-col-${lx}`} position={[lx, 2.2, 0.65]} castShadow>
              <boxGeometry args={[0.32, 4.4, 0.32]} />
              <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
            </mesh>
          ))}
        </group>
      )}

      {/* 12. QAWWALI & ACOUSTIC TAKT */}
      {design.stageId === 'qawwali-takt' && (
        <group position={[0, 0.56, z]}>
          <mesh position={[0, 0.08, 0.2]} receiveShadow>
            <boxGeometry args={[8.6, 0.14, 3.8]} />
            <meshStandardMaterial color={palette.deepTone} roughness={0.84} />
          </mesh>
          {[-3.4, -1.7, 0, 1.7, 3.4].map((bx, bi) => (
            <mesh key={`takt-b-${bi}`} position={[bx, 0.28, -0.85]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.16, 0.16, 0.9, 12]} />
              <meshStandardMaterial color={palette.flowerColors[bi % palette.flowerColors.length]} roughness={0.68} />
            </mesh>
          ))}
          {[-3.8, 3.8].map((lx) => (
            <mesh key={`takt-l-${lx}`} position={[lx, 1.85, -1.25]}>
              <cylinderGeometry args={[0.18, 0.14, 3.6, 8]} />
              <meshStandardMaterial
                color={palette.metalHex}
                metalness={0.84}
                emissive="#ffbc62"
                emissiveIntensity={0.45 + isNightFactor * 1.1}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* COUPLE SEATING */}
      {design.coupleSeating === 'settee' && design.stageId !== 'marigold-jhoola' && (
        <group name="couple-settee" position={[0, 0.56, z + 0.4]}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <boxGeometry args={[2.5, 0.35, 0.92]} />
            <meshPhysicalMaterial
              color={palette.linen}
              roughness={0.7}
              sheen={isSoftwareGl ? 0 : 0.6}
            />
          </mesh>
          <mesh position={[0, 0.78, -0.34]} castShadow>
            <boxGeometry args={[2.45, 0.72, 0.22]} />
            <meshPhysicalMaterial color={palette.linen} roughness={0.7} />
          </mesh>
          {[-1.18, 1.18].map((ax) => (
            <mesh key={`arm-${ax}`} position={[ax, 0.54, 0]} castShadow>
              <boxGeometry args={[0.18, 0.42, 0.88]} />
              <meshStandardMaterial color={palette.metalHex} metalness={0.8} roughness={0.28} />
            </mesh>
          ))}
        </group>
      )}

      {design.coupleSeating === 'thrones' && design.stageId !== 'marigold-jhoola' && (
        <group name="couple-thrones" position={[0, 0.56, z + 0.4]}>
          {[-0.75, 0.75].map((tx) => (
            <group key={`throne-${tx}`} position={[tx, 0, 0]}>
              <mesh position={[0, 0.32, 0]} castShadow>
                <boxGeometry args={[0.88, 0.35, 0.85]} />
                <meshStandardMaterial color={palette.deepTone} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.96, -0.34]} castShadow>
                <boxGeometry args={[0.82, 1.32, 0.16]} />
                <meshStandardMaterial color={palette.metalHex} metalness={0.82} roughness={0.24} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
