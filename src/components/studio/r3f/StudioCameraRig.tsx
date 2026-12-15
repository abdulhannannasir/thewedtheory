'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAMERA_PRESETS, type CameraPresetId } from '../../../lib/studio/catalogue';
import type { CameraMode, PhotoLensMm } from '../../../lib/studio/studio-store';
import type { CollisionAabb } from './RoomLayers';

export interface WalkJoystickState {
  forward: number; // -1..1
  strafe: number; // -1..1
  yawDelta: number; // look delta
  onInput?: () => void;
}

interface StudioCameraRigProps {
  mode: CameraMode;
  preset: CameraPresetId;
  presetNonce: number;
  photoModeActive?: boolean;
  lensMm?: PhotoLensMm;
  isDraggingProp: boolean;
  collisionBoxes: readonly CollisionAabb[];
  roomDepth: number;
  walkJoystickRef: React.MutableRefObject<WalkJoystickState>;
  onExitWalkMode: () => void;
  onTourComplete: () => void;
  onCameraSync?: (pos: [number, number, number], target: [number, number, number]) => void;
}

export function StudioCameraRig({
  mode,
  preset,
  presetNonce,
  photoModeActive = false,
  lensMm = 50,
  isDraggingProp,
  collisionBoxes,
  roomDepth,
  walkJoystickRef,
  onExitWalkMode,
  onTourComplete,
  onCameraSync,
}: StudioCameraRigProps) {
  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp || typeof persp.fov !== 'number') return;
    const nextFov = !photoModeActive
      ? 46
      : lensMm === 24
        ? 73
        : lensMm === 35
          ? 54
          : lensMm === 85
            ? 24
            : 40;
    if (Math.abs(persp.fov - nextFov) > 0.1) {
      persp.fov = nextFov;
      persp.updateProjectionMatrix();
      invalidate();
    }
  }, [camera, photoModeActive, lensMm, invalidate]);

  // Smooth animated transition state for Orbit presets
  const desiredPosRef = useRef(new THREE.Vector3(14.5, 8.2, 16.5));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 2.2, -1));
  const isTransitioningRef = useRef(false);

  // First-person walk state
  const walkYawRef = useRef(0);
  const walkPitchRef = useRef(0.02);
  const keysRef = useRef<Record<string, boolean>>({});
  const pointerDownLookRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Guided Tour CatmullRomCurve3 spline (~20 seconds)
  const tourCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.2, 16.5),
        new THREE.Vector3(0, 1.85, 11.2),
        new THREE.Vector3(-1.4, 1.8, 5.5),
        new THREE.Vector3(1.5, 1.9, 0.2),
        new THREE.Vector3(0, 2.35, -4.5),
        new THREE.Vector3(3.6, 3.0, -3.2),
      ]),
    []
  );
  const tourTargetCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.2, 6),
        new THREE.Vector3(0, 2.2, 0),
        new THREE.Vector3(0, 2.3, -6),
        new THREE.Vector3(0, 2.4, -9),
        new THREE.Vector3(0, 2.3, -9.8),
        new THREE.Vector3(0, 2.2, -9.6),
      ]),
    []
  );
  const tourProgressRef = useRef(0);

  // Respond to Camera Preset trigger
  useEffect(() => {
    const spec = CAMERA_PRESETS.find((p) => p.id === preset) ?? CAMERA_PRESETS[0];
    desiredPosRef.current.set(...spec.position);
    desiredTargetRef.current.set(...spec.target);
    isTransitioningRef.current = true;
  }, [preset, presetNonce]);

  const onTourCompleteRef = useRef(onTourComplete);
  onTourCompleteRef.current = onTourComplete;

  // Set starting position when switching to Walk or Tour modes
  useEffect(() => {
    walkJoystickRef.current.onInput = invalidate;
    if (mode === 'walk') {
      camera.position.set(0, 1.6, 10.5);
      walkYawRef.current = 0;
      walkPitchRef.current = 0.02;
      camera.lookAt(0, 1.6 + Math.sin(0.02) * 6, 10.5 - 6);
      invalidate();
    } else if (mode === 'tour') {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        camera.position.set(2.8, 2.3, -1.8);
        camera.lookAt(0, 2.4, -9.6);
        onTourCompleteRef.current();
        return;
      }
      tourProgressRef.current = 0;
    }
  }, [mode, camera, invalidate, walkJoystickRef]);

  const onExitWalkModeRef = useRef(onExitWalkMode);
  onExitWalkModeRef.current = onExitWalkMode;

  // Keyboard & pointer-drag look for Walk mode
  useEffect(() => {
    if (mode !== 'walk') return;
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      invalidate();
      if (e.code === 'Escape') {
        e.preventDefault();
        onExitWalkModeRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      pointerDownLookRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDownLookRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      walkYawRef.current -= dx * 0.0045;
      walkPitchRef.current = Math.max(-0.45, Math.min(0.65, walkPitchRef.current - dy * 0.0035));
      invalidate();
    };
    const onPointerUp = () => {
      pointerDownLookRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      keysRef.current = {};
      pointerDownLookRef.current = false;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [mode, gl.domElement, invalidate]);

  useFrame((state, delta) => {
    const dt = Math.min(0.08, delta);

    if (mode === 'orbit') {
      if (isTransitioningRef.current && controlsRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPosRef.current.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPosRef.current.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPosRef.current.z, 6.5, dt);
        controlsRef.current.target.x = THREE.MathUtils.damp(
          controlsRef.current.target.x,
          desiredTargetRef.current.x,
          6.5,
          dt
        );
        controlsRef.current.target.y = THREE.MathUtils.damp(
          controlsRef.current.target.y,
          desiredTargetRef.current.y,
          6.5,
          dt
        );
        controlsRef.current.target.z = THREE.MathUtils.damp(
          controlsRef.current.target.z,
          desiredTargetRef.current.z,
          6.5,
          dt
        );
        controlsRef.current.update();
        if (camera.position.distanceTo(desiredPosRef.current) < 0.06) {
          isTransitioningRef.current = false;
        } else {
          state.invalidate();
        }
      }
      if (onCameraSync && controlsRef.current) {
        onCameraSync(
          [camera.position.x, camera.position.y, camera.position.z],
          [controlsRef.current.target.x, controlsRef.current.target.y, controlsRef.current.target.z]
        );
      }
      return;
    }

    if (mode === 'tour') {
      tourProgressRef.current += dt / 20;
      const u = Math.min(1, tourProgressRef.current);
      const pos = tourCurve.getPointAt(u);
      const tgt = tourTargetCurve.getPointAt(u);
      camera.position.copy(pos);
      camera.lookAt(tgt);
      if (u >= 1) {
        onTourComplete();
      }
      return;
    }

    if (mode === 'walk') {
      const k = keysRef.current;
      const joy = walkJoystickRef.current;

      // Apply joystick yaw rotation if active
      if (joy.yawDelta !== 0) {
        walkYawRef.current -= joy.yawDelta * dt * 1.8;
      }

      const fwdInput =
        (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + joy.forward;
      const strafeInput =
        (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + joy.strafe;

      const yaw = walkYawRef.current;
      const forwardDir = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const rightDir = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

      const moveSpeed = 4.6 * dt;
      let nextX = camera.position.x + (forwardDir.x * fwdInput + rightDir.x * strafeInput) * moveSpeed;
      let nextZ = camera.position.z + (forwardDir.z * fwdInput + rightDir.z * strafeInput) * moveSpeed;

      // Room outer boundary clamp
      const maxZ = roomDepth / 2 + 2;
      nextX = Math.max(-13.8, Math.min(13.8, nextX));
      nextZ = Math.max(-13.5, Math.min(maxZ, nextZ));

      // AABB collision resolution against stage & guest tables
      const margin = 0.45;
      for (const box of collisionBoxes) {
        if (
          nextX > box.minX - margin &&
          nextX < box.maxX + margin &&
          nextZ > box.minZ - margin &&
          nextZ < box.maxZ + margin
        ) {
          const prevXBlocked =
            camera.position.x > box.minX - margin && camera.position.x < box.maxX + margin;
          if (prevXBlocked) {
            nextZ = camera.position.z;
          } else {
            nextX = camera.position.x;
          }
        }
      }

      camera.position.set(nextX, 1.6, nextZ);
      const lookTarget = new THREE.Vector3(
        nextX - Math.sin(yaw) * Math.cos(walkPitchRef.current) * 6,
        1.6 + Math.sin(walkPitchRef.current) * 6,
        nextZ - Math.cos(yaw) * Math.cos(walkPitchRef.current) * 6
      );
      camera.lookAt(lookTarget);
      if (
        Math.abs(fwdInput) > 0.01 ||
        Math.abs(strafeInput) > 0.01 ||
        Math.abs(joy.yawDelta) > 0.01
      ) {
        state.invalidate();
      }
    }
  });

  if (mode !== 'orbit') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingProp}
      enableDamping
      dampingFactor={0.07}
      minDistance={3.2}
      maxDistance={28}
      maxPolarAngle={Math.PI * 0.485}
      minPolarAngle={0.08}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}
