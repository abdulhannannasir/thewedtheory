'use client';

import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import {
  Bloom,
  BrightnessContrast,
  DepthOfField,
  EffectComposer,
  HueSaturation,
  N8AO,
  Noise,
  SMAA,
  Vignette,
} from '@react-three/postprocessing';
import type {
  ColorGradeMood,
  EventDesignState,
  QualityTier,
  StudioPalette,
} from '../../../lib/studio/catalogue';
import type { PhotoModeSettings } from '../../../lib/studio/studio-store';
import {
  detectSoftwareGl,
  getGlowSpriteTexture,
  getSpotlightCookieTexture,
  mulberry32,
} from './proceduralTextures';

const FLAME_VERTEX_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(uTime * 8.5 + uPhase + pos.y * 12.0) * 0.012 * vUv.y;
    pos.x += sway;
    pos.z += cos(uTime * 6.8 + uPhase) * 0.008 * vUv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLAME_FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;
  void main() {
    float flick = 0.85 + 0.15 * sin(uTime * 11.0 + uPhase);
    float core = smoothstep(0.5, 0.05, length(vec2(vUv.x - 0.5, (vUv.y - 0.25) * 0.7)));
    vec3 hot = vec3(1.0, 0.94, 0.72);
    vec3 amber = vec3(1.0, 0.56, 0.16);
    vec3 col = mix(amber, hot, core) * (1.8 * flick);
    float alpha = smoothstep(1.0, 0.15, vUv.y) * smoothstep(0.55, 0.1, abs(vUv.x - 0.5));
    gl_FragColor = vec4(col, alpha * 0.92);
  }
