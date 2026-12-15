'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

interface Panorama360ModalProps {
  panoramaUrl: string | null;
  title: string;
  onClose: () => void;
}

export function Panorama360Modal({ panoramaUrl, title, onClose }: Panorama360ModalProps) {
  const [panOffsetPx, setPanOffsetPx] = useState(0);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    if (!panoramaUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setPanOffsetPx((p) => p + 40);
      if (e.key === 'ArrowRight') setPanOffsetPx((p) => p - 40);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panoramaUrl, onClose]);

  if (!panoramaUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="360 degree room panorama viewer"
      className="fixed inset-4 z-50 flex flex-col overflow-hidden rounded-[var(--radius)] border border-forest bg-ivory shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line bg-cream px-5 py-3">
        <div>
          <p className="eyebrow">360° Interactive Panorama</p>
          <h3 className="text-lg font-light text-ink">{title} — Drag horizontally to look around</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPanOffsetPx(0)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-line bg-ivory px-3 text-xs text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Center
          </button>
          <a
            href={panoramaUrl}
            download={`twt-360-${title.toLowerCase().replace(/\s+/g, '-')}.jpg`}
            className="inline-flex min-h-[38px] items-center rounded-full border border-forest bg-forest px-3.5 text-xs font-medium text-cream"
          >
            Save 360° JPG
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panorama viewer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-ivory text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        onPointerDown={(e) => {
          draggingRef.current = { active: true, lastX: e.clientX };
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current.active) return;
          const dx = e.clientX - draggingRef.current.lastX;
          draggingRef.current.lastX = e.clientX;
          setPanOffsetPx((p) => p + dx * 1.4);
        }}
        onPointerUp={() => {
          draggingRef.current.active = false;
        }}
        onPointerLeave={() => {
          draggingRef.current.active = false;
        }}
        className="relative flex-1 cursor-grab select-none overflow-hidden bg-[#1d1c17] active:cursor-grabbing"
        style={{
          backgroundImage: `url(${panoramaUrl})`,
          backgroundRepeat: 'repeat-x',
          backgroundSize: 'auto 100%',
          backgroundPosition: `${panOffsetPx}px center`,
        }}
      >
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-gold bg-[#2f3b2b]/90 px-4 py-1.5 font-studio text-xs text-cream">
          Drag or use ← / → keys to pan full 360° room view
        </div>
      </div>
    </div>
  );
}
