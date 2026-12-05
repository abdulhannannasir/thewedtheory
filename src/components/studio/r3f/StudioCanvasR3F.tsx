'use client';

import React, {
  Component,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import {
  STUDIO_VENUES,
  resolveActivePalette,
  type CameraPresetId,
  type EventDesignState,
  type QualityTier,
} from '../../../lib/studio/catalogue';
import { describeDesignInWords, roomDepthForGuests } from '../../../lib/studio/studio-manifest';
import {
  DEFAULT_PHOTO_MODE,
  type CameraMode,
  type PhotoModeSettings,
  type SelectableLayerId,
} from '../../../lib/studio/studio-store';
import { detectSoftwareGl, isWebGlAvailable } from './proceduralTextures';
import { VenueEnvironment } from './VenueEnvironment';
import { StageStructures, getStageFloralAnchors } from './StageStructures';
import {
  RoomLayers,
  getCollisionBoxes,
  getRoomLayerFloralAnchors,
} from './RoomLayers';
import { InstancedBotanicals } from './InstancedBotanicals';
import { RoomEffectsAndLighting } from './RoomEffectsAndLighting';
import { StudioCameraRig, type WalkJoystickState } from './StudioCameraRig';
import { MonogramLayer } from './MonogramLayer';

export interface StudioCanvasHandle {
  captureScreenshot: (opts?: { width?: number; watermark?: boolean; title?: string }) => string | null;
  capturePanorama: () => string | null;
  getCanvasElement: () => HTMLCanvasElement | null;
}

interface WebGlErrorBoundaryProps {
  onReset: () => void;
  onLowerQuality?: () => void;
  description: string;
  children: React.ReactNode;
}

class WebGlErrorBoundary extends Component<
  WebGlErrorBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#23211b] p-6 text-center text-[#f1e9dc]">
          <p className="font-serif text-xl font-light max-w-md">{WEBGL_UNAVAILABLE_TEXT}</p>
          <p className="mt-2 font-studio text-xs text-[#f1e9dc]/75">{this.props.description}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onReset();
              }}
              className="min-h-[44px] rounded-full bg-[#2f3b2b] px-4 py-2 font-studio text-xs text-[#f1e9dc] border border-[#c9a45c]"
            >
              Reset view
            </button>
            {this.props.onLowerQuality && (
              <button
                type="button"
                onClick={() => {
                  this.props.onLowerQuality?.();
                  this.setState({ hasError: false });
                }}
                className="min-h-[44px] rounded-full border border-[#ddd8cc]/40 px-4 py-2 font-studio text-xs text-[#f1e9dc]"
              >
                Lower quality
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface StudioSceneContentsProps {
  design: EventDesignState;
  beforeAfterHideDecor: boolean;
  cameraMode: CameraMode;
  cameraPreset: CameraPresetId;
  cameraPresetNonce: number;
  selectedLayer: SelectableLayerId | null;
  selectedPropId: string | null;
  walkJoystickRef: React.MutableRefObject<WalkJoystickState>;
  postFxEnabled: boolean;
  qualityTier?: QualityTier;
  photoMode?: PhotoModeSettings;
  onSelectLayer: (layer: SelectableLayerId | null) => void;
  onSelectProp: (instanceId: string | null) => void;
  onMoveProp: (instanceId: string, x: number, z: number) => void;
  onExitWalkMode: () => void;
  onTourComplete: () => void;
  onCameraSync?: (pos: [number, number, number], target: [number, number, number]) => void;
  onTapFocusDistance?: (meters: number) => void;
  disableCameraRig?: boolean;
}

export function StudioSceneContents({
  design,
  beforeAfterHideDecor,
  cameraMode,
  cameraPreset,
  cameraPresetNonce,
  selectedLayer,
  selectedPropId,
  walkJoystickRef,
  postFxEnabled,
  qualityTier = 'high',
  photoMode = DEFAULT_PHOTO_MODE,
  onSelectLayer,
  onSelectProp,
  onMoveProp,
  onExitWalkMode,
  onTourComplete,
  onCameraSync,
  onTapFocusDistance,
  disableCameraRig = false,
}: StudioSceneContentsProps) {
  const [isDraggingProp, setIsDraggingProp] = useState(false);
  const { invalidate, gl, scene, camera } = useThree();

  useEffect(() => {
    gl.toneMappingExposure = photoMode.active ? photoMode.exposure : 1.04;
    invalidate();
  }, [
    design,
    beforeAfterHideDecor,
    cameraMode,
    cameraPreset,
    cameraPresetNonce,
    selectedLayer,
    selectedPropId,
    qualityTier,
    photoMode,
    gl,
    invalidate,
  ]);

  // Keep fresh render hook on demand before screenshots, 360 panorama capture & draw call verification
  useEffect(() => {
    const dom = gl.domElement as HTMLCanvasElement & {
      __twtRenderNow?: () => void;
      __twtCapturePanorama?: () => string | null;
      __twtGetRenderStats?: () => { calls: number; triangles: number };
    };
    dom.__twtRenderNow = () => gl.render(scene, camera);
    dom.__twtGetRenderStats = () => {
      gl.render(scene, camera);
      return {
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      };
    };
    dom.__twtCapturePanorama = () => {
      try {
        const panelW = 256;
        const panelH = 256;
        const strip = document.createElement('canvas');
        strip.width = panelW * 4;
        strip.height = panelH;
        const ctx = strip.getContext('2d');
        if (!ctx) return null;

        const panoCam = new THREE.PerspectiveCamera(90, 1, 0.1, 140);
        panoCam.position.set(0, 1.85, 2.2);
        const yaws = [0, -Math.PI / 2, -Math.PI, Math.PI / 2];

        const prevSize = new THREE.Vector2();
        gl.getSize(prevSize);
        const prevPR = gl.getPixelRatio();
        gl.setPixelRatio(1);
        gl.setSize(panelW, panelH, false);

        yaws.forEach((yaw, idx) => {
          panoCam.rotation.set(0, yaw, 0, 'YXZ');
          panoCam.updateMatrixWorld();
          gl.render(scene, panoCam);
          ctx.drawImage(gl.domElement, idx * panelW, 0, panelW, panelH);
        });

        gl.setPixelRatio(prevPR);
        gl.setSize(prevSize.x, prevSize.y, false);
        gl.render(scene, camera);
        return strip.toDataURL('image/jpeg', 0.88);
      } catch {
        return null;
      }
    };
    return () => {
      delete dom.__twtRenderNow;
      delete dom.__twtCapturePanorama;
      delete dom.__twtGetRenderStats;
    };
  }, [gl, scene, camera]);

  const venue = useMemo(
    () => STUDIO_VENUES.find((v) => v.id === design.venueId) ?? STUDIO_VENUES[0],
    [design.venueId]
  );
  const palette = useMemo(
    () => resolveActivePalette(design),
    [design]
  );

  const isNightFactor = Math.max(0, Math.min(1, design.dayToNight / 100));
  const roomDepth = useMemo(
    () =>
      roomDepthForGuests(
        design.guests,
        design.venueId === 'custom-hall' ? design.customHall?.lengthM : undefined
      ),
    [design.guests, design.venueId, design.customHall?.lengthM]
  );
  const collisionBoxes = useMemo(() => getCollisionBoxes(design), [design]);

  const floralAnchors = useMemo(() => {
    if (beforeAfterHideDecor) return [];
    return [...getStageFloralAnchors(design), ...getRoomLayerFloralAnchors(design)];
  }, [beforeAfterHideDecor, design]);

  return (
    <group
      onClick={(e) => {
        if (photoMode.active && onTapFocusDistance) {
          e.stopPropagation();
          const dist = Math.max(2, Math.min(35, Number(e.distance.toFixed(1))));
          onTapFocusDistance(dist);
        }
      }}
    >
      <RoomEffectsAndLighting
        design={design}
        palette={palette}
        isNightFactor={isNightFactor}
        postFxEnabled={postFxEnabled}
        qualityTier={qualityTier}
        photoMode={photoMode}
      />

      <VenueEnvironment
        venue={venue}
        palette={palette}
        design={design}
        roomDepth={roomDepth}
        isNightFactor={isNightFactor}
      />

      {!beforeAfterHideDecor && (
        <>
          <StageStructures
            design={design}
            palette={palette}
            isNightFactor={isNightFactor}
            selected={selectedLayer === 'stage'}
            onSelectStage={() => {
              if (photoMode.active) return;
              onSelectProp(null);
              onSelectLayer('stage');
            }}
          />

          <RoomLayers
            design={design}
            palette={palette}
            isNightFactor={isNightFactor}
            qualityTier={qualityTier}
            selectedPropId={photoMode.active ? null : selectedPropId}
            onSelectLayer={(layer) => {
              if (photoMode.active) return;
              onSelectProp(null);
              onSelectLayer(layer);
            }}
            onSelectProp={(id) => {
              if (photoMode.active) return;
              onSelectLayer(null);
              onSelectProp(id);
            }}
            onMoveProp={onMoveProp}
            onDragStateChange={setIsDraggingProp}
          />

          <InstancedBotanicals
            anchors={floralAnchors}
            density={design.floralDensity}
            palette={palette}
            qualityTier={qualityTier}
          />

          <MonogramLayer
            design={design}
            palette={palette}
            isNightFactor={isNightFactor}
          />
        </>
      )}

      {!disableCameraRig && (
        <StudioCameraRig
          mode={cameraMode}
          preset={cameraPreset}
          presetNonce={cameraPresetNonce}
          photoModeActive={photoMode.active}
          lensMm={photoMode.lensMm}
          isDraggingProp={isDraggingProp}
          collisionBoxes={collisionBoxes}
          roomDepth={roomDepth}
          walkJoystickRef={walkJoystickRef}
          onExitWalkMode={onExitWalkMode}
          onTourComplete={onTourComplete}
          onCameraSync={onCameraSync}
        />
      )}
    </group>
  );
}

interface StudioCanvasR3FProps {
  design: EventDesignState;
  beforeAfterHideDecor: boolean;
  cameraMode: CameraMode;
  cameraPreset: CameraPresetId;
  cameraPresetNonce: number;
  selectedLayer: SelectableLayerId | null;
  selectedPropId: string | null;
  qualityTier?: QualityTier;
  photoMode?: PhotoModeSettings;
  onSelectLayer: (layer: SelectableLayerId | null) => void;
  onSelectProp: (instanceId: string | null) => void;
  onMoveProp: (instanceId: string, x: number, z: number) => void;
  onExitWalkMode: () => void;
  onTourComplete: () => void;
  onTapFocusDistance?: (meters: number) => void;
  onLowerQuality?: () => void;
  onResetView?: () => void;
  paused?: boolean;
}

const WEBGL_UNAVAILABLE_TEXT =
  '3D preview needs WebGL, which this browser has switched off. The choices, manifest and proposal still work.';

export const StudioCanvasR3F = React.forwardRef<StudioCanvasHandle, StudioCanvasR3FProps>(
  function StudioCanvasR3F(props, ref) {
    const {
      design,
      beforeAfterHideDecor,
      cameraMode,
      cameraPreset,
      cameraPresetNonce,
      selectedLayer,
      selectedPropId,
      qualityTier = 'high',
      photoMode = DEFAULT_PHOTO_MODE,
      onSelectLayer,
      onSelectProp,
      onMoveProp,
      onExitWalkMode,
      onTourComplete,
      onTapFocusDistance,
      onLowerQuality,
      onResetView,
      paused = false,
    } = props;

    const isSoftwareGl = detectSoftwareGl();
    const webglOk = isWebGlAvailable();
    const glRef = useRef<THREE.WebGLRenderer | null>(null);
    const [postFxEnabled, setPostFxEnabled] = useState(!isSoftwareGl);
    const [contextLost, setContextLost] = useState(false);
    const [canvasEpoch, setCanvasEpoch] = useState(0);
    const [isDocHidden, setIsDocHidden] = useState(
      typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
    );
    const walkJoystickRef = useRef<WalkJoystickState>({ forward: 0, strafe: 0, yawDelta: 0 });
    const [joyThumb, setJoyThumb] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

    useEffect(() => {
      const onVis = () => setIsDocHidden(document.visibilityState === 'hidden');
      document.addEventListener('visibilitychange', onVis);
      return () => document.removeEventListener('visibilitychange', onVis);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        captureScreenshot: (opts) => {
          const renderer = glRef.current;
          if (!renderer) return null;
          try {
            const src = renderer.domElement as HTMLCanvasElement & { __twtRenderNow?: () => void };
            src.__twtRenderNow?.();
            const targetW = opts?.width;
            const watermark = Boolean(opts?.watermark);
            if (!targetW && !watermark) {
              return src.toDataURL('image/png');
            }
            const aspect = src.height > 0 ? src.width / src.height : 16 / 9;
            const w = targetW || src.width;
            const h = Math.round(w / aspect);
            const outCanvas = document.createElement('canvas');
            outCanvas.width = w;
            outCanvas.height = h;
            const ctx = outCanvas.getContext('2d');
            if (!ctx) return src.toDataURL('image/png');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(src, 0, 0, w, h);

            if (watermark) {
              const pad = Math.round(w * 0.03);
              ctx.fillStyle = 'rgba(29, 28, 23, 0.45)';
              ctx.fillRect(0, h - Math.round(h * 0.085), w, Math.round(h * 0.085));
              ctx.fillStyle = '#f1e9dc';
              ctx.font = `300 ${Math.max(16, Math.round(w * 0.015))}px "Cormorant Garamond", Georgia, serif`;
              ctx.fillText(
                `The Wed Theory · Design Studio${opts?.title ? `  |  ${opts.title}` : ''}`,
                pad,
                h - Math.round(h * 0.032)
              );
              ctx.fillStyle = '#c9a45c';
              ctx.font = `400 ${Math.max(11, Math.round(w * 0.009))}px "Jost", sans-serif`;
              ctx.textAlign = 'right';
              ctx.fillText('LAHORE · BESPOKE EVENT ARCHITECTURE', w - pad, h - Math.round(h * 0.034));
            }
            return outCanvas.toDataURL('image/png');
          } catch {
            return null;
          }
        },
        capturePanorama: () => {
          const renderer = glRef.current;
          if (!renderer) return null;
          const src = renderer.domElement as HTMLCanvasElement & {
            __twtCapturePanorama?: () => string | null;
          };
          return src.__twtCapturePanorama?.() ?? null;
        },
        getCanvasElement: () => glRef.current?.domElement ?? null,
      }),
      []
    );

    const hasContinuousMotion =
      cameraMode === 'tour' ||
      design.petalDrop ||
      design.coldSparklers ||
      design.lowFog ||
      design.confetti ||
      design.weather === 'rain' ||
      (!isSoftwareGl && qualityTier !== 'low' && (design.candlelight || design.season === 'spring' || design.season === 'autumn'));

    const sceneDescription = useMemo(() => describeDesignInWords(design), [design]);

    const handleJoystickPointer = useCallback((clientX: number, clientY: number, rect: DOMRect) => {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width / 2 - 12;
      const dx = Math.max(-maxR, Math.min(maxR, clientX - cx));
      const dy = Math.max(-maxR, Math.min(maxR, clientY - cy));
      setJoyThumb({ x: dx, y: dy });
      walkJoystickRef.current.strafe = dx / maxR;
      walkJoystickRef.current.forward = -dy / maxR;
      walkJoystickRef.current.yawDelta = (dx / maxR) * 0.65;
      walkJoystickRef.current.onInput?.();
    }, []);

    const resetJoystick = useCallback(() => {
      setJoyThumb({ x: 0, y: 0 });
      walkJoystickRef.current.forward = 0;
      walkJoystickRef.current.strafe = 0;
      walkJoystickRef.current.yawDelta = 0;
    }, []);

    const fallbackBox = (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#23211b] p-6 text-center text-[#f1e9dc]">
        <p className="font-serif text-xl font-light max-w-md">{WEBGL_UNAVAILABLE_TEXT}</p>
        <p className="mt-2 font-studio text-xs text-[#f1e9dc]/75">{sceneDescription}</p>
      </div>
    );

    if (!webglOk) return fallbackBox;

    const shadowConfig =
      isSoftwareGl || qualityTier === 'low'
        ? false
        : qualityTier === 'medium'
          ? { type: THREE.PCFSoftShadowMap }
          : { type: THREE.VSMShadowMap };

    const targetDpr: [number, number] | number = isSoftwareGl
      ? 1
      : qualityTier === 'low'
        ? 1
        : qualityTier === 'ultra'
          ? [1.25, 2]
          : [1, 1.75];

    return (
      <div className="relative h-full w-full select-none bg-[#1d1c17]">
        <WebGlErrorBoundary
          description={sceneDescription}
          onReset={() => {
            onResetView?.();
            setCanvasEpoch((e) => e + 1);
          }}
          onLowerQuality={onLowerQuality}
        >
          <Canvas
            key={canvasEpoch}
            aria-label={sceneDescription}
            role="img"
            shadows={shadowConfig}
            dpr={targetDpr}
            frameloop={paused || isDocHidden ? 'never' : hasContinuousMotion ? 'always' : 'demand'}
            camera={{ position: [14.5, 8.2, 16.5], fov: 46, near: 0.1, far: 140 }}
            gl={{
              preserveDrawingBuffer: true,
              antialias: !isSoftwareGl,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: photoMode.active ? photoMode.exposure : 1.04,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              glRef.current = gl;
              const canvas = gl.domElement;
              const onLost = (ev: Event) => {
                ev.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => {
                setContextLost(false);
              };
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
            }}
            onPointerMissed={() => {
              onSelectProp(null);
              onSelectLayer(null);
            }}
          >
            {!isSoftwareGl && <AdaptiveDpr pixelated />}
            {!isSoftwareGl && qualityTier !== 'low' && (
              <PerformanceMonitor
                onDecline={() => setPostFxEnabled(false)}
                onIncline={() => setPostFxEnabled(true)}
              />
            )}

            <StudioSceneContents
              design={design}
              beforeAfterHideDecor={beforeAfterHideDecor}
              cameraMode={cameraMode}
              cameraPreset={cameraPreset}
              cameraPresetNonce={cameraPresetNonce}
              selectedLayer={selectedLayer}
              selectedPropId={selectedPropId}
              walkJoystickRef={walkJoystickRef}
              postFxEnabled={postFxEnabled}
              qualityTier={qualityTier}
              photoMode={photoMode}
              onSelectLayer={onSelectLayer}
              onSelectProp={onSelectProp}
              onMoveProp={onMoveProp}
              onExitWalkMode={onExitWalkMode}
              onTourComplete={onTourComplete}
              onTapFocusDistance={onTapFocusDistance}
            />
          </Canvas>
        </WebGlErrorBoundary>

        {/* Walk-through Mode Instructions & Touch Virtual Joystick Overlay */}
        {cameraMode === 'walk' && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between">
            <div className="pointer-events-auto rounded-full border border-[#c9a45c] bg-[#2f3b2b] px-3.5 py-1.5 font-studio text-[11px] text-[#f1e9dc]">
              Walk-through · WASD / Drag to look ·{' '}
              <button
                type="button"
                onClick={onExitWalkMode}
                className="underline underline-offset-2 text-[#c9a45c] font-medium"
              >
                Exit (Esc)
              </button>
            </div>

            <div
              role="application"
              aria-label="Walk-through touch joystick"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handleJoystickPointer(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pointerType === 'mouse') return;
                handleJoystickPointer(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
              }}
              onPointerUp={resetJoystick}
              onPointerCancel={resetJoystick}
              className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-[#c9a45c]/70 bg-[#2f3b2b]/90"
            >
              <div
                style={{ transform: `translate(${joyThumb.x}px, ${joyThumb.y}px)` }}
                className="h-9 w-9 rounded-full bg-[#c9a45c]"
              />
            </div>
          </div>
        )}

        {/* Guided Tour Banner */}
        {cameraMode === 'tour' && (
          <div className="absolute bottom-3 left-3 flex items-center gap-3 rounded-full border border-[#c9a45c] bg-[#2f3b2b] px-4 py-1.5 font-studio text-xs text-[#f1e9dc]">
            <span>Guided room tour playing…</span>
            <button
              type="button"
              onClick={onExitWalkMode}
              className="text-[#c9a45c] underline underline-offset-2"
            >
              Stop tour
            </button>
          </div>
        )}

        {/* WebGL Context Lost Recovery Overlay */}
        {contextLost && (
          <div
            role="alert"
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1d1c17]/95 p-6 text-center text-[#f1e9dc]"
          >
            <p className="font-serif text-xl font-light">
              3D graphics context paused to free device memory.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setContextLost(false);
                  onResetView?.();
                  setCanvasEpoch((e) => e + 1);
                }}
                className="min-h-[44px] rounded-full border border-[#c9a45c] bg-[#2f3b2b] px-4 py-2 font-studio text-xs text-[#f1e9dc]"
              >
                Reset view
              </button>
              {onLowerQuality && (
                <button
                  type="button"
                  onClick={() => {
                    onLowerQuality();
                    setContextLost(false);
                    setCanvasEpoch((e) => e + 1);
                  }}
                  className="min-h-[44px] rounded-full border border-[#ddd8cc]/40 px-4 py-2 font-studio text-xs text-[#f1e9dc]"
                >
                  Lower quality
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
);