`;

export function CandleFlame({
  position = [0, 0, 0],
  scale = 1,
  phase = 0,
}: {
  position?: [number, number, number];
  scale?: number;
  phase?: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPhase: { value: phase },
    }),
    [phase]
  );

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.elapsedTime;
    }
  });

  return (
    <mesh position={position} scale={[scale * 0.042, scale * 0.11, scale * 0.042]}>
      <coneGeometry args={[1, 1, 7]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={FLAME_VERTEX_SHADER}
        fragmentShader={FLAME_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

interface RoomEffectsAndLightingProps {
  design: EventDesignState;
  palette: StudioPalette;
  isNightFactor: number; // 0..1
  postFxEnabled: boolean;
  qualityTier?: QualityTier;
  photoMode?: PhotoModeSettings;
}

function getMoodGrade(mood: ColorGradeMood): {
  hue: number;
  sat: number;
  brightness: number;
  contrast: number;
} {
  switch (mood) {
    case 'warm':
      return { hue: -0.02, sat: 0.08, brightness: 0.02, contrast: 0.05 };
    case 'cool':
      return { hue: 0.03, sat: -0.04, brightness: 0.0, contrast: 0.06 };
    case 'rich':
      return { hue: 0.0, sat: 0.16, brightness: -0.01, contrast: 0.11 };
    case 'neutral':
    default:
      return { hue: 0, sat: 0.02, brightness: 0, contrast: 0.03 };
  }
}

function kelvinToHexTint(kelvin: number): string {
  const k = Math.max(2400, Math.min(6200, kelvin));
  if (k <= 3200) return '#ffd7a3';
  if (k <= 4200) return '#ffebd0';
  if (k <= 5000) return '#fff5e6';
  return '#eef4ff';
}

export function RoomEffectsAndLighting({
  design,
  palette,
  isNightFactor,
  postFxEnabled,
  qualityTier = 'high',
  photoMode,
}: RoomEffectsAndLightingProps) {
  const isSoftwareGl = detectSoftwareGl();
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  const candleLight1Ref = useRef<THREE.PointLight | null>(null);
  const candleLight2Ref = useRef<THREE.PointLight | null>(null);
  const candleLight3Ref = useRef<THREE.PointLight | null>(null);
  const stageSpotRef = useRef<THREE.PointLight | null>(null);

  const glowTex = useMemo(() => getGlowSpriteTexture(), []);
  const uplightTex = useMemo(() => getSpotlightCookieTexture(), []);

  // Subtle candle flicker for the 3 nearest hero point lights
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const flickerA = 1 + Math.sin(t * 7.2) * 0.06 + Math.cos(t * 11.4) * 0.04;
    const flickerB = 1 + Math.cos(t * 6.5) * 0.06 + Math.sin(t * 9.8) * 0.04;
    const flickerC = 1 + Math.sin(t * 8.1 + 1.4) * 0.05 + Math.cos(t * 10.2) * 0.04;
    const candleBase = design.candlelight ? 2.1 + isNightFactor * 3.8 : 0.35;
    if (candleLight1Ref.current) candleLight1Ref.current.intensity = candleBase * flickerA;
    if (candleLight2Ref.current) candleLight2Ref.current.intensity = candleBase * flickerB;
    if (candleLight3Ref.current) candleLight3Ref.current.intensity = candleBase * 0.85 * flickerC;
    if (stageSpotRef.current) {
      stageSpotRef.current.intensity = 2.8 + isNightFactor * 3.5;
    }
  });

  // Sun color + intensity interpolated across Day (0) -> Golden Hour (0.5) -> Night (1.0) + lightingTempK
  const sunColor = useMemo(() => {
    const day = new THREE.Color('#fff5e6');
    const gold = new THREE.Color('#ffaa5e');
    const moon = new THREE.Color('#8096c4');
    const base =
      isNightFactor < 0.5
        ? day.clone().lerp(gold, isNightFactor * 2)
        : gold.clone().lerp(moon, (isNightFactor - 0.5) * 2);
    const tempTint = new THREE.Color(kelvinToHexTint(design.lightingTempK ?? 3400));
    return base.lerp(tempTint, 0.25);
  }, [isNightFactor, design.lightingTempK]);

  const sunIntensity =
    isNightFactor < 0.55
      ? 2.25 - isNightFactor * 2.1
      : Math.max(0.34, 1.08 - (isNightFactor - 0.55) * 1.4);

  const sunY = Math.max(5.5, 18 - isNightFactor * 12);
  const sunX = 10 + isNightFactor * 8;
  const shadowSize = qualityTier === 'ultra' ? 2048 : 1024;
  const shadowEnabled = !isSoftwareGl && qualityTier !== 'low';
  const isIndoor =
    design.venueId === 'pc-ballroom' ||
    design.venueId === 'nishat-grand' ||
    design.venueId === 'avelon-marquee' ||
    design.venueId === 'custom-hall';

  const moodGrade = getMoodGrade(design.colorMood ?? 'warm');

  // Build explicit non-null post-processing pipeline per tier
  const composerChildren = useMemo(() => {
    if (isSoftwareGl || !postFxEnabled || qualityTier === 'low') return null;

    const list: React.ReactElement[] = [];

    if (qualityTier === 'high' || qualityTier === 'ultra') {
      list.push(
        <N8AO
          key="n8ao"
          halfRes={qualityTier !== 'ultra'}
          quality={qualityTier === 'ultra' ? 'medium' : 'low'}
          aoRadius={1.4}
          intensity={1.35}
          distanceFalloff={0.8}
        />
      );
    }

    list.push(
      <Bloom
        key="bloom"
        intensity={0.32 + isNightFactor * 0.48}
        luminanceThreshold={0.9}
        luminanceSmoothing={0.22}
        mipmapBlur
      />
    );

    if (photoMode?.active) {
      list.push(
        <DepthOfField
          key="dof"
          worldFocusDistance={photoMode.focusDistance}
          worldFocusRange={4.5}
          bokehScale={photoMode.apertureBokeh}
        />
      );
    }

    list.push(
      <HueSaturation
        key="hue-sat"
        hue={moodGrade.hue}
        saturation={moodGrade.sat}
      />
    );
    list.push(
      <BrightnessContrast
        key="bright-contrast"
        brightness={moodGrade.brightness}
        contrast={moodGrade.contrast}
      />
    );

    if (qualityTier === 'high' || qualityTier === 'ultra') {
      list.push(<Noise key="grain" opacity={0.022} />);
    }

    list.push(<Vignette key="vignette" eskil={false} offset={0.24} darkness={0.36} />);
    list.push(<SMAA key="smaa" />);
    return list;
  }, [
    isSoftwareGl,
    postFxEnabled,
    qualityTier,
    isNightFactor,
    photoMode?.active,
    photoMode?.focusDistance,
    photoMode?.apertureBokeh,
    moodGrade.hue,
    moodGrade.sat,
    moodGrade.brightness,
    moodGrade.contrast,
  ]);

  return (
    <group name="effects-and-lighting">
      {/* Procedural PMREM Environment IBL adapted to venue, time of day, and palette */}
      <Environment
        key={`${design.venueId}-${Math.round(isNightFactor * 4)}-${qualityTier}`}
        frames={1}
        resolution={qualityTier === 'ultra' ? 256 : 128}
      >
        <group rotation={[-Math.PI / 3, 0, 1]}>
          {isIndoor ? (
            <>
              {/* Warm ballroom ceiling softboxes */}
              <Lightformer
                form="rect"
                intensity={2.4 - isNightFactor * 0.7}
                color="#fff0d4"
                scale={[18, 6, 1]}
                position={[0, 10, -2]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                color="#ffe4ba"
                scale={[12, 4, 1]}
                position={[0, 8, 8]}
                target={[0, 0, 0]}
              />
            </>
          ) : (
            <>
              {/* Outdoor sky dome / golden dusk gradient / night navy canopy */}
              <Lightformer
                form="circle"
                intensity={2.4 - isNightFactor * 1.4}
                color={
                  isNightFactor > 0.65
                    ? '#233252'
                    : isNightFactor > 0.3
                      ? '#ffb974'
                      : '#f7f2e8'
                }
                scale={16}
                position={[0, 10, -6]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={isNightFactor > 0.6 ? 1.8 : 0.9}
                color={isNightFactor > 0.6 ? '#ffb45c' : '#ffe9cc'}
                scale={[14, 3, 1]}
                position={[0, 2, -12]}
                target={[0, 1, 0]}
              />
            </>
          )}
          <Lightformer
            form="rect"
            intensity={1.15}
            color={palette.metalHex}
            scale={[10, 4, 1]}
            position={[-9, 3, 4]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#f5efe2"
            scale={[10, 4, 1]}
            position={[9, 4, 2]}
            target={[0, 0, 0]}
          />
        </group>
      </Environment>

      {/* Hemisphere Sky/Ground Fill */}
      <hemisphereLight
        args={[
          isNightFactor > 0.65 ? '#7c8db3' : '#f7f1e6',
          isNightFactor > 0.65 ? '#4a3d2f' : '#8b7e66',
          Math.max(0.55, 1.05 - isNightFactor * 0.45),
        ]}
      />

      {/* Shadow-Casting Key Light #1 (Sun / Moon) */}
      <directionalLight
        ref={sunRef}
        position={[sunX, sunY, 12]}
        color={sunColor}
        intensity={sunIntensity}
        castShadow={shadowEnabled}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0005}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={55}
      />

      {/* Shadow-Casting Warm Accent #2 (Stage Wash) */}
      <pointLight
        ref={stageSpotRef}
        position={[0, 5.2, -7.8]}
        color={kelvinToHexTint(design.lightingTempK ?? 3200)}
        intensity={3.5}
        distance={26}
        decay={1.4}
        castShadow={shadowEnabled && isNightFactor > 0.4}
      />

      {/* Nearest 3 Flickering Candle Point Lights */}
      <pointLight
        ref={candleLight1Ref}
        position={[-4.5, 2.2, 2.5]}
        color="#ffbe6b"
        intensity={3.0}
        distance={18}
        decay={1.6}
      />
      <pointLight
        ref={candleLight2Ref}
        position={[4.5, 2.2, 2.5]}
        color="#ffbe6b"
        intensity={3.0}
        distance={18}
        decay={1.6}
      />
      <pointLight
        ref={candleLight3Ref}
        position={[0, 1.8, 7.5]}
        color="#ffbd68"
        intensity={2.4}
        distance={14}
        decay={1.6}
      />

      {/* Uplight Wall Wash Cookies along Stage Perimeter during Dusk / Night */}
      {isNightFactor > 0.25 && (
        <group name="uplight-washes">
          {[-4.5, -1.5, 1.5, 4.5].map((ux) => (
            <sprite
              key={`uplight-${ux}`}
              position={[ux, 2.35, -10.3]}
              scale={[2.2, 4.4, 1]}
            >
              <spriteMaterial
                map={uplightTex}
                color={palette.metalHex}
                transparent
                opacity={Math.min(0.6, isNightFactor * 0.65)}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          ))}
        </group>
      )}

      {/* Subtle Fairy Haze Halo Sprites during Golden Hour & Night */}
      {isNightFactor > 0.35 && design.layerEnabled.ceiling && (
        <group name="fairy-haze-sprites">
          {[-6, 0, 6].map((hx) =>
            [-4, 3, 9].map((hz) => (
              <sprite
                key={`haze-${hx}-${hz}`}
                position={[hx, 6.2, hz]}
                scale={[2.4, 2.4, 1]}
              >
                <spriteMaterial
                  map={glowTex}
                  color="#ffd48a"
                  transparent
                  opacity={isNightFactor * 0.24}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
            ))
          )}
        </group>
      )}

      {/* Ground Contact Shadows */}
      {!isSoftwareGl && qualityTier !== 'low' && design.venueId !== 'custom-photo' && (
        <ContactShadows
          position={[0, 0.005, 0]}
          opacity={0.35}
          scale={36}
          blur={1.8}
          far={4}
          resolution={qualityTier === 'ultra' ? 512 : 256}
          frames={1}
        />
      )}

      {/* Atmospheric Particle Effects */}
      {design.petalDrop && <PetalDropEffect flowerColors={palette.flowerColors} />}
      {design.coldSparklers && <ColdSparklersEffect />}
      {design.lowFog && <LowFogEffect />}
      {design.confetti && <ConfettiEffect metalHex={palette.metalHex} />}

      {/* Weather & Seasonal Atmospheric FX (Phase 3) */}
      {!isIndoor && (design.weather === 'starry' || design.weather === 'moonlit') && (
        <StarryMoonSky weather={design.weather} isNightFactor={isNightFactor} />
      )}
      {!isIndoor && design.weather === 'rain' && <RainAndUmbrellasEffect />}
      {!isIndoor && design.season === 'spring' && (
        <SeasonalFoliageDrift mode="spring" />
      )}
      {!isIndoor && design.season === 'autumn' && (
        <SeasonalFoliageDrift mode="autumn" />
      )}
      {design.season === 'winter' && !isSoftwareGl && <LowFogEffect />}

      {/* Tiered Post-Processing Stack */}
      {composerChildren && (
        <EffectComposer multisampling={0}>{composerChildren}</EffectComposer>
      )}
    </group>
  );
}

function PetalDropEffect({ flowerColors }: { flowerColors: readonly string[] }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 95;
  const particles = useMemo(() => {
    const rand = mulberry32(2025);
    return Array.from({ length: count }).map((_, i) => ({
      x: (rand() - 0.5) * 18,
      y: rand() * 8.5 + 0.5,
      z: -8 + rand() * 20,
      speed: 0.45 + rand() * 0.55,
      swayOffset: rand() * Math.PI * 2,
      color: flowerColors[i % flowerColors.length],
    }));
  }, [flowerColors]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.y -= p.speed * delta;
      if (p.y < 0.05) p.y = 8.8;
      dummy.position.set(
        p.x + Math.sin(t * 1.4 + p.swayOffset) * 0.35,
        p.y,
        p.z + Math.cos(t * 1.1 + p.swayOffset) * 0.25
      );
      dummy.rotation.set(t * 1.2 + i, t * 0.9, p.swayOffset);
      dummy.scale.set(1.2, 0.3, 0.85);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(p.color);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <dodecahedronGeometry args={[0.075, 0]} />
      <meshStandardMaterial roughness={0.65} />
    </instancedMesh>
  );
}

function ColdSparklersEffect() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const fountainBases: Array<[number, number]> = useMemo(
    () => [
      [-2.1, -6.0],
      [2.1, -6.0],
      [-2.1, -1.5],
      [2.1, -1.5],
      [-2.1, 3.0],
      [2.1, 3.0],
      [-2.1, 7.5],
      [2.1, 7.5],
    ],
    []
  );
  const sparksPerBase = 24;
  const total = fountainBases.length * sparksPerBase;

  const sparks = useMemo(() => {
    const rand = mulberry32(991);
    return Array.from({ length: total }).map((_, idx) => ({
      baseIdx: Math.floor(idx / sparksPerBase),
      phase: rand(),
      vx: (rand() - 0.5) * 0.28,
      vz: (rand() - 0.5) * 0.28,
      maxH: 1.9 + rand() * 0.9,
      speed: 0.9 + rand() * 0.7,
    }));
  }, [total]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < total; i++) {
      const s = sparks[i];
      s.phase = (s.phase + s.speed * delta) % 1;
      const [bx, bz] = fountainBases[s.baseIdx];
      const h = s.phase * s.maxH;
      const scale = Math.max(0.05, 1 - s.phase * 0.78);
      dummy.position.set(bx + s.vx * h, 0.18 + h, bz + s.vz * h);
      dummy.scale.set(scale * 0.7, scale * 2.4, scale * 0.7);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="cold-sparklers">
      {fountainBases.map(([bx, bz], i) => (
        <mesh key={`spark-box-${i}`} position={[bx, 0.1, bz]}>
          <boxGeometry args={[0.22, 0.2, 0.22]} />
          <meshStandardMaterial color="#35342a" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <instancedMesh ref={meshRef} args={[undefined, undefined, total]} frustumCulled={false}>
        <octahedronGeometry args={[0.045, 0]} />
        <meshStandardMaterial color="#fff4d0" emissive="#ffca64" emissiveIntensity={2.6} />
      </instancedMesh>
    </group>
  );
}

function LowFogEffect() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 42;
  const puffs = useMemo(() => {
    const rand = mulberry32(414);
    return Array.from({ length: count }).map(() => ({
      x: (rand() - 0.5) * 14,
      z: -8 + rand() * 18,
      r: 1.2 + rand() * 1.4,
      phase: rand() * Math.PI * 2,
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const p = puffs[i];
      dummy.position.set(
        p.x + Math.sin(t * 0.25 + p.phase) * 0.6,
        0.12 + Math.sin(t * 0.4 + p.phase) * 0.04,
        p.z + Math.cos(t * 0.2 + p.phase) * 0.5
      );
      dummy.rotation.set(-Math.PI / 2, 0, t * 0.05 + p.phase);
      dummy.scale.set(p.r, p.r, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <circleGeometry args={[1, 14]} />
      <meshStandardMaterial
        color="#f5f3ed"
        transparent
        opacity={0.14}
        roughness={0.95}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

function ConfettiEffect({ metalHex }: { metalHex: string }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 110;
  const bits = useMemo(() => {
    const rand = mulberry32(808);
    const cols = [metalHex, '#fbf8ef', '#c9a45c', '#e6d8be'];
    return Array.from({ length: count }).map((_, i) => ({
      x: (rand() - 0.5) * 16,
      y: rand() * 8 + 0.4,
      z: -8 + rand() * 19,
      speed: 0.7 + rand() * 0.85,
      phase: rand() * Math.PI * 2,
      color: cols[i % cols.length],
    }));
  }, [metalHex]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const b = bits[i];
      b.y -= b.speed * delta;
      if (b.y < 0.06) b.y = 8.4;
      dummy.position.set(
        b.x + Math.sin(t * 2 + b.phase) * 0.25,
        b.y,
        b.z + Math.cos(t * 1.8 + b.phase) * 0.25
      );
      dummy.rotation.set(t * 2.5 + i, t * 1.9 + b.phase, t * 1.2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(b.color);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[0.09, 0.14]} />
      <meshStandardMaterial metalness={0.5} roughness={0.32} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

function StarryMoonSky({
  weather,
  isNightFactor,
}: {
  weather: 'starry' | 'moonlit';
  isNightFactor: number;
}) {
  const starRef = useRef<THREE.InstancedMesh | null>(null);
  const starCount = 120;
  const starPositions = useMemo(() => {
    const rand = mulberry32(7331);
    return Array.from({ length: starCount }).map(() => {
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.36;
      const r = 46;
      return [
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r + 6,
        Math.sin(phi) * Math.sin(theta) * r - 4,
        0.08 + rand() * 0.1,
      ] as const;
    });
  }, []);

  React.useLayoutEffect(() => {
    const mesh = starRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    starPositions.forEach(([x, y, z, s], idx) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [starPositions]);

  return (
    <group name="starry-moon-sky">
      {isNightFactor > 0.35 && (
        <instancedMesh ref={starRef} args={[undefined, undefined, starCount]}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#fff9eb" />
        </instancedMesh>
      )}
      {weather === 'moonlit' && (
        <group position={[-14, 24, -28]}>
          <mesh>
            <sphereGeometry args={[2.2, 20, 20]} />
            <meshBasicMaterial color="#f6f8ff" />
          </mesh>
          <directionalLight position={[0, 0, 0]} color="#c9d7ff" intensity={0.75} />
        </group>
      )}
    </group>
  );
}

function RainAndUmbrellasEffect() {
  const rainRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 140;
  const drops = useMemo(() => {
    const rand = mulberry32(552);
    return Array.from({ length: count }).map(() => ({
      x: (rand() - 0.5) * 28,
      y: rand() * 14,
      z: -12 + rand() * 26,
      speed: 11 + rand() * 5,
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, delta) => {
    const mesh = rainRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      d.y -= d.speed * delta;
      if (d.y < 0.2) d.y = 14;
      dummy.position.set(d.x, d.y, d.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="rain-and-umbrellas">
      <instancedMesh ref={rainRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <cylinderGeometry args={[0.012, 0.012, 0.42, 4]} />
        <meshBasicMaterial color="#d4e4f2" transparent opacity={0.42} />
      </instancedMesh>
      {/* Clear protective garden umbrellas along guest perimeter */}
      {[-9.5, 9.5].map((ux) =>
        [-4, 2, 8].map((uz) => (
          <group key={`umb-${ux}-${uz}`} position={[ux, 0, uz]}>
            <mesh position={[0, 1.5, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 3.0, 8]} />
              <meshStandardMaterial color="#b99c62" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 3.0, 0]}>
              <coneGeometry args={[1.65, 0.55, 12]} />
              <meshPhysicalMaterial
                color="#f7f4ec"
                transparent
                opacity={0.48}
                roughness={0.18}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))
      )}
    </group>
  );
}

function SeasonalFoliageDrift({ mode }: { mode: 'spring' | 'autumn' }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = 64;
  const particles = useMemo(() => {
    const rand = mulberry32(mode === 'spring' ? 303 : 909);
    const cols =
      mode === 'spring'
        ? ['#f8d8e0', '#fff2f4', '#f2b8c6']
        : ['#d4732a', '#b84924', '#e0a23b', '#8c3b1e'];
    return Array.from({ length: count }).map((_, i) => ({
      x: (rand() - 0.5) * 24,
      y: rand() * 9 + 0.5,
      z: -10 + rand() * 24,
      speed: 0.4 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
      color: cols[i % cols.length],
    }));
  }, [mode]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.y -= p.speed * delta;
      if (p.y < 0.08) p.y = 9.5;
      dummy.position.set(
        p.x + Math.sin(t * 1.1 + p.phase) * 0.55,
        p.y,
        p.z + Math.cos(t * 0.9 + p.phase) * 0.4
      );
      dummy.rotation.set(t + i, t * 0.8, p.phase);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      col.set(p.color);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <dodecahedronGeometry args={[0.07, 0]} />
      <meshStandardMaterial roughness={0.65} />
    </instancedMesh>
  );
}

