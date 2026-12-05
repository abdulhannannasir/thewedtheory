'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { EventDesignState, StudioPalette, StudioVenue } from '../../../lib/studio/catalogue';
import {
  getLawnTexture,
  getMarbleChequerTexture,
  getPersianRugTexture,
  getSandstoneTexture,
  getWoodGrainTexture,
  mulberry32,
} from './proceduralTextures';

interface VenueEnvironmentProps {
  venue: StudioVenue;
  palette: StudioPalette;
  design: EventDesignState;
  roomDepth: number;
  isNightFactor: number;
}

export function VenueEnvironment({
  venue,
  palette,
  design,
  roomDepth,
  isNightFactor,
}: VenueEnvironmentProps) {
  const halfDepth = roomDepth / 2;
  const sandstoneTex = useMemo(() => getSandstoneTexture(venue.wallColor), [venue.wallColor]);
  const lawnTex = useMemo(() => getLawnTexture('#4f6341'), []);
  const woodTex = useMemo(() => getWoodGrainTexture('walnut'), []);
  const marbleTex = useMemo(() => getMarbleChequerTexture(), []);
  const ballroomCarpetTex = useMemo(
    () => getPersianRugTexture('#dcd3c2', palette.metalHex),
    [palette.metalHex]
  );

  // Uploaded custom photo texture (loaded cleanly from dataUrl without external URLs)
  const [photoTexture, setPhotoTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const src = design.customPhoto?.dataUrl;
    if (venue.id !== 'custom-photo' || !src) {
      setPhotoTexture(null);
      return;
    }
    let disposed = false;
    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      setPhotoTexture(tex);
    };
    img.src = src;
    return () => {
      disposed = true;
    };
  }, [venue.id, design.customPhoto?.dataUrl]);

  useEffect(() => {
    return () => {
      if (photoTexture) photoTexture.dispose();
    };
  }, [photoTexture]);

  // Outdoor treeline instancing (Farmhouse, Lakeside, Valley, Home)
  const treeCanopyRef = useRef<THREE.InstancedMesh | null>(null);
  const treeTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const treeCount = 26;
  const hasTrees =
    venue.id === 'bedian-farmhouse' ||
    venue.id === 'dha-lakeside' ||
    venue.id === 'northern-valley' ||
    venue.id === 'gulberg-home';

  useLayoutEffect(() => {
    if (!hasTrees) return;
    const canopyMesh = treeCanopyRef.current;
    const trunkMesh = treeTrunkRef.current;
    if (!canopyMesh || !trunkMesh) return;

    const dummy = new THREE.Object3D();
    const rand = mulberry32(421);
    const col = new THREE.Color();
    const autumnCols = ['#b85e2a', '#d48c32', '#7a3b20', '#966235'];
    const springCols = ['#5a7a42', '#76955a', '#e8c4c8', '#466138'];
    const winterCols = ['#334530', '#40543c', '#283828'];
    const summerCols = ['#35492c', '#465d3a', '#3e5432'];
    const palettePool =
      design.season === 'autumn'
        ? autumnCols
        : design.season === 'spring'
          ? springCols
          : design.season === 'winter'
            ? winterCols
            : summerCols;

    for (let i = 0; i < treeCount; i++) {
      const side = i < 10 ? -1 : i < 20 ? 1 : 0;
      let x = 0;
      let z = 0;
      if (side !== 0) {
        const idx = i % 10;
        x = side * ((venue.id === 'gulberg-home' ? 14.8 : 17.5) + (rand() - 0.5) * 3.5);
        z = -halfDepth - 1 + idx * (roomDepth / 9);
      } else {
        x = -14 + (i - 20) * 5.6;
        z = -halfDepth - 6.5 - rand() * 2;
      }
      const h = (venue.id === 'northern-valley' ? 6.2 : 4.6) + rand() * 2.8;
      dummy.position.set(x, h * 0.35, z);
      dummy.scale.set(1, h / 3.5, 1);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, h * 0.85, z);
      const crownScale = (venue.id === 'dha-lakeside' ? 1.3 : 1.8) + rand() * 1.1;
      dummy.scale.set(
        crownScale,
        crownScale * (venue.id === 'northern-valley' || venue.id === 'dha-lakeside' ? 1.55 : 0.82),
        crownScale
      );
      dummy.updateMatrix();
      canopyMesh.setMatrixAt(i, dummy.matrix);

      col.set(palettePool[i % palettePool.length]);
      canopyMesh.setColorAt(i, col);
    }
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  }, [hasTrees, venue.id, halfDepth, roomDepth, design.season]);

  // Sky / backdrop color blending with weather sensitivity
  const skyColor = useMemo(() => {
    const isOvercast = design.weather === 'cloudy' || design.weather === 'rain';
    const day = new THREE.Color(isOvercast ? '#a8b3bd' : '#d7e1e8');
    const sunset = new THREE.Color(isOvercast ? '#888a96' : '#c98e6a');
    const night = new THREE.Color(
      venue.type === 'indoor' ? '#1e1c18' : design.weather === 'starry' ? '#0e1320' : '#171c28'
    );
    if (isNightFactor < 0.5) {
      return day.clone().lerp(sunset, isNightFactor * 2);
    }
    return sunset.clone().lerp(night, (isNightFactor - 0.5) * 2);
  }, [venue.type, isNightFactor, design.weather]);

  const hall = design.customHall ?? {
    widthM: 28,
    lengthM: 28,
    heightM: 8.5,
    wallColor: '#e8e0cf',
    floorMaterial: 'marble',
    ceilingType: 'coffered',
    hasWindows: true,
    hasPillars: true,
    doorsCount: 2,
  };

  return (
    <group name="venue-environment">
      {/* Venue ambient sky color backdrop (for non-custom photo venues) */}
      {venue.id !== 'custom-photo' && <color attach="background" args={[skyColor]} />}

      {/* Custom Photo Venue Mode */}
      {venue.id === 'custom-photo' && (
        <group>
          <color attach="background" args={['#1d1c17']} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[52, 52]} />
            <shadowMaterial transparent opacity={0.38} />
          </mesh>
          {!photoTexture && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
              <planeGeometry args={[32, roomDepth + 4]} />
              <meshStandardMaterial color="#d9d1c2" roughness={0.88} />
            </mesh>
          )}
          {photoTexture && (
            <mesh
              position={[
                0,
                5.8 + (design.customPhoto?.horizonOffset ?? 0) * 8.5,
                -halfDepth - 6,
              ]}
              scale={[
                (design.customPhoto?.photoScale ?? 1) * 34,
                (design.customPhoto?.photoScale ?? 1) * 19,
                1,
              ]}
            >
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={photoTexture} toneMapped={false} />
            </mesh>
          )}
        </group>
      )}

      {/* Ground Surface for Lawn / Terrace / Indoor Halls */}
      {(venue.id === 'bedian-farmhouse' ||
        venue.id === 'dha-lakeside' ||
        venue.id === 'northern-valley' ||
        venue.id === 'gulberg-home') && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[68, 68]} />
          <meshStandardMaterial
            map={lawnTex}
            color={design.season === 'autumn' ? '#8c946b' : '#ffffff'}
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>
      )}

      {(venue.id === 'lahore-fort' ||
        venue.id === 'shalimar-haveli' ||
        venue.id === 'islamabad-margalla') && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[56, 56]} />
          <meshStandardMaterial
            color={venue.groundColor}
            roughness={0.82}
            metalness={0.04}
          />
        </mesh>
      )}

      {(venue.id === 'pc-ballroom' || venue.id === 'nishat-grand' || venue.id === 'avelon-marquee') && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[34, roomDepth + 12]} />
          <meshStandardMaterial
            map={venue.id === 'avelon-marquee' ? marbleTex : ballroomCarpetTex}
            color={venue.id === 'avelon-marquee' ? '#f2ece0' : '#e2d9c8'}
            roughness={venue.id === 'avelon-marquee' ? 0.35 : 0.92}
            metalness={0.02}
          />
        </mesh>
      )}

      {/* LAHORE FORT & SHALIMAR HERITAGE COURTYARDS */}
      {(venue.id === 'lahore-fort' || venue.id === 'shalimar-haveli') && (
        <group name="heritage-courtyard-architecture">
          <mesh position={[0, 4.4, -halfDepth - 2]} receiveShadow castShadow>
            <boxGeometry args={[36, 8.8, 0.9]} />
            <meshStandardMaterial map={sandstoneTex} roughness={0.88} />
          </mesh>
          <InstancedHeritageDetails
            halfDepth={halfDepth}
            roomDepth={roomDepth}
            sandstoneTex={sandstoneTex}
            metalHex={palette.metalHex}
            isNightFactor={isNightFactor}
          />
          {[-1, 1].map((side) => (
            <group key={`arcade-${side}`} position={[side * 15.8, 0, 0]}>
              <mesh position={[0, 4.0, 0]} receiveShadow>
                <boxGeometry args={[0.9, 8.0, roomDepth + 8]} />
                <meshStandardMaterial map={sandstoneTex} roughness={0.88} />
              </mesh>
              <group position={[0, 8.2, -halfDepth + 2]}>
                <mesh position={[0, 0.9, 0]}>
                  <cylinderGeometry args={[0.95, 1.05, 1.6, 8]} />
                  <meshStandardMaterial map={sandstoneTex} roughness={0.82} />
                </mesh>
                <mesh position={[0, 2.1, 0]} castShadow>
                  <sphereGeometry args={[1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                  <meshStandardMaterial color="#efe8d6" roughness={0.45} />
                </mesh>
                <mesh position={[0, 3.1, 0]}>
                  <coneGeometry args={[0.1, 0.55, 8]} />
                  <meshStandardMaterial color={palette.metalHex} metalness={0.85} roughness={0.22} />
                </mesh>
              </group>
            </group>
          ))}
          {venue.id === 'shalimar-haveli' && (
            /* Reflecting water basin framing rear entrance perimeter */
            <mesh position={[0, 0.02, -halfDepth - 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[28, 1.8]} />
              <meshPhysicalMaterial
                color="#2c4a52"
                roughness={0.08}
                metalness={0.2}
                clearcoat={1}
              />
            </mesh>
          )}
        </group>
      )}

      {/* HOTEL BALLROOMS & CONSERVATORY */}
      {(venue.id === 'pc-ballroom' || venue.id === 'nishat-grand' || venue.id === 'avelon-marquee') && (
        <group name="ballroom-enclosure">
          <mesh position={[0, 5.2, -halfDepth - 2]} receiveShadow>
            <boxGeometry args={[32, 10.4, 0.6]} />
            <meshStandardMaterial color={venue.wallColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, 5.2, halfDepth + 4]} rotation={[0, Math.PI, 0]} receiveShadow>
            <planeGeometry args={[32, 10.4]} />
            <meshStandardMaterial color={venue.wallColor} roughness={0.78} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={`ballroom-wall-${side}`} position={[side * 15.2, 0, 0]}>
              <mesh
                position={[0, 5.2, 0]}
                rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
                receiveShadow
              >
                <planeGeometry args={[roomDepth + 8, 10.4]} />
                <meshStandardMaterial
                  color={venue.wallColor}
                  transparent={venue.id === 'avelon-marquee'}
                  opacity={venue.id === 'avelon-marquee' ? 0.32 : 1}
                  roughness={venue.id === 'avelon-marquee' ? 0.15 : 0.78}
                />
              </mesh>
              {Array.from({ length: 6 }).map((_, idx) => {
                const wz = -halfDepth + idx * (roomDepth / 5);
                return (
                  <group key={`wall-panel-${side}-${idx}`} position={[side * -0.18, 4.4, wz]}>
                    <mesh>
                      <boxGeometry args={[0.14, 6.4, venue.id === 'avelon-marquee' ? 0.25 : 2.8]} />
                      <meshStandardMaterial
                        color={venue.id === 'avelon-marquee' ? '#2c3531' : '#f2ece0'}
                        metalness={venue.id === 'nishat-grand' ? 0.45 : 0.08}
                        roughness={0.55}
                      />
                    </mesh>
                    <mesh position={[side * -0.16, 0.3, 0]}>
                      <cylinderGeometry args={[0.08, 0.05, 0.45, 8]} />
                      <meshStandardMaterial
                        color={palette.metalHex}
                        metalness={0.85}
                        roughness={0.24}
                        emissive="#ffca7a"
                        emissiveIntensity={0.35 + isNightFactor * 1.4}
                      />
                    </mesh>
                  </group>
                );
              })}
            </group>
          ))}
          {venue.id === 'avelon-marquee' ? (
            /* Glass skylight atrium roof trusses */
            <group>
              <mesh position={[0, 10.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[31, roomDepth + 8]} />
                <meshPhysicalMaterial
                  color="#cfe0eb"
                  transparent
                  opacity={0.28}
                  roughness={0.1}
                />
              </mesh>
              {[-10, -4, 2, 8].map((zOff) => (
                <mesh key={`glass-rib-${zOff}`} position={[0, 10.0, zOff]}>
                  <boxGeometry args={[30.4, 0.32, 0.26]} />
                  <meshStandardMaterial color="#2b332f" metalness={0.65} roughness={0.35} />
                </mesh>
              ))}
            </group>
          ) : (
            <>
              <mesh position={[0, 10.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[31, roomDepth + 8]} />
                <meshStandardMaterial color="#ebe4d5" roughness={0.7} />
              </mesh>
              {[-8, 0, 8].map((zOff) => (
                <mesh key={`beam-${zOff}`} position={[0, 9.8, zOff]}>
                  <boxGeometry args={[30, 0.55, 0.65]} />
                  <meshStandardMaterial color="#d8cfbe" roughness={0.65} />
                </mesh>
              ))}
            </>
          )}
        </group>
      )}

      {/* OUTDOOR TREELINES (Bedian Farmhouse, Lakeview, Swat Valley, Gulberg Home) */}
      {hasTrees && (
        <group name="outdoor-treeline">
          <instancedMesh ref={treeTrunkRef} args={[undefined, undefined, treeCount]} castShadow>
            <cylinderGeometry args={[0.24, 0.36, 3.6, 8]} />
            <meshStandardMaterial color="#4a3a2d" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={treeCanopyRef} args={[undefined, undefined, treeCount]} castShadow>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial roughness={0.88} />
          </instancedMesh>

          <InstancedStringPoles />

          {/* Gulberg Residence Boundary Wall */}
          {venue.id === 'gulberg-home' && (
            <group>
              <mesh position={[0, 1.8, -halfDepth - 3.5]} receiveShadow>
                <boxGeometry args={[32, 3.6, 0.45]} />
                <meshStandardMaterial color="#e8decb" roughness={0.85} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={`home-wall-${s}`} position={[s * 14.2, 1.8, 0]} receiveShadow>
                  <boxGeometry args={[0.45, 3.6, roomDepth + 8]} />
                  <meshStandardMaterial color="#e8decb" roughness={0.85} />
                </mesh>
              ))}
            </group>
          )}

          {/* Lakeside Water Reflection Basin */}
          {venue.id === 'dha-lakeside' && (
            <mesh position={[0, -0.005, -halfDepth - 10]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[72, 16]} />
              <meshPhysicalMaterial
                color={isNightFactor > 0.5 ? '#1b2c3b' : '#4a707a'}
                roughness={0.08}
                metalness={0.25}
                clearcoat={1}
              />
            </mesh>
          )}

          {/* Optional Farmhouse / Home Courtyard Marquee Pavilion */}
          {design.farmhouseMarquee && (venue.id === 'bedian-farmhouse' || venue.id === 'gulberg-home') && (
            <group name="farmhouse-marquee">
              <mesh position={[0, 8.8, -1]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[21, 3.6, 4]} />
                <meshPhysicalMaterial
                  color="#f5f0e6"
                  roughness={0.7}
                  sheen={0.5}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {[-13.5, 13.5].map((px) =>
                [-12, 0, 12].map((pz) => (
                  <mesh key={`marq-post-${px}-${pz}`} position={[px, 3.8, pz]} castShadow>
                    <cylinderGeometry args={[0.14, 0.16, 7.6, 10]} />
                    <meshStandardMaterial color="#ece5d6" roughness={0.5} />
                  </mesh>
                ))
              )}
            </group>
          )}
        </group>
      )}

      {/* DESTINATION MOUNTAIN & TERRACE BACKDROPS */}
      {(venue.id === 'islamabad-margalla' || venue.id === 'northern-valley') && (
        <group name="mountain-backdrop">
          {[-24, -12, 0, 12, 24].map((mx, idx) => (
            <mesh
              key={`ridge-${mx}`}
              position={[mx, 5.5 + (idx % 2) * 2.8, -halfDepth - 18]}
              rotation={[0, 0.4 * idx, 0]}
            >
              <coneGeometry args={[14, 15 + (idx % 2) * 5, 5]} />
              <meshStandardMaterial
                color={venue.id === 'northern-valley' ? '#3d505e' : '#5e6b68'}
                roughness={0.95}
              />
            </mesh>
          ))}
          {venue.id === 'islamabad-margalla' && (
            /* Stone terrace balustrade */
            <mesh position={[0, 0.55, -halfDepth - 2.4]} castShadow>
              <boxGeometry args={[32, 1.1, 0.55]} />
              <meshStandardMaterial color="#cdc3b0" roughness={0.85} />
            </mesh>
          )}
        </group>
      )}

      {/* CUSTOM HALL BUILDER ("Build my venue") */}
      {venue.id === 'custom-hall' && (
        <group name="custom-hall-builder">
          {/* Dynamic Floor Surface */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <planeGeometry args={[hall.widthM, hall.lengthM + 6]} />
            <meshStandardMaterial
              map={
                hall.floorMaterial === 'marble'
                  ? marbleTex
                  : hall.floorMaterial === 'carpet'
                    ? ballroomCarpetTex
                    : hall.floorMaterial === 'wood'
                      ? woodTex
                      : lawnTex
              }
              roughness={
                hall.floorMaterial === 'marble'
                  ? 0.25
                  : hall.floorMaterial === 'wood'
                    ? 0.48
                    : 0.9
              }
            />
          </mesh>

          {/* Back Focal Stage Wall (solid box behind stage) */}
          <mesh position={[0, hall.heightM / 2, -(hall.lengthM / 2) - 1.5]} receiveShadow>
            <boxGeometry args={[hall.widthM, hall.heightM, 0.45]} />
            <meshStandardMaterial color={hall.wallColor} roughness={0.78} />
          </mesh>

          {/* Front Entrance Wall (single-sided facing inward so Overview camera sees straight inside) */}
          <mesh
            position={[0, hall.heightM / 2, hall.lengthM / 2 + 2.5]}
            rotation={[0, Math.PI, 0]}
            receiveShadow
          >
            <planeGeometry args={[hall.widthM, hall.heightM]} />
            <meshStandardMaterial color={hall.wallColor} roughness={0.78} />
          </mesh>

          {/* Left & Right Side Walls (single-sided facing inward for unobstructed cutaway orbit) */}
          {[-1, 1].map((side) => (
            <group key={`custom-wall-${side}`} position={[side * (hall.widthM / 2), 0, 0.5]}>
              <mesh
                position={[0, hall.heightM / 2, 0]}
                rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
                receiveShadow
              >
                <planeGeometry args={[hall.lengthM + 4.5, hall.heightM]} />
                <meshStandardMaterial color={hall.wallColor} roughness={0.78} />
              </mesh>
              {/* Optional Architectural Tall Windows (placed slightly inside) */}
              {hall.hasWindows &&
                [-0.32, 0, 0.32].map((frac) => (
                  <mesh
                    key={`win-${side}-${frac}`}
                    position={[side * -0.06, hall.heightM * 0.52, frac * hall.lengthM]}
                    rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
                  >
                    <planeGeometry args={[2.4, hall.heightM * 0.54]} />
                    <meshStandardMaterial
                      color={isNightFactor > 0.5 ? '#202b40' : '#dce8f2'}
                      emissive={isNightFactor > 0.5 ? '#283652' : '#fff6e6'}
                      emissiveIntensity={isNightFactor > 0.5 ? 0.25 : 0.45}
                      roughness={0.15}
                    />
                  </mesh>
                ))}
              {/* Optional Perimeter Colonnade Pillars */}
              {hall.hasPillars &&
                [-0.3, 0, 0.3].map((frac) => (
                  <mesh
                    key={`pillar-${side}-${frac}`}
                    position={[side * -1.2, hall.heightM / 2, frac * hall.lengthM]}
                    castShadow
                  >
                    <cylinderGeometry args={[0.26, 0.3, hall.heightM, 14]} />
                    <meshStandardMaterial color={hall.wallColor} roughness={0.62} />
                  </mesh>
                ))}
            </group>
          ))}

          {/* Arched Entrance Doors along Front Wall */}
          {Array.from({ length: Math.max(1, Math.min(4, hall.doorsCount)) }).map((_, dIdx) => {
            const count = Math.max(1, Math.min(4, hall.doorsCount));
            const dx = count === 1 ? 0 : (-1 + (2 * dIdx) / (count - 1)) * (hall.widthM * 0.24);
            return (
              <mesh
                key={`custom-door-${dIdx}`}
                position={[dx, 1.8, hall.lengthM / 2 + 2.38]}
                rotation={[0, Math.PI, 0]}
              >
                <planeGeometry args={[2.1, 3.6]} />
                <meshStandardMaterial color="#5c432d" roughness={0.6} />
              </mesh>
            );
          })}

          {/* Ceiling Type (single-sided facing down so Bird's Eye & Overview cameras are never blocked) */}
          {hall.ceilingType === 'flat' && (
            <mesh position={[0, hall.heightM, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[hall.widthM, hall.lengthM + 4.5]} />
              <meshStandardMaterial color="#f0eadc" roughness={0.72} />
            </mesh>
          )}
          {hall.ceilingType === 'coffered' && (
            <group>
              <mesh position={[0, hall.heightM, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[hall.widthM, hall.lengthM + 4.5]} />
                <meshStandardMaterial color="#ece4d4" roughness={0.72} />
              </mesh>
              {[-0.28, 0, 0.28].map((frac) => (
                <mesh key={`cbeam-${frac}`} position={[0, hall.heightM - 0.24, frac * hall.lengthM]}>
                  <boxGeometry args={[hall.widthM - 0.8, 0.42, 0.5]} />
                  <meshStandardMaterial color="#d9cfbc" roughness={0.66} />
                </mesh>
              ))}
            </group>
          )}
          {hall.ceilingType === 'glass-atrium' && (
            <mesh position={[0, hall.heightM, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[hall.widthM, hall.lengthM + 4.5]} />
              <meshPhysicalMaterial color="#cfe2ef" transparent opacity={0.28} roughness={0.12} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}

function InstancedHeritageDetails({
  halfDepth,
  roomDepth,
  sandstoneTex,
  metalHex,
  isNightFactor,
}: {
  halfDepth: number;
  roomDepth: number;
  sandstoneTex: THREE.Texture;
  metalHex: string;
  isNightFactor: number;
}) {
  const merlonRef = useRef<THREE.InstancedMesh | null>(null);
  const pilasterRef = useRef<THREE.InstancedMesh | null>(null);
  const globeRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const mMesh = merlonRef.current;
    if (mMesh) {
      for (let i = 0; i < 17; i++) {
        dummy.position.set(-16 + i * 2, 9.1, -halfDepth - 2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mMesh.setMatrixAt(i, dummy.matrix);
      }
      mMesh.instanceMatrix.needsUpdate = true;
    }

    const pMesh = pilasterRef.current;
    const gMesh = globeRef.current;
    let idx = 0;
    for (const side of [-1, 1]) {
      for (let aIdx = 0; aIdx < 6; aIdx++) {
        const az = -halfDepth + 1.5 + aIdx * (roomDepth / 5.2);
        if (pMesh) {
          dummy.position.set(side * 15.25, 2.7, az);
          dummy.updateMatrix();
          pMesh.setMatrixAt(idx, dummy.matrix);
        }
        if (gMesh) {
          dummy.position.set(side * 14.9, 3.2, az);
          dummy.updateMatrix();
          gMesh.setMatrixAt(idx, dummy.matrix);
        }
        idx++;
      }
    }
    if (pMesh) pMesh.instanceMatrix.needsUpdate = true;
    if (gMesh) gMesh.instanceMatrix.needsUpdate = true;
  }, [halfDepth, roomDepth]);

  return (
    <group>
      <instancedMesh ref={merlonRef} args={[undefined, undefined, 17]} castShadow>
        <boxGeometry args={[1.1, 0.75, 0.95]} />
        <meshStandardMaterial map={sandstoneTex} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={pilasterRef} args={[undefined, undefined, 12]} castShadow>
        <boxGeometry args={[0.5, 5.4, 0.8]} />
        <meshStandardMaterial map={sandstoneTex} roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={globeRef} args={[undefined, undefined, 12]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial
          color={metalHex}
          emissive="#ffbe6a"
          emissiveIntensity={0.4 + isNightFactor * 1.8}
        />
      </instancedMesh>
    </group>
  );
}

function InstancedStringPoles() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const side of [-1, 1]) {
      for (const pz of [-10, -2, 6, 13]) {
        dummy.position.set(side * 14.5, 3.2, pz);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 8]} castShadow>
      <cylinderGeometry args={[0.09, 0.12, 6.4, 8]} />
      <meshStandardMaterial color="#49392c" roughness={0.85} />
    </instancedMesh>
  );
}
