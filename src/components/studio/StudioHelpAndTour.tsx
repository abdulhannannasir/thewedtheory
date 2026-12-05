'use client';

import React, { useEffect, useState } from 'react';
import { HelpCircle, Keyboard, Sparkles, X } from 'lucide-react';

export const STUDIO_TOUR_SEEN_KEY = 'twt_studio_tour_seen_v2';

export interface TourStep {
  title: string;
  eyebrow: string;
  body: string;
  targetTab?: 'design' | 'inspire' | 'props' | 'seating' | 'manifest' | 'share' | 'ai';
}

const TOUR_STEPS: TourStep[] = [
  {
    eyebrow: 'Step 1 of 5 · Quick Start & Vibes',
    title: 'Begin with a mood or one-tap template',
    body: 'Pick Mehndi Afternoon, Corporate Gala, or Boho Engagement in Quick Start, or describe your dream room in your own words.',
    targetTab: 'design',
  },
  {
    eyebrow: 'Step 2 of 5 · Venue & Day-to-Night',
    title: 'Test Lahore venues from daylight to candlelight',
    body: 'Switch between Lahore Fort, Pearl Continental, Bedian Road farmhouses, or your own venue photo and scrub Day-to-Night lighting.',
    targetTab: 'design',
  },
  {
    eyebrow: 'Step 3 of 5 · 150 Props & 2D Floor Plan',
    title: 'Arrange stages, arches & check aisle clearances',
    body: 'Place chandeliers, swings, and dessert bars in 3D or switch to 2D Plan to snap props, mirror symmetry, and validate 1.2 m walkways.',
    targetTab: 'props',
  },
  {
    eyebrow: 'Step 4 of 5 · Walk-Through & Photo Mode',
    title: 'Experience the room eye-level before production',
    body: 'Use Walk mode (WASD or touch joystick) to stroll down the aisle, or open Photo Mode to frame 24–85 mm depth-of-field stills.',
    targetTab: 'inspire',
  },
  {
    eyebrow: 'Step 5 of 5 · Manifest, Milestones & WhatsApp',
    title: 'Share a read-only link or send your PKR brief',
    body: 'Inspect stem counts, export a clean A4 Proposal PDF with 50% / 40% / 10% milestone dates, and send straight to WhatsApp.',
    targetTab: 'manifest',
  },
];

export function StudioOnboardingTour({
  open,
  onClose,
  onSwitchTab,
}: {
  open: boolean;
  onClose: () => void;
  onSwitchTab?: (tab: TourStep['targetTab']) => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!open) setStepIndex(0);
  }, [open]);

  if (!open) return null;
  const step = TOUR_STEPS[stepIndex];
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const markSeenAndClose = () => {
    try {
      localStorage.setItem(STUDIO_TOUR_SEEN_KEY, '1');
    } catch {
      // ignore storage quota errors
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Design Studio guided tour"
      className="no-print fixed bottom-24 left-4 right-4 z-[60] mx-auto max-w-md rounded-[var(--radius)] border border-gold bg-ivory p-4 text-ink shadow-2xl sm:bottom-24 sm:left-6 sm:right-auto"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-studio text-[10px] uppercase tracking-[0.18em] text-forest">
            {step.eyebrow}
          </p>
          <h3 className="mt-1 font-serif text-lg font-normal text-ink">{step.title}</h3>
        </div>
        <button
          type="button"
          onClick={markSeenAndClose}
          aria-label="Skip guided tour"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-cream text-ink-soft can-hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 font-studio text-xs leading-relaxed text-ink-soft">{step.body}</p>

      <div className="mt-3.5 flex items-center justify-between gap-2 font-studio text-xs">
        <button
          type="button"
          onClick={markSeenAndClose}
          className="min-h-[36px] px-2 text-ink-soft underline underline-offset-4 can-hover:text-ink"
        >
          Skip tour
        </button>
        <div className="flex items-center gap-2">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={() => {
                const prev = stepIndex - 1;
                setStepIndex(prev);
                if (TOUR_STEPS[prev].targetTab) onSwitchTab?.(TOUR_STEPS[prev].targetTab);
              }}
              className="min-h-[38px] rounded-full border border-line bg-cream px-3.5 py-1.5 text-ink"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                markSeenAndClose();
                return;
              }
              const next = stepIndex + 1;
              setStepIndex(next);
              if (TOUR_STEPS[next].targetTab) onSwitchTab?.(TOUR_STEPS[next].targetTab);
            }}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-forest px-4 py-1.5 font-medium text-cream can-hover:bg-forest-hover"
          >
            <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            {isLast ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

const SHORTCUTS = [
  ['Ctrl / Cmd + Z', 'Undo last design change'],
  ['Ctrl / Cmd + Shift + Z', 'Redo undone change'],
  ['W A S D / Arrow Keys', 'Walk through room in Walk mode'],
  ['Double-click Event Tab', 'Rename current celebration tab'],
  ['Tap scene (Photo Mode)', 'Lock lens depth-of-field focus'],
  ['?', 'Open or close this shortcuts guide'],
  ['Esc', 'Exit Walk / Tour / Duel or close Studio'],
] as const;

export function StudioShortcutsModal({
  open,
  onClose,
  onRestartTour,
}: {
  open: boolean;
  onClose: () => void;
  onRestartTour: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts and controls"
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[var(--radius)] border border-forest bg-ivory p-5 text-ink shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-forest" aria-hidden="true" />
            <div>
              <p className="eyebrow">Studio Controls</p>
              <h3 className="font-serif text-xl font-light text-ink">Keyboard &amp; Touch Shortcuts</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-cream text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-3 divide-y divide-line font-studio text-xs">
          {SHORTCUTS.map(([keys, desc]) => (
            <li key={keys} className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-ink-soft">{desc}</span>
              <kbd className="shrink-0 rounded border border-line bg-cream px-2 py-0.5 text-[11px] font-medium text-ink">
                {keys}
              </kbd>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-studio text-xs">
          <button
            type="button"
            onClick={() => {
              onClose();
              onRestartTour();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-cream px-3.5 py-1.5 text-forest can-hover:border-forest"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Replay 5-step tour
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-full bg-forest px-5 py-1.5 font-medium text-cream can-hover:bg-forest-hover"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
