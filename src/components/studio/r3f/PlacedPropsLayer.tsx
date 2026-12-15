'use client';

import React from 'react';
import { Html } from '@react-three/drei';
import {
  findPropBlueprint,
  getPropScaleFactor,
  type PlacedProp,
  type PropArchetypeKind,
  type StudioPalette,
} from '../../../lib/studio/catalogue';
import { CandleFlame } from './RoomEffectsAndLighting';

interface PlacedPropMeshProps {
  prop: PlacedProp;
  palette: StudioPalette;
  isNightFactor: number;
  selected: boolean;
  onPointerDown: () => void;
}

export function PlacedPropMesh({
  prop,
  palette,
  isNightFactor,
  selected,
  onPointerDown,
}: PlacedPropMeshProps) {
  if (prop.hidden) return null;

  const bp = findPropBlueprint(prop.blueprintId);
  const kind: PropArchetypeKind = bp?.kind ?? 'urn';
  const label = prop.label || bp?.name || 'Prop';
  const seed = bp?.variantSeed ?? 17;
  const scaleFactor = getPropScaleFactor(prop.scale ?? 'M');

  const primaryAccent = prop.customHex || palette.flowerColors[seed % palette.flowerColors.length] || palette.linen;
  const secondaryTone = prop.customHex || palette.deepTone;
  const metalColor = palette.metalHex;
  const glowIntensity = 0.65 + isNightFactor * 1.9;

  return (
    <group
      position={[prop.x, 0, prop.z]}
      rotation={[0, prop.rotY, 0]}
      scale={[scaleFactor, scaleFactor, scaleFactor]}
      onPointerDown={(e) => {
        e.stopPropagation();
        onPointerDown();
      }}
    >
      {/* Gold Selection Ring & Pill */}
      {selected && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[0.76, 0.9, 32]} />
            <meshBasicMaterial color={prop.locked ? '#b86346' : '#c9a45c'} />
          </mesh>
          <Html position={[0, 2.35, 0]} center distanceFactor={14}>
            <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#c9a45c] bg-[#2f3b2b] px-2.5 py-0.5 font-studio text-[10px] tracking-wider text-[#f1e9dc] shadow">
              {label} · {prop.scale ?? 'M'}
              {prop.locked ? ' · Locked' : ' · Drag to move'}
            </div>
          </Html>
        </>
      )}

      {/* 1. URN / PEDESTAL FLORAL */}
      {kind === 'urn' && (
        <group>
          <mesh position={[0, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.22, 0.96, 12]} />
            <meshStandardMaterial color={palette.linen} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.98, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.26, 0.26, 12]} />
            <meshStandardMaterial color={prop.customHex || metalColor} metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[0, 1.24, 0]} castShadow>
            <sphereGeometry args={[0.36, 10, 8]} />
            <meshStandardMaterial color={primaryAccent} roughness={0.78} />
          </mesh>
        </group>
      )}

      {/* 2. CANDLE CLUSTER */}
      {kind === 'candle-cluster' && (
        <group>
          {[
            [0, 0, 0.68],
            [-0.22, 0.14, 0.48],
            [0.2, 0.12, 0.42],
            [-0.14, -0.2, 0.34],
            [0.18, -0.18, 0.56],
          ].map(([cx, cz, h], i) => (
            <group key={`cc-${i}`} position={[cx, 0, cz]}>
              <mesh position={[0, h / 2, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.06, h, 10]} />
                <meshPhysicalMaterial
                  color="#faf3e2"
                  roughness={0.38}
                  transmission={0.2}
                  thickness={0.14}
                  attenuationColor="#ffb45c"
                  attenuationDistance={0.3}
                />
              </mesh>
              <CandleFlame position={[0, h + 0.055, 0]} scale={1.15} phase={i * 1.1} />
            </group>
          ))}
        </group>
      )}

      {/* 3. LANTERN / TORCHIER */}
      {kind === 'lantern' && (
        <group>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.34, 0.5, 0.34]} />
            <meshStandardMaterial color={palette.linen} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.21, 0.23, 0.58, 6]} />
            <meshStandardMaterial
              color={prop.customHex || metalColor}
              metalness={0.85}
              emissive="#ffb648"
              emissiveIntensity={glowIntensity}
            />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <coneGeometry args={[0.24, 0.24, 6]} />
            <meshStandardMaterial color={metalColor} metalness={0.86} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* 4. FLORAL SWING */}
      {kind === 'swing' && (
        <group>
          {[-1.1, 1.1].map((sx) => (
            <mesh key={`sp-${sx}`} position={[sx, 1.25, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.08, 2.5, 8]} />
              <meshStandardMaterial color={metalColor} metalness={0.85} roughness={0.22} />
            </mesh>
          ))}
          <mesh position={[0, 2.48, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 2.4, 8]} />
            <meshStandardMaterial color={metalColor} metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[1.5, 0.14, 0.6]} />
            <meshStandardMaterial color={secondaryTone} roughness={0.62} />
          </mesh>
          {[-0.65, 0.65].map((rx) => (
            <mesh key={`rope-${rx}`} position={[rx, 1.56, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 1.82, 6]} />
              <meshStandardMaterial color={metalColor} metalness={0.88} />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. PHOTO-BOOTH ARCH / HEDGE WALL */}
      {kind === 'photo-arch' && (
        <group>
          <mesh position={[0, 1.35, -0.08]} castShadow>
            <boxGeometry args={[2.1, 2.55, 0.14]} />
            <meshStandardMaterial color={prop.customHex || primaryAccent} roughness={0.76} />
          </mesh>
          {[-0.95, 0.95].map((fx) => (
            <mesh key={`pb-${fx}`} position={[fx, 1.32, 0]} castShadow>
              <boxGeometry args={[0.16, 2.64, 0.2]} />
              <meshStandardMaterial color={metalColor} metalness={0.84} roughness={0.22} />
            </mesh>
          ))}
          <mesh position={[0, 2.6, 0]}>
            <torusGeometry args={[0.95, 0.08, 8, 24, Math.PI]} />
            <meshStandardMaterial color={metalColor} metalness={0.84} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* 6. CONSOLE / DESSERT / BUFFET TABLE */}
      {kind === 'console-table' && (
        <group>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.15, 0.9, 0.85]} />
            <meshStandardMaterial color={prop.customHex || palette.linen} roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.92, 0]} castShadow>
            <boxGeometry args={[2.22, 0.05, 0.92]} />
            <meshStandardMaterial color={metalColor} metalness={0.82} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.34, 0.48, 16]} />
            <meshStandardMaterial color="#fbf8f0" roughness={0.32} />
          </mesh>
          <mesh position={[-0.65, 1.06, 0.1]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 0.22, 12]} />
            <meshStandardMaterial color={primaryAccent} roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* 7. WELCOME EASEL / SIGNAGE */}
      {kind === 'welcome-easel' && (
        <group>
          <mesh position={[0, 1.08, 0]} rotation={[-0.14, 0, 0]} castShadow>
            <boxGeometry args={[0.98, 1.5, 0.06]} />
            <meshStandardMaterial color={prop.customHex || '#fbf8f1'} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.08, -0.04]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[1.08, 1.6, 0.04]} />
            <meshStandardMaterial color={metalColor} metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.92, -0.24]} rotation={[0.22, 0, 0]}>
            <boxGeometry args={[0.12, 1.9, 0.08]} />
            <meshStandardMaterial color={metalColor} metalness={0.85} />
          </mesh>
        </group>
      )}

      {/* 8. ARCH GATE / BACKDROP WING */}
      {kind === 'arch-gate' && (
        <group>
          {[-1.05, 1.05].map((px) => (
            <mesh key={`ag-p-${px}`} position={[px, 1.35, 0]} castShadow>
              <cylinderGeometry args={[0.11, 0.14, 2.7, 10]} />
              <meshStandardMaterial color={prop.customHex || metalColor} metalness={0.82} roughness={0.24} />
            </mesh>
          ))}
          <mesh position={[0, 2.65, 0]} castShadow>
            <torusGeometry args={[1.05, 0.11, 8, 28, Math.PI]} />
            <meshStandardMaterial color={prop.customHex || metalColor} metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[0, 2.75, 0.08]}>
            <sphereGeometry args={[0.32, 10, 8]} />
            <meshStandardMaterial color={primaryAccent} roughness={0.75} />
          </mesh>
        </group>
      )}

      {/* 9. COUPLE SOFA / LOUNGE POD / THRONES */}
      {kind === 'sofa-throne' && (
        <group>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[2.1, 0.34, 0.92]} />
            <meshStandardMaterial color={secondaryTone} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.72, -0.34]} castShadow>
            <boxGeometry args={[2.06, 0.72, 0.2]} />
            <meshStandardMaterial color={secondaryTone} roughness={0.68} />
          </mesh>
          {[-0.98, 0.98].map((ax) => (
            <mesh key={`arm-${ax}`} position={[ax, 0.48, 0]} castShadow>
              <boxGeometry args={[0.16, 0.42, 0.9]} />
              <meshStandardMaterial color={metalColor} metalness={0.84} roughness={0.24} />
            </mesh>
          ))}
        </group>
      )}

      {/* 10. DINING SET / COCKTAIL HIGHBOY */}
      {kind === 'dining-set' && (
        <group>
          <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 0.92, 0.07, 18]} />
            <meshStandardMaterial color={prop.customHex || palette.linen} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.32, 0.74, 12]} />
            <meshStandardMaterial color={metalColor} metalness={0.82} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.96, 0]}>
            <cylinderGeometry args={[0.14, 0.1, 0.34, 10]} />
            <meshStandardMaterial color={primaryAccent} roughness={0.65} />
          </mesh>
        </group>
      )}

      {/* 11. CANDELABRA / CHAMPAGNE TOWER / CENTREPIECE */}
      {kind === 'candelabra-centre' && (
        <group>
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.2, 1.16, 12]} />
            <meshStandardMaterial color={prop.customHex || metalColor} metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.15, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.72, 8]} />
            <meshStandardMaterial color={metalColor} metalness={0.88} />
          </mesh>
          {[-0.32, 0, 0.32].map((cx, idx) => (
            <group key={`cand-${idx}`} position={[cx, 1.24, 0]}>
              <mesh>
                <cylinderGeometry args={[0.03, 0.03, 0.2, 8]} />
                <meshStandardMaterial color="#fbf4e2" />
              </mesh>
              <CandleFlame position={[0, 0.14, 0]} scale={0.85} phase={idx * 1.4} />
            </group>
          ))}
        </group>
      )}

      {/* 12. SUSPENDED CHANDELIER / HALO RIG */}
      {kind === 'chandelier-stand' && (
        <group>
          {[-1.1, 1.1].map((rx) => (
            <mesh key={`rig-${rx}`} position={[rx, 1.85, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.07, 3.7, 8]} />
              <meshStandardMaterial color={metalColor} metalness={0.85} roughness={0.25} />
            </mesh>
          ))}
          <mesh position={[0, 3.65, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 2.3, 8]} />
            <meshStandardMaterial color={metalColor} metalness={0.85} />
          </mesh>
          <mesh position={[0, 3.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.56, 0.045, 8, 24]} />
            <meshStandardMaterial
              color={prop.customHex || metalColor}
              metalness={0.85}
              emissive="#ffd68a"
              emissiveIntensity={0.4 + isNightFactor * 1.1}
            />
          </mesh>
        </group>
      )}

      {/* 13. NEON SIGN / GOBO / LED TOTEM */}
      {kind === 'neon-gobo' && (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[0.9, 0.2, 0.45]} />
            <meshStandardMaterial color="#252420" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.25, 0]}>
            <boxGeometry args={[1.15, 1.9, 0.08]} />
            <meshStandardMaterial
              color="#f8f2e4"
              emissive={prop.customHex || '#ffcf7d'}
              emissiveIntensity={0.8 + isNightFactor * 1.6}
            />
          </mesh>
        </group>
      )}

      {/* 14. MEHNDI CHARPAI / TAKT / GAZEBO */}
      {kind === 'mehndi-canopy' && (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.44, 1.4]} />
            <meshStandardMaterial color={prop.customHex || '#b7285d'} roughness={0.72} />
          </mesh>
          {[-0.95, 0.95].map((px) =>
            [-0.6, 0.6].map((pz) => (
              <mesh key={`mc-${px}-${pz}`} position={[px, 1.25, pz]}>
                <cylinderGeometry args={[0.04, 0.04, 2.1, 6]} />
                <meshStandardMaterial color={metalColor} metalness={0.8} />
              </mesh>
            ))
          )}
          <mesh position={[0, 2.32, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[1.65, 0.55, 4]} />
            <meshStandardMaterial color="#f4bd33" roughness={0.62} />
          </mesh>
        </group>
      )}

      {/* 15. BAR CART / CHAI DHABA / RICKSHAW */}
      {kind === 'cart-bar' && (
        <group>
          <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.98, 0.9]} />
            <meshStandardMaterial color={prop.customHex || secondaryTone} roughness={0.58} />
          </mesh>
          <mesh position={[0, 1.04, 0]}>
            <boxGeometry args={[2.2, 0.06, 0.98]} />
            <meshStandardMaterial color="#f6f2e9" roughness={0.18} />
          </mesh>
          {[-0.95, 0.95].map((cx) => (
            <mesh key={`bar-post-${cx}`} position={[cx, 1.65, -0.35]}>
              <cylinderGeometry args={[0.04, 0.04, 1.25, 6]} />
              <meshStandardMaterial color={metalColor} metalness={0.84} />
            </mesh>
          ))}
          <mesh position={[0, 2.28, -0.05]}>
            <boxGeometry args={[2.15, 0.14, 1.0]} />
            <meshStandardMaterial color={primaryAccent} roughness={0.65} />
          </mesh>
        </group>
      )}

      {/* 16. 360 VIDEO BOOTH / INFINITY CUBE */}
      {kind === 'booth-360' && (
        <group>
          <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
            <cylinderGeometry args={[1.25, 1.32, 0.24, 24]} />
            <meshStandardMaterial color="#181715" roughness={0.22} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.08, 1.22, 32]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive={prop.customHex || '#ffcf76'}
              emissiveIntensity={1.0 + isNightFactor * 1.4}
            />
          </mesh>
          <mesh position={[0.95, 0.95, 0]} rotation={[0, 0, -0.45]}>
            <cylinderGeometry args={[0.03, 0.03, 1.75, 8]} />
            <meshStandardMaterial color={metalColor} metalness={0.86} />
          </mesh>
        </group>
      )}

      {/* 17. DJ CONSOLE / DANCEFLOOR POD / PIANO */}
      {kind === 'dj-stage' && (
        <group>
          <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
            <boxGeometry args={[2.6, 0.24, 2.0]} />
            <meshStandardMaterial
              color={prop.customHex || '#f2eee4'}
              roughness={0.14}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[0, 0.65, -0.45]} castShadow>
            <boxGeometry args={[1.9, 0.92, 0.65]} />
            <meshStandardMaterial color={metalColor} metalness={0.86} roughness={0.18} />
          </mesh>
        </group>
      )}

      {/* 18. TREE / FOUNTAIN / WATER CHANNEL */}
      {kind === 'fountain-tree' && (
        <group>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.35, 0.68, 14]} />
            <meshStandardMaterial color="#d8d1c2" roughness={0.62} />
          </mesh>
          <mesh position={[0, 1.35, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.14, 1.5, 8]} />
            <meshStandardMaterial color="#6a5139" roughness={0.82} />
          </mesh>
          <mesh position={[0, 2.35, 0]} castShadow>
            <dodecahedronGeometry args={[0.92, 1]} />
            <meshStandardMaterial color={prop.customHex || '#4e6942'} roughness={0.82} />
          </mesh>
        </group>
      )}

      {/* 19. CORPORATE PODIUM / WAYFINDING / STANCHION */}
      {kind === 'podium-logo' && (
        <group>
          <mesh position={[0, 0.56, 0]} castShadow>
            <boxGeometry args={[0.68, 1.12, 0.52]} />
            <meshStandardMaterial color={prop.customHex || '#2a2b28'} roughness={0.38} metalness={0.25} />
          </mesh>
          <mesh position={[0, 1.14, 0.04]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.76, 0.06, 0.58]} />
            <meshStandardMaterial color={metalColor} metalness={0.86} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* 20. SPECIAL FX UNIT */}
      {kind === 'fx-unit' && (
        <group>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.42, 0.4, 0.42]} />
            <meshStandardMaterial color="#202124" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.1, 10]} />
            <meshStandardMaterial
              color={metalColor}
              metalness={0.85}
              emissive={prop.customHex || '#ffbc5e'}
              emissiveIntensity={0.85 + isNightFactor * 1.4}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
