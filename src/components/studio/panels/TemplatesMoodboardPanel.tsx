'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search, Sparkles } from 'lucide-react';
import {
  MONOGRAM_FRAMES,
  STUDIO_STAGES,
  STUDIO_VENUES,
  STUDIO_VIBES,
  resolveActivePalette,
  type EventDesignState,
  type MonogramConfig,
  type MonogramFontId,
} from '../../../lib/studio/catalogue';
import {
  QUICK_TEMPLATES,
  generateRemixLooks,
  type RemixLook,
  type TemplateGroup,
} from '../../../lib/studio/templates-catalogue';
import { renderMonogramToCanvas } from '../r3f/MonogramLayer';

interface TemplatesMoodboardPanelProps {
  design: EventDesignState;
  onApplyTemplate: (templateId: string) => void;
  onApplyRemixLook: (remix: RemixLook) => void;
  onSetMonogram: (patch: Partial<MonogramConfig>) => void;
  onToast: (msg: string) => void;
}

const GROUPS: Array<'All' | TemplateGroup> = [
  'All',
  'Walima',
  'Baraat',
  'Mehndi & Dholki',
  'Nikkah & Tea',
  'Milestone',
  'Corporate',
];

export function TemplatesMoodboardPanel({
  design,
  onApplyTemplate,
  onApplyRemixLook,
  onSetMonogram,
  onToast,
}: TemplatesMoodboardPanelProps) {
  const [subTab, setSubTab] = useState<'templates' | 'remix' | 'moodboard' | 'monogram'>('templates');
  const [groupFilter, setGroupFilter] = useState<'All' | TemplateGroup>('All');
  const [search, setSearch] = useState('');
  const [remixSeed, setRemixSeed] = useState(0);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activePalette = useMemo(() => resolveActivePalette(design), [design]);
  const activeVibe = useMemo(
    () => STUDIO_VIBES.find((v) => v.id === design.vibeId) ?? STUDIO_VIBES[0],
    [design.vibeId]
  );
  const activeVenue = useMemo(
    () => STUDIO_VENUES.find((v) => v.id === design.venueId) ?? STUDIO_VENUES[0],
    [design.venueId]
  );
  const activeStage = useMemo(
    () => STUDIO_STAGES.find((s) => s.id === design.stageId) ?? STUDIO_STAGES[0],
    [design.stageId]
  );

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return QUICK_TEMPLATES.filter((t) => {
      if (groupFilter !== 'All' && t.group !== groupFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.group.toLowerCase().includes(q)
      );
    });
  }, [groupFilter, search]);

  const remixLooks = useMemo(
    () => generateRemixLooks({ ...design, guests: design.guests + remixSeed * 10 }),
    [design, remixSeed]
  );

  useEffect(() => {
    if (subTab !== 'monogram' && subTab !== 'moodboard') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderMonogramToCanvas(canvas, design.monogram, activePalette.metalHex, 'plaque');
  }, [subTab, design.monogram, activePalette.metalHex]);

  return (
    <div className="space-y-4 text-xs">
      {/* Sub-navigation */}
      <div className="grid grid-cols-4 gap-1 rounded-full border border-line bg-ivory p-1">
        {(
          [
            ['templates', `Templates (${QUICK_TEMPLATES.length})`],
            ['remix', '4 Looks'],
            ['moodboard', 'Moodboard'],
            ['monogram', 'Monogram'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`min-h-[38px] rounded-full px-1.5 py-1 text-[11px] transition-colors ${
              subTab === id
                ? 'bg-forest text-cream font-medium'
                : 'text-ink-soft can-hover:hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. 42 QUICK-START TEMPLATES */}
      {subTab === 'templates' && (
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search quick-start templates"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Shahi Fort, Qawwali, Nikkah, Gala..."
              className="min-h-[40px] w-full rounded-full border border-line bg-ivory pl-9 pr-3.5 text-xs text-ink"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] ${
                  groupFilter === g
                    ? 'border-forest bg-forest text-cream font-medium'
                    : 'border-line bg-ivory text-ink'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-line bg-ivory p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-ink">{tpl.name}</p>
                    <span className="shrink-0 rounded-full border border-line bg-cream px-2 py-0.5 text-[10px] text-ink-soft">
                      {tpl.group}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-soft">{tpl.summary}</p>
                  <p className="mt-1 text-[10px] text-forest tabular-nums">
                    {tpl.guests} guests · {tpl.variation} · {tpl.propIds.length} hero props
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyTemplate(tpl.id);
                    onToast(`Applied "${tpl.name}" template.`);
                  }}
                  className="min-h-[38px] shrink-0 rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-cream can-hover:hover:bg-forest-hover"
                >
                  Load
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. 4-LOOK REMIX GENERATOR */}
      {subTab === 'remix' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] uppercase tracking-wider text-ink-soft">
              4 Live Curated Remixes
            </p>
            <button
              type="button"
              onClick={() => setRemixSeed((s) => s + 1)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-forest bg-ivory px-3 py-1 text-forest"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Shuffle 4
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {remixLooks.map((look) => (
              <div
                key={look.id}
                className="rounded-[var(--radius)] border border-line bg-ivory p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-ink">{look.label}</p>
                  <span className="text-[10px] text-ink-soft tabular-nums">
                    {look.floralDensity}% flora
                  </span>
                </div>
                <div className="flex h-3 overflow-hidden rounded-full border border-line">
                  {look.swatches.map((hex, i) => (
                    <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>
                <p className="line-clamp-2 text-[11px] text-ink-soft">{look.note}</p>
                <button
                  type="button"
                  onClick={() => {
                    onApplyRemixLook(look);
                    onToast(`Applied remix: ${look.label}.`);
                  }}
                  className="inline-flex min-h-[36px] w-full items-center justify-center gap-1 rounded-full border border-forest bg-cream py-1 font-medium text-forest can-hover:bg-forest can-hover:text-cream"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Apply Look
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. AUTO-MOODBOARD */}
      {subTab === 'moodboard' && (
        <div className="rounded-[var(--radius)] border border-line bg-ivory p-4 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-ink-soft">
                Live Concept Board
              </p>
              <h4 className="font-serif text-xl font-light text-ink">{activeVibe.name}</h4>
              <p className="text-[11px] text-ink-soft">
                {activeVenue.name} · {activeStage.name}
              </p>
            </div>
            <span className="rounded-full border border-gold bg-cream px-2.5 py-1 text-[10px] uppercase tracking-wider text-forest">
              {activePalette.metal}
            </span>
          </div>

          {/* 5 Swatches */}
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-soft">
              Colour Story — {activePalette.name}
            </p>
            <div className="grid grid-cols-5 gap-2">
              {activePalette.swatches.map((hex, i) => (
                <div key={i} className="space-y-1 text-center">
                  <div
                    className="h-12 w-full rounded-[var(--radius)] border border-line"
                    style={{ backgroundColor: hex }}
                  />
                  <p className="text-[9px] font-mono text-ink-soft">{hex}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Botanical Recipe */}
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-soft">
              Botanical Composition
            </p>
            <div className="space-y-1.5">
              {(
                [
                  ['Garden Roses', activePalette.recipe.roses],
                  ['Peonies', activePalette.recipe.peonies],
                  ['Hydrangeas', activePalette.recipe.hydrangeas],
                  ['Marigolds (Genda)', activePalette.recipe.marigolds],
                  ["Baby's Breath", activePalette.recipe.babysBreath],
                  ['Eucalyptus & Ruscus', activePalette.recipe.greenery],
                ] as const
              )
                .filter(([, w]) => w > 0)
                .map(([label, weight]) => (
                  <div key={label} className="flex items-center gap-2 text-[11px]">
                    <span className="w-32 text-ink">{label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-forest"
                        style={{ width: `${Math.round(weight * 100)}%` }}
                      />
                    </div>
                    <span className="w-9 text-right tabular-nums text-ink-soft">
                      {Math.round(weight * 100)}%
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* Crest Preview */}
          <div className="flex items-center gap-3 border-t border-line pt-3">
            <canvas
              ref={previewCanvasRef}
              width={180}
              height={180}
              className="h-20 w-20 rounded border border-line bg-cream"
            />
            <div className="space-y-1 text-[11px] text-ink-soft">
              <p className="font-medium text-ink">
                {design.monogram.enabled ? `${design.monogram.names} Crest Active` : 'Monogram Ready'}
              </p>
              <p>{activeVibe.summary}</p>
            </div>
          </div>
        </div>
      )}

      {/* 4. MONOGRAM BUILDER (10 Frames, 3 Scripts, Live 3D Projection) */}
      {subTab === 'monogram' && (
        <div className="space-y-3 rounded-[var(--radius)] border border-line bg-ivory p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-medium text-ink">Couple Monogram &amp; Gobo</p>
              <p className="text-[11px] text-ink-soft">
                Projects onto the floor, stage crest, and welcome board in 3D (+PKR 38,000).
              </p>
            </div>
            <label className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-line bg-cream px-3 py-1">
              <input
                type="checkbox"
                checked={design.monogram.enabled}
                onChange={(e) => {
                  onSetMonogram({ enabled: e.target.checked });
                  onToast(e.target.checked ? 'Monogram enabled in 3D scene.' : 'Monogram hidden.');
                }}
                className="h-4 w-4 accent-forest"
              />
              <span>{design.monogram.enabled ? 'Active' : 'Enable'}</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <canvas
              ref={previewCanvasRef}
              width={240}
              height={240}
              className="h-24 w-24 shrink-0 rounded-[var(--radius)] border border-line bg-cream"
            />
            <div className="flex-1 space-y-2">
              <input
                type="text"
                aria-label="Monogram initials"
                value={design.monogram.initials}
                onChange={(e) => onSetMonogram({ initials: e.target.value })}
                placeholder="Z & A"
                maxLength={9}
                className="min-h-[36px] w-full rounded-full border border-line bg-cream px-3 text-ink"
              />
              <input
                type="text"
                aria-label="Couple names"
                value={design.monogram.names}
                onChange={(e) => onSetMonogram({ names: e.target.value })}
                placeholder="Zara & Ahmed"
                className="min-h-[36px] w-full rounded-full border border-line bg-cream px-3 text-ink"
              />
              <input
                type="text"
                aria-label="Event date subtitle"
                value={design.monogram.dateText}
                onChange={(e) => onSetMonogram({ dateText: e.target.value })}
                placeholder="December 2026"
                className="min-h-[36px] w-full rounded-full border border-line bg-cream px-3 text-ink"
              />
            </div>
          </div>

          {/* 3 Scripts */}
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-soft">Script</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['serif', 'Editorial Serif'],
                  ['script', 'Calligraphy'],
                  ['sans', 'Modern Sans'],
                ] as Array<[MonogramFontId, string]>
              ).map(([fid, label]) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onSetMonogram({ fontId: fid })}
                  className={`min-h-[36px] rounded-full border px-2 py-1 text-[11px] ${
                    design.monogram.fontId === fid
                      ? 'border-forest bg-forest text-cream'
                      : 'border-line bg-cream text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 10 Frames */}
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-wider text-ink-soft">
              Crest Frame (10)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {MONOGRAM_FRAMES.map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onSetMonogram({ frameId: frame.id })}
                  className={`min-h-[34px] rounded-full border px-2.5 py-1 text-[11px] ${
                    design.monogram.frameId === frame.id
                      ? 'border-forest bg-forest text-cream font-medium'
                      : 'border-line bg-cream text-ink'
                  }`}
                >
                  {frame.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Placement */}
          <div>
            <label
              htmlFor="mono-placement"
              className="mb-1 block text-[11px] uppercase tracking-wider text-ink-soft"
            >
              3D Placement
            </label>
            <select
              id="mono-placement"
              value={design.monogram.placement}
              onChange={(e) =>
                onSetMonogram({
                  placement: e.target.value as MonogramConfig['placement'],
                })
              }
              className="min-h-[40px] w-full rounded-[var(--radius)] border border-line bg-cream px-3 text-ink"
            >
              <option value="all">All (Floor Gobo + Stage Crest + Welcome Easel)</option>
              <option value="floor-gobo">Floor / Dancefloor Gobo Only</option>
              <option value="stage-crest">Stage Crest Medallion Only</option>
              <option value="welcome-board">Entrance Welcome Board Only</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
