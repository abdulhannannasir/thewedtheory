'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { EventDesignState } from '../../../lib/studio/catalogue';
import { describeDesignInWords } from '../../../lib/studio/studio-manifest';
import { StudioSceneContents } from './StudioCanvasR3F';
import { detectSoftwareGl, isWebGlAvailable } from './proceduralTextures';
import type { WalkJoystickState } from './StudioCameraRig';

interface SharedCamRef {
  pos: [number, number, number];
  target: [number, number, number];
  leader: 'A' | 'B' | null;
  invalidators: Partial<Record<'A' | 'B', () => void>>;
}

function SyncedSlaveRig({
  id,
  designKey,
  sharedRef,
}: {
  id: 'A' | 'B';
  designKey: string;
  sharedRef: React.MutableRefObject<SharedCamRef>;
}) {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  React.useEffect(() => {
    sharedRef.current.invalidators[id] = invalidate;
    const raf = requestAnimationFrame(() => invalidate());
    const t1 = window.setTimeout(() => invalidate(), 80);
    const t2 = window.setTimeout(() => invalidate(), 240);
    const t3 = window.setTimeout(() => invalidate(), 520);
    invalidate();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      delete sharedRef.current.invalidators[id];
    };
  }, [id, designKey, invalidate, sharedRef]);

  useFrame(() => {
    if (!controlsRef.current) return;
    if (sharedRef.current.leader === id) {
      sharedRef.current.pos = [camera.position.x, camera.position.y, camera.position.z];
      sharedRef.current.target = [
        controlsRef.current.target.x,
        controlsRef.current.target.y,
        controlsRef.current.target.z,
      ];
      const peerId = id === 'A' ? 'B' : 'A';
      sharedRef.current.invalidators[peerId]?.();
    } else if (sharedRef.current.leader !== null) {
      camera.position.set(...sharedRef.current.pos);
      controlsRef.current.target.set(...sharedRef.current.target);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3.5}
      maxDistance={28}
      maxPolarAngle={Math.PI * 0.485}
      onStart={() => {
        sharedRef.current.leader = id;
      }}
      onChange={() => {
        invalidate();
        const peerId = id === 'A' ? 'B' : 'A';
        sharedRef.current.invalidators[peerId]?.();
      }}
      onEnd={() => {
        if (sharedRef.current.leader === id) {
          sharedRef.current.leader = null;
        }
      }}
    />
  );
}

interface SplitDuelCanvasR3FProps {
  designA: EventDesignState;
  designB: EventDesignState;
  thumbnailA?: string | null;
  thumbnailB?: string | null;
}

export function SplitDuelCanvasR3F({
  designA,
  designB,
  thumbnailA,
  thumbnailB,
}: SplitDuelCanvasR3FProps) {
  const webglOk = isWebGlAvailable();
  const isSoftwareGl = detectSoftwareGl();
  const sharedRef = useRef<SharedCamRef>({
    pos: [12, 7.2, 14.5],
    target: [0, 2.2, -1],
    leader: null,
    invalidators: {},
  });
  const dummyJoyRef = useRef<WalkJoystickState>({ forward: 0, strafe: 0, yawDelta: 0 });
  const noop = () => {};

  if (!webglOk) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { label: 'Concept A', thumb: thumbnailA, desc: describeDesignInWords(designA) },
          { label: 'Concept B', thumb: thumbnailB, desc: describeDesignInWords(designB) },
        ].map((item) => (
          <div
            key={item.label}
            className="flex h-48 flex-col items-center justify-center rounded-lg border border-line bg-[#23211b] p-4 text-center text-[#f1e9dc]"
          >
            {item.thumb ? (
              <img src={item.thumb} alt={item.desc} className="h-full w-full object-cover rounded" />
            ) : (
              <p className="font-studio text-xs">{item.desc}</p>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {(
        [
          { id: 'A' as const, design: designA },
          { id: 'B' as const, design: designB },
        ]
      ).map(({ id, design }) => (
        <div
          key={id}
          className="relative h-56 overflow-hidden rounded-[var(--radius)] border border-line bg-[#1d1c17] sm:h-64"
        >
          <span className="pointer-events-none absolute left-3 top-2.5 z-10 rounded-full bg-[#2f3b2b] px-2.5 py-0.5 font-studio text-[11px] font-medium text-[#f1e9dc]">
            Concept {id}
          </span>
          <Canvas
            aria-label={`Concept ${id}: ${describeDesignInWords(design)}`}
            dpr={isSoftwareGl ? 1 : [1, 1.5]}
            frameloop={isSoftwareGl ? 'demand' : 'always'}
            camera={{ position: [12, 7.2, 14.5], fov: 46, near: 0.1, far: 140 }}
            gl={{
              antialias: !isSoftwareGl,
              preserveDrawingBuffer: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }}
            onCreated={({ gl, invalidate }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              invalidate();
            }}
          >
            <StudioSceneContents
              design={design}
              beforeAfterHideDecor={false}
              cameraMode="orbit"
              cameraPreset="overview"
              cameraPresetNonce={0}
              selectedLayer={null}
              selectedPropId={null}
              walkJoystickRef={dummyJoyRef}
              postFxEnabled={false}
              disableCameraRig
              onSelectLayer={noop}
              onSelectProp={noop}
              onMoveProp={noop}
              onExitWalkMode={noop}
              onTourComplete={noop}
            />
            <SyncedSlaveRig
              id={id}
              designKey={`${design.id}:${design.venueId}:${design.vibeId}:${design.paletteId}:${design.stageId}`}
              sharedRef={sharedRef}
            />
          </Canvas>
        </div>
      ))}
    </div>
  );
}
