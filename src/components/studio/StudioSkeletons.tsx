'use client';

import React from 'react';

export function StudioPanelSkeleton({ label = 'Loading studio panel…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="space-y-3 p-2 animate-pulse motion-reduce:animate-none"
    >
      <div className="h-4 w-32 rounded-full bg-line/70" />
      <div className="h-24 w-full rounded-[var(--radius)] border border-line bg-ivory/70" />
      <div className="grid grid-cols-3 gap-2">
        <div className="h-16 rounded-[var(--radius)] bg-line/60" />
        <div className="h-16 rounded-[var(--radius)] bg-line/60" />
        <div className="h-16 rounded-[var(--radius)] bg-line/60" />
      </div>
      <div className="h-11 w-full rounded-full bg-line/70" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function StudioViewportSkeleton({ label = 'Preparing Design Studio…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ivory text-ink"
    >
      <p className="eyebrow">See the room before it exists</p>
      <p className="mt-2 font-serif text-2xl font-light text-ink">{label}</p>
      <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-line">
        <div className="h-full w-1/2 rounded-full bg-forest animate-pulse motion-reduce:animate-none" />
      </div>
    </div>
  );
}
