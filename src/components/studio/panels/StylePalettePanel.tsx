'use client';

import React, { useMemo, useState } from 'react';
import { Pipette, Search, Sparkles } from 'lucide-react';
import {
  EVENT_TYPES,
  STUDIO_PALETTES,
  STUDIO_VIBES,
  type CustomPaletteConfig,
  type EventDesignState,
  type MetalFinish,
  type StyleVariation,
} from '../../../lib/studio/catalogue';
import {
  extractPaletteFromPixels,
  generateHarmonyPalette,
  type HarmonyScheme,
} from '../../../lib/studio/color-palette-utils';

interface StylePalettePanelProps {
  design: EventDesignState;
  onApplyEventType: (eventTypeId: string) => void;
  onApplyVibe: (vibeId: string) => void;
  onSetStyleVariation: (variation: StyleVariation) => void;
  onSelectPresetPalette: (paletteId: string) => void;
  onSetCustomPalette: (patch: Partial<CustomPaletteConfig> & { enable?: boolean }) => void;
  onToast: (msg: string) => void;
}

const HARMONY_SCHEMES: ReadonlyArray<{ id: HarmonyScheme; label: string }> = [
  { id: 'warm-editorial', label: 'Editorial' },
  { id: 'monochrome', label: 'Mono' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'complementary', label: 'Contrast' },
  { id: 'royal-jewel', label: 'Royal Jewel' },
];

const METAL_FINISHES: ReadonlyArray<{ id: MetalFinish; label: string }> = [
  { id: 'champagne', label: 'Champagne Gold' },
  { id: 'gold', label: 'Antique Gold' },
  { id: 'brass', label: 'Brushed Brass' },
  { id: 'rose-gold', label: 'Rose Gold' },
  { id: 'silver', label: 'Silver Leaf' },
  { id: 'chrome', label: 'Mirror Chrome' },
];

const SWATCH_LABELS = ['Primary Floral', 'Secondary', 'Accent', 'Drape / Tint', 'Deep Ground'] as const;

