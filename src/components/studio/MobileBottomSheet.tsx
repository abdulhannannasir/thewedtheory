'use client';

import React, { useEffect, useRef, useState } from 'react';
import { triggerHaptic } from '../../lib/studio/haptics';

export type SheetSnap = 'peek' | 'half' | 'full';

const SNAP_VH: Record<SheetSnap, number> = {
  peek: 18,
  half: 46,
  full: 86,
};

interface MobileBottomSheetProps {
  snap: SheetSnap;
  onSnapChange: (next: SheetSnap) => void;
  tabBar: React.ReactNode;
  children: React.ReactNode;
  stickyCta?: React.ReactNode;
}

/**
 * Responsive Studio inspector container:
 * - Desktop (>= 1024px): fixed right 30% editorial column
 * - Mobile Landscape (short: <= 520px height & landscape): compact 340px right side-drawer
 * - Mobile / Tablet Portrait (< 1024px): 3-snap draggable bottom sheet (peek 18vh, half 46vh, full 86vh)
 */
function computeIsMobilePortrait(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  const isNarrow = window.matchMedia('(max-width: 1023px)').matches;
  const isShortLandscape = window.matchMedia(
    '(max-height: 520px) and (orientation: landscape)'
  ).matches;
  return isNarrow && !isShortLandscape;
}

export function MobileBottomSheet({
  snap,
  onSnapChange,
  tabBar,
  children,
  stickyCta,
}: MobileBottomSheetProps) {
  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(() =>
    computeIsMobilePortrait()
  );
  const [dragVh, setDragVh] = useState<number | null>(null);
  const dragStartRef = useRef<{ y: number; startVh: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqWidth = window.matchMedia('(max-width: 1023px)');
    const mqShort = window.matchMedia('(max-height: 520px) and (orientation: landscape)');
    const sync = () => setIsMobilePortrait(mqWidth.matches && !mqShort.matches);
    sync();
    mqWidth.addEventListener('change', sync);
    mqShort.addEventListener('change', sync);
    return () => {
      mqWidth.removeEventListener('change', sync);
      mqShort.removeEventListener('change', sync);
    };
  }, []);

  const cycleSnap = () => {
    const order: SheetSnap[] = ['peek', 'half', 'full'];
    const next = order[(order.indexOf(snap) + 1) % order.length];
    triggerHaptic(10);
    onSnapChange(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobilePortrait) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      y: e.clientY,
      startVh: SNAP_VH[snap],
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStartRef.current;
    if (!st || !isMobilePortrait) return;
    const dy = st.y - e.clientY;
    if (Math.abs(dy) > 5) st.moved = true;
    const deltaVh = (dy / Math.max(360, window.innerHeight)) * 100;
    const clamped = Math.max(15, Math.min(88, st.startVh + deltaVh));
    setDragVh(clamped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStartRef.current;
    dragStartRef.current = null;
    if (!st) return;

    if (!st.moved) {
      setDragVh(null);
      cycleSnap();
      return;
    }

    const dy = st.y - e.clientY;
    const deltaVh = (dy / Math.max(360, window.innerHeight)) * 100;
    const finalVh = Math.max(15, Math.min(88, st.startVh + deltaVh));
    setDragVh(null);

    let next: SheetSnap = 'half';
    if (finalVh < 31) next = 'peek';
    else if (finalVh > 66) next = 'full';

    if (next !== snap) triggerHaptic(12);
    onSnapChange(next);
  };

  const activeHeight = isMobilePortrait ? `${dragVh ?? SNAP_VH[snap]}dvh` : undefined;

  return (
    <aside
      aria-label="Studio Design Controls"
      style={
        isMobilePortrait
          ? {
              height: activeHeight,
              paddingBottom: 'env(safe-area-inset-bottom)',
            }
          : undefined
      }
      className={`flex flex-col overflow-hidden bg-cream ${
        isMobilePortrait
          ? `w-full shrink-0 rounded-t-2xl border-t border-line shadow-[0_-8px_28px_rgba(53,52,42,0.12)] ${
              dragVh === null
                ? 'transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                : ''
            }`
          : 'short:w-[300px] sm:short:w-[320px] short:shrink-0 short:border-l lg:w-[30%] lg:min-w-[360px] lg:border-l'
      }`}
    >
      {/* Mobile Portrait Drag Handle & Snap Pills */}
      {isMobilePortrait && (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="slider"
          aria-label="Resize studio panel sheet"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={snap === 'peek' ? 1 : snap === 'half' ? 2 : 3}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              onSnapChange(snap === 'peek' ? 'half' : 'full');
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              onSnapChange(snap === 'full' ? 'half' : 'peek');
            }
          }}
          className="flex touch-none select-none items-center justify-between border-b border-line/70 bg-ivory px-4 py-2"
        >
          <div className="flex items-center gap-1 font-studio text-[10px] uppercase tracking-wider text-ink-soft">
            {(['peek', 'half', 'full'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={(ev) => {
                  ev.stopPropagation();
                  triggerHaptic(8);
                  onSnapChange(s);
                }}
                className={`min-h-[28px] rounded-full px-2 py-0.5 capitalize ${
                  snap === s ? 'bg-forest text-cream' : 'bg-cream text-ink-soft'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <span
            aria-hidden="true"
            className="h-1.5 w-11 rounded-full bg-ink-soft/35"
          />
          <span className="font-studio text-[10px] uppercase tracking-wider text-ink-soft">
            Drag
          </span>
        </div>
      )}

      {/* Horizontal Tab Bar */}
      {tabBar}

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto overscroll-y-contain p-3.5 sm:p-4 font-studio text-sm">
        {children}
      </div>

      {/* Mobile Sticky Thumb-Zone CTA (>= 48px) */}
      {isMobilePortrait && stickyCta && (
        <div className="border-t border-line bg-ivory px-3.5 py-2">
          {stickyCta}
        </div>
      )}
    </aside>
  );
}
