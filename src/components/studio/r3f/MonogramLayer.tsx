'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import type {
  EventDesignState,
  MonogramConfig,
  MonogramFontId,
  MonogramFrameId,
  StudioPalette,
} from '../../../lib/studio/catalogue';

function getFontFamily(fontId: MonogramFontId): string {
  switch (fontId) {
    case 'script':
      return '"Mrs Saint Delafield", "Cormorant Garamond", cursive, serif';
    case 'sans':
      return '"Jost", system-ui, sans-serif';
    case 'serif':
    default:
      return '"Cormorant Garamond", Georgia, serif';
  }
}

function drawFramePath(
  ctx: CanvasRenderingContext2D,
  frameId: MonogramFrameId,
  cx: number,
  cy: number,
  r: number,
  strokeHex: string
) {
  ctx.save();
  ctx.strokeStyle = strokeHex;
  ctx.fillStyle = strokeHex;
  ctx.lineWidth = Math.max(4, r * 0.032);

  switch (frameId) {
    case 'double-ring': {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = Math.max(2, r * 0.015);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'octagon': {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = cx + Math.cos(a) * r * 0.88;
        const py = cy + Math.sin(a) * r * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'hex-frame': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = cx + Math.cos(a) * r * 0.88;
        const py = cy + Math.sin(a) * r * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'diamond': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.92);
      ctx.lineTo(cx + r * 0.92, cy);
      ctx.lineTo(cx, cy + r * 0.92);
      ctx.lineTo(cx - r * 0.92, cy);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'mughal-arch':
    case 'arch-crown': {
      const w = r * 0.78;
      const top = cy - r * 0.86;
      const bot = cy + r * 0.78;
      ctx.beginPath();
      ctx.moveTo(cx - w, bot);
      ctx.lineTo(cx - w, cy - r * 0.1);
      ctx.quadraticCurveTo(cx - w, cy - r * 0.68, cx, top);
      ctx.quadraticCurveTo(cx + w, cy - r * 0.68, cx + w, cy - r * 0.1);
      ctx.lineTo(cx + w, bot);
      ctx.closePath();
      ctx.stroke();
      if (frameId === 'arch-crown') {
        ctx.beginPath();
        ctx.arc(cx, top - r * 0.08, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'botanical-oval': {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.74, r * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const lx = cx + Math.cos(a) * r * 0.74;
        const ly = cy + Math.sin(a) * r * 0.9;
        ctx.beginPath();
        ctx.ellipse(lx, ly, r * 0.045, r * 0.02, a + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'scallop-seal': {
      ctx.beginPath();
      const lobes = 16;
      for (let i = 0; i <= lobes * 8; i++) {
        const a = (i / (lobes * 8)) * Math.PI * 2;
        const rad = r * (0.82 + Math.sin(a * lobes) * 0.06);
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'minimal-crest': {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.52, cy - r * 0.62);
      ctx.lineTo(cx + r * 0.52, cy - r * 0.62);
      ctx.moveTo(cx - r * 0.52, cy + r * 0.62);
      ctx.lineTo(cx + r * 0.52, cy + r * 0.62);
      ctx.stroke();
      break;
    }
    case 'wreath':
    default: {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.84, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.84, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const lx = cx + Math.cos(a) * r * 0.85;
        const ly = cy + Math.sin(a) * r * 0.85;
        ctx.beginPath();
        ctx.ellipse(lx, ly, r * 0.055, r * 0.024, a + Math.PI / 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

export function renderMonogramToCanvas(
  canvas: HTMLCanvasElement,
  monogram: MonogramConfig,
  accentHex: string,
  mode: 'gobo' | 'plaque'
) {
  const size = canvas.width;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;
  ctx.clearRect(0, 0, size, size);

  if (mode === 'gobo') {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.12);
    grad.addColorStop(0, 'rgba(255, 244, 214, 0.32)');
    grad.addColorStop(0.75, 'rgba(255, 232, 180, 0.14)');
    grad.addColorStop(1, 'rgba(255, 232, 180, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.fillStyle = '#f8f5ec';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(3, size * 0.01);
    ctx.strokeRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92);
  }

  const inkColor = mode === 'gobo' ? '#fff4d4' : accentHex;
  const textColor = mode === 'gobo' ? '#fff7e4' : '#35342a';

  drawFramePath(ctx, monogram.frameId, cx, cy, r, inkColor);

  const fontStack = getFontFamily(monogram.fontId);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;

  const initials = (monogram.initials || 'Z & A').slice(0, 9);
  const initFontSize = monogram.fontId === 'script' ? size * 0.19 : size * 0.15;
  ctx.font = `500 ${Math.round(initFontSize)}px ${fontStack}`;
  ctx.fillText(initials, cx, cy - size * 0.04);

  if (monogram.names.trim()) {
    ctx.font = `400 ${Math.round(size * 0.048)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(monogram.names.trim().slice(0, 28), cx, cy + size * 0.11);
  }

  if (monogram.dateText.trim()) {
    ctx.fillStyle = mode === 'gobo' ? '#ffe6b0' : '#6b675b';
    ctx.font = `400 ${Math.round(size * 0.032)}px "Jost", sans-serif`;
    ctx.fillText(monogram.dateText.trim().toUpperCase().slice(0, 24), cx, cy + size * 0.18);
  }
}

interface MonogramLayerProps {
  design: EventDesignState;
  palette: StudioPalette;
  isNightFactor: number;
}

export function MonogramLayer({ design, palette, isNightFactor }: MonogramLayerProps) {
  const mono = design.monogram;

  const goboTexture = useMemo(() => {
    if (!mono?.enabled || typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    renderMonogramToCanvas(canvas, mono, palette.metalHex, 'gobo');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [mono, palette.metalHex]);

  const plaqueTexture = useMemo(() => {
    if (!mono?.enabled || typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    renderMonogramToCanvas(canvas, mono, palette.metalHex, 'plaque');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [mono, palette.metalHex]);

  if (!mono?.enabled || !goboTexture || !plaqueTexture) return null;

  const showGobo = mono.placement === 'floor-gobo' || mono.placement === 'all';
  const showCrest = mono.placement === 'stage-crest' || mono.placement === 'all';
  const showBoard = mono.placement === 'welcome-board' || mono.placement === 'all';

  return (
    <group name="monogram-layer">
      {/* 1. Illuminated Floor / Dancefloor Gobo Projection */}
      {showGobo && (
        <mesh position={[0, 0.048, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.8, 2.8]} />
          <meshBasicMaterial
            map={goboTexture}
            transparent
            opacity={0.72 + isNightFactor * 0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {/* 2. Gilded Stage Backdrop Crest */}
      {showCrest && design.layerEnabled.stage && (
        <group position={[0, 4.15, -8.35]}>
          <mesh>
            <torusGeometry args={[0.72, 0.045, 10, 36]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[0.7, 36]} />
            <meshStandardMaterial map={plaqueTexture} roughness={0.38} metalness={0.08} />
          </mesh>
        </group>
      )}

      {/* 3. Entrance Welcome Board Easel Plaque */}
      {showBoard && design.layerEnabled.entrance && (
        <group position={[-2.35, 0, 12.6]} rotation={[0, 0.32, 0]}>
          {/* Brass easel frame */}
          <mesh position={[-0.28, 0.85, -0.08]} rotation={[0.14, 0, 0.08]} castShadow>
            <cylinderGeometry args={[0.022, 0.026, 1.78, 8]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh position={[0.28, 0.85, -0.08]} rotation={[0.14, 0, -0.08]} castShadow>
            <cylinderGeometry args={[0.022, 0.026, 1.78, 8]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.82, -0.34]} rotation={[-0.28, 0, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.024, 1.72, 8]} />
            <meshStandardMaterial color={palette.metalHex} metalness={0.86} roughness={0.22} />
          </mesh>
          {/* Welcome plaque */}
          <mesh position={[0, 1.15, 0.02]} rotation={[-0.14, 0, 0]} castShadow>
            <boxGeometry args={[0.88, 0.88, 0.04]} />
            <meshStandardMaterial map={plaqueTexture} roughness={0.42} />
          </mesh>
        </group>
      )}
    </group>
  );
}