export function StylePalettePanel({
  design,
  onApplyEventType,
  onApplyVibe,
  onSetStyleVariation,
  onSelectPresetPalette,
  onSetCustomPalette,
  onToast,
}: StylePalettePanelProps) {
  const [styleQuery, setStyleQuery] = useState('');
  const [paletteQuery, setPaletteQuery] = useState('');
  const [extractingPhoto, setExtractingPhoto] = useState(false);

  const groupedEvents = useMemo(
    () => ({
      wedding: EVENT_TYPES.filter((e) => e.category === 'wedding'),
      milestone: EVENT_TYPES.filter((e) => e.category === 'milestone'),
      corporate: EVENT_TYPES.filter((e) => e.category === 'corporate'),
    }),
    []
  );

  const filteredVibes = useMemo(() => {
    const q = styleQuery.trim().toLowerCase();
    if (!q) return STUDIO_VIBES;
    return STUDIO_VIBES.filter(
      (v) => v.name.toLowerCase().includes(q) || v.summary.toLowerCase().includes(q)
    );
  }, [styleQuery]);

  const filteredPalettes = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return STUDIO_PALETTES;
    return STUDIO_PALETTES.filter((p) => p.name.toLowerCase().includes(q));
  }, [paletteQuery]);

  const handlePhotoColorUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setExtractingPhoto(false);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 64;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('No 2d context');
          ctx.drawImage(img, 0, 0, 64, 64);
          const { data } = ctx.getImageData(0, 0, 64, 64);
          const swatches = extractPaletteFromPixels(data, 5);
          onSetCustomPalette({
            enable: true,
            name: file.name.replace(/\.[^.]+$/, '').slice(0, 26) || 'Extracted Photo Palette',
            swatches,
          });
          onToast('Extracted 5-swatch palette from uploaded inspiration photo.');
        } catch {
          onToast('Could not extract colours from this image.');
        } finally {
          setExtractingPhoto(false);
        }
      };
      img.onerror = () => {
        setExtractingPhoto(false);
        onToast('Unable to read image file.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const activeSwatches = design.customPalette.swatches;

  return (
    <div className="space-y-5">
      {/* 1. 24 EVENT TYPES */}
      <div className="space-y-1.5">
        <label
          htmlFor="studio-event-type"
          className="block text-[11px] uppercase tracking-wider text-ink-soft"
        >
          Celebration / Event Type ({EVENT_TYPES.length})
        </label>
        <select
          id="studio-event-type"
          value={design.eventTypeId}
          onChange={(e) => {
            onApplyEventType(e.target.value);
            const found = EVENT_TYPES.find((ev) => ev.id === e.target.value);
            if (found) onToast(`Applied ${found.name} preset (${found.defaultGuests} guests).`);
          }}
          className="min-h-[44px] w-full rounded-[var(--radius)] border border-line bg-ivory px-3 py-2 text-xs font-medium text-ink focus:border-forest focus:outline-none"
        >
          <optgroup label="Weddings & Heritage Ceremonies (11)">
            {groupedEvents.wedding.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name} (~{ev.defaultGuests} guests)
              </option>
            ))}
          </optgroup>
          <optgroup label="Milestones & Family Gatherings (6)">
            {groupedEvents.milestone.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name} (~{ev.defaultGuests} guests)
              </option>
            ))}
          </optgroup>
          <optgroup label="Corporate, Runway & Private Galas (7)">
            {groupedEvents.corporate.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name} (~{ev.defaultGuests} guests)
              </option>
            ))}
          </optgroup>
        </select>
        <p className="text-[11px] text-ink-soft">
          {EVENT_TYPES.find((ev) => ev.id === design.eventTypeId)?.summary}
        </p>
      </div>

      {/* 2. STYLE INTENSITY VARIATION (Minimal / Signature / Maximal) */}
      <div className="space-y-1.5">
        <p className="text-[11px] uppercase tracking-wider text-ink-soft">
          Style Intensity
        </p>
        <div
          role="group"
          aria-label="Decoration style intensity"
          className="grid grid-cols-3 gap-1 rounded-full border border-line bg-ivory p-1 text-xs"
        >
          {(
            [
              ['minimal', 'Minimal'],
              ['signature', 'Signature'],
              ['maximal', 'Maximal'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={design.styleVariation === id}
              onClick={() => onSetStyleVariation(id)}
              className={`min-h-[38px] rounded-full py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                design.styleVariation === id
                  ? 'bg-forest font-medium text-cream'
                  : 'text-ink-soft can-hover:hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. 29 CURATED DECORATION STYLES */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-wider text-ink-soft">
            Curated Styles ({filteredVibes.length}/{STUDIO_VIBES.length})
          </p>
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search curated styles"
            value={styleQuery}
            onChange={(e) => setStyleQuery(e.target.value)}
            placeholder="Search Mughal, Château, Forest, Noir..."
            className="min-h-[38px] w-full rounded-full border border-line bg-ivory pl-8 pr-3 text-xs text-ink placeholder:text-ink-soft/70 focus:border-forest focus:outline-none"
          />
        </div>
        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {filteredVibes.map((vibe) => (
            <button
              key={vibe.id}
              type="button"
              onClick={() => onApplyVibe(vibe.id)}
              className={`w-full rounded-[var(--radius)] border p-3 text-left transition-colors ${
                design.vibeId === vibe.id
                  ? 'border-forest bg-ivory ring-1 ring-forest'
                  : 'border-line bg-ivory/75 can-hover:hover:border-forest/60'
              }`}
            >
              <p className="font-serif text-base font-medium text-ink">{vibe.name}</p>
              <p className="mt-0.5 text-xs text-ink-soft">{vibe.summary}</p>
            </button>
          ))}
          {filteredVibes.length === 0 && (
            <p className="py-3 text-center text-xs text-ink-soft">
              No styles match “{styleQuery}”.
            </p>
          )}
        </div>
      </div>

      {/* 4. CUSTOM 5-COLOUR PALETTE & PHOTO EXTRACTOR */}
      <div
        className={`rounded-[var(--radius)] border p-3.5 space-y-3 text-xs ${
          design.useCustomPalette
            ? 'border-gold bg-ivory ring-1 ring-gold'
            : 'border-line bg-ivory/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 font-medium text-ink">
              <Pipette className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              Custom 5-Colour Studio Palette
            </p>
            <p className="text-[11px] text-ink-soft">
              Generate harmonies or sample any moodboard photo
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSetCustomPalette({ enable: !design.useCustomPalette })}
            className={`min-h-[34px] rounded-full px-3 py-1 text-[11px] font-medium ${
              design.useCustomPalette
                ? 'bg-forest text-cream'
                : 'border border-line bg-cream text-ink'
            }`}
          >
            {design.useCustomPalette ? 'Active' : 'Use Custom'}
          </button>
        </div>

        {/* 5 Swatch Pickers */}
        <div className="grid grid-cols-5 gap-1.5">
          {activeSwatches.map((hex, idx) => (
            <label key={SWATCH_LABELS[idx]} className="flex flex-col items-center gap-1 text-[10px] text-ink-soft">
              <input
                type="color"
                aria-label={`Custom swatch ${SWATCH_LABELS[idx]}`}
                value={hex}
                onChange={(e) => {
                  const next: [string, string, string, string, string] = [...activeSwatches] as [
                    string,
                    string,
                    string,
                    string,
                    string,
                  ];
                  next[idx] = e.target.value;
                  onSetCustomPalette({ enable: true, swatches: next });
                }}
                className="h-9 w-full cursor-pointer rounded border border-line bg-transparent p-0.5"
              />
              <span className="truncate w-full text-center">{SWATCH_LABELS[idx].split(' ')[0]}</span>
            </label>
          ))}
        </div>

        {/* Metal finish */}
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="custom-metal-finish" className="text-[11px] text-ink-soft">
            Hardware &amp; Metal Finish
          </label>
          <select
            id="custom-metal-finish"
            value={design.customPalette.metal}
            onChange={(e) =>
              onSetCustomPalette({ enable: true, metal: e.target.value as MetalFinish })
            }
            className="min-h-[34px] rounded-full border border-line bg-cream px-3 text-[11px] text-ink"
          >
            {METAL_FINISHES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* 5 Harmony Generators (seeded from Accent swatch[2]) */}
        <div className="space-y-1">
          <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-ink-soft">
            <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
            Harmony Generator (from Accent Swatch)
          </p>
          <div className="flex flex-wrap gap-1">
            {HARMONY_SCHEMES.map((scheme) => (
              <button
                key={scheme.id}
                type="button"
                onClick={() => {
                  const res = generateHarmonyPalette(activeSwatches[2], scheme.id);
                  onSetCustomPalette({
                    enable: true,
                    name: `${scheme.label} Harmony`,
                    swatches: res.swatches,
                    metal: res.metal,
                  });
                  onToast(`Generated ${scheme.label} 5-colour harmony.`);
                }}
                className="min-h-[30px] rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] text-ink can-hover:hover:border-forest"
              >
                {scheme.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pick colours from photo */}
        <label className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-forest/60 bg-cream px-3 py-1.5 text-xs font-medium text-forest can-hover:hover:border-forest">
          <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
          {extractingPhoto ? 'Sampling photo…' : 'Pick colours from photo'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={extractingPhoto}
            onChange={handlePhotoColorUpload}
          />
        </label>
      </div>

      {/* 5. 25 CURATED 5-SWATCH PALETTES */}
      <div className="space-y-2">
        <p className="text-[11px] uppercase tracking-wider text-ink-soft">
          Curated 5-Swatch Palettes ({filteredPalettes.length}/{STUDIO_PALETTES.length})
        </p>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search colour palettes"
            value={paletteQuery}
            onChange={(e) => setPaletteQuery(e.target.value)}
            placeholder="Filter Ivory, Peacock, Burgundy, Olive..."
            className="min-h-[38px] w-full rounded-full border border-line bg-ivory pl-8 pr-3 text-xs text-ink placeholder:text-ink-soft/70 focus:border-forest focus:outline-none"
          />
        </div>
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {filteredPalettes.map((pal) => {
            const isActive = !design.useCustomPalette && design.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => onSelectPresetPalette(pal.id)}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius)] border px-3 py-2 text-left text-xs ${
                  isActive
                    ? 'border-forest bg-ivory ring-1 ring-forest'
                    : 'border-line bg-ivory/75 can-hover:hover:border-forest/60'
                }`}
              >
                <span className="font-medium text-ink">{pal.name}</span>
                <span className="flex items-center gap-1">
                  {pal.swatches.map((hex, i) => (
                    <span
                      key={`${pal.id}-${i}`}
                      className="h-4 w-4 rounded-full border border-ink/20"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
