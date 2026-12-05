'use client';

import React, { useMemo, useState } from 'react';
import {
  CopyPlus,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  PROP_CATALOGUE,
  PROP_CATEGORIES,
  findPropBlueprint,
  getPropCostMultiplier,
  type PlacedProp,
  type PropArchetypeKind,
  type PropCategory,
  type PropScale,
  type SavedConcept,
} from '../../../lib/studio/catalogue';

interface PropsLibraryPanelProps {
  placedProps: PlacedProp[];
  selectedProp: PlacedProp | null;
  favoritePropIds: string[];
  recentPropIds: string[];
  savedConcepts: SavedConcept[];
  onSelectProp: (id: string | null) => void;
  onAddProp: (blueprintId: string) => void;
  onRotateProp: (instanceId: string, deltaRad: number) => void;
  onScaleProp: (instanceId: string, scale: PropScale) => void;
  onToggleLockProp: (instanceId: string) => void;
  onToggleHideProp: (instanceId: string) => void;
  onSetPropCustomHex: (instanceId: string, hex: string | undefined) => void;
  onApplyToAllSimilar: (instanceId: string) => number;
  onDuplicateProp: (instanceId: string) => void;
  onRemoveProp: (instanceId: string) => void;
  onToggleFavoriteProp: (blueprintId: string) => void;
  onLoadConcept: (conceptId: string) => void;
  onDeleteConcept: (conceptId: string) => void;
  onToast: (msg: string) => void;
}

type FilterTab = 'all' | 'favorites' | 'recent' | PropCategory;

function PropGlyph({ kind }: { kind: PropArchetypeKind }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-line bg-cream text-forest">
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5">
        {kind === 'urn' || kind === 'fountain-tree' ? (
          <>
            <path d="M11 26h10M13 26l1-8h4l1 8M9 14c0 3 3 4 7 4s7-1 7-4" />
            <circle cx="16" cy="10" r="4" />
          </>
        ) : kind === 'candle-cluster' || kind === 'candelabra-centre' ? (
          <>
            <path d="M9 26V15M16 26V10M23 26V17M7 26h18" />
            <circle cx="9" cy="12" r="1.2" fill="#c9a45c" stroke="none" />
            <circle cx="16" cy="7" r="1.3" fill="#c9a45c" stroke="none" />
            <circle cx="23" cy="14" r="1.2" fill="#c9a45c" stroke="none" />
          </>
        ) : kind === 'arch-gate' || kind === 'photo-arch' ? (
          <path d="M7 27V14a9 9 0 0 1 18 0v13M5 27h22" />
        ) : kind === 'swing' || kind === 'mehndi-canopy' ? (
          <path d="M6 27L10 6h12l4 21M12 6v14M20 6v14M10 20h12" />
        ) : kind === 'sofa-throne' ? (
          <path d="M6 25v-6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6M8 17v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5M5 25h22" />
        ) : kind === 'booth-360' || kind === 'dj-stage' ? (
          <>
            <ellipse cx="16" cy="23" rx="10" ry="3.5" />
            <path d="M23 21L16 8" />
            <circle cx="16" cy="8" r="2" />
          </>
        ) : kind === 'chandelier-stand' ? (
          <>
            <path d="M6 27V7h20v20" />
            <ellipse cx="16" cy="13" rx="6" ry="2.2" />
            <path d="M16 7v4" />
          </>
        ) : kind === 'cart-bar' || kind === 'console-table' || kind === 'dining-set' ? (
          <>
            <rect x="6" y="15" width="20" height="9" rx="1" />
            <path d="M6 15l2-7h16l2 7" />
          </>
        ) : (
          <>
            <rect x="8" y="8" width="16" height="16" rx="2" />
            <path d="M12 16h8M16 12v8" />
          </>
        )}
      </svg>
    </div>
  );
}

export function PropsLibraryPanel({
  placedProps,
  selectedProp,
  favoritePropIds,
  recentPropIds,
  savedConcepts,
  onSelectProp,
  onAddProp,
  onRotateProp,
  onScaleProp,
  onToggleLockProp,
  onToggleHideProp,
  onSetPropCustomHex,
  onApplyToAllSimilar,
  onDuplicateProp,
  onRemoveProp,
  onToggleFavoriteProp,
  onLoadConcept,
  onDeleteConcept,
  onToast,
}: PropsLibraryPanelProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedBlueprint = selectedProp ? findPropBlueprint(selectedProp.blueprintId) : null;

  const filteredProps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let base = PROP_CATALOGUE.slice();

    if (filterTab === 'favorites') {
      base = base.filter((p) => favoritePropIds.includes(p.id));
    } else if (filterTab === 'recent') {
      const order = new Map(recentPropIds.map((id, i) => [id, i]));
      base = base
        .filter((p) => order.has(p.id))
        .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
    } else if (filterTab !== 'all') {
      base = base.filter((p) => p.category === filterTab);
    }

    if (q) {
      base = base.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.note.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    return base;
  }, [filterTab, searchQuery, favoritePropIds, recentPropIds]);

  return (
    <div className="space-y-5 text-xs">
      {/* SELECTED PROP INSPECTOR */}
      {selectedProp && (
        <div className="rounded-[var(--radius)] border border-gold bg-ivory p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium text-ink">
                {selectedProp.label || selectedBlueprint?.name || 'Placed Prop'}
              </p>
              <p className="text-[11px] text-ink-soft tabular-nums">
                Position: x {selectedProp.x}m, z {selectedProp.z}m ·{' '}
                {selectedProp.locked ? 'Locked' : 'Drag in 3D (0.25m snap)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectProp(null)}
              className="text-ink-soft underline"
            >
              Done
            </button>
          </div>

          {/* Scale S / M / L */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ink-soft">Scale</span>
            <div className="flex gap-1">
              {(['S', 'M', 'L'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  disabled={Boolean(selectedProp.locked)}
                  onClick={() => onScaleProp(selectedProp.instanceId, sc)}
                  className={`min-h-[34px] min-w-[38px] rounded-full border px-2.5 text-[11px] font-medium disabled:opacity-45 ${
                    (selectedProp.scale ?? 'M') === sc
                      ? 'border-forest bg-forest text-cream'
                      : 'border-line bg-cream text-ink'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          {/* Accent Tint Override */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wider text-ink-soft">Finish Tint</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Custom prop finish colour"
                value={selectedProp.customHex || '#c9a45c'}
                onChange={(e) => onSetPropCustomHex(selectedProp.instanceId, e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-line bg-cream p-0.5"
              />
              {selectedProp.customHex && (
                <button
                  type="button"
                  onClick={() => onSetPropCustomHex(selectedProp.instanceId, undefined)}
                  className="text-[11px] text-ink-soft underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              disabled={Boolean(selectedProp.locked)}
              onClick={() => onRotateProp(selectedProp.instanceId, -Math.PI / 6)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              −30°
            </button>
            <button
              type="button"
              disabled={Boolean(selectedProp.locked)}
              onClick={() => onRotateProp(selectedProp.instanceId, Math.PI / 6)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 disabled:opacity-45"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              +30°
            </button>
            <button
              type="button"
              onClick={() => onToggleLockProp(selectedProp.instanceId)}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-2.5 py-1 ${
                selectedProp.locked
                  ? 'border-gold bg-forest text-cream'
                  : 'border-line bg-cream text-ink'
              }`}
            >
              {selectedProp.locked ? (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {selectedProp.locked ? 'Locked' : 'Lock'}
            </button>
            <button
              type="button"
              onClick={() => onToggleHideProp(selectedProp.instanceId)}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-2.5 py-1 ${
                selectedProp.hidden
                  ? 'border-clay bg-cream text-clay'
                  : 'border-line bg-cream text-ink'
              }`}
            >
              {selectedProp.hidden ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {selectedProp.hidden ? 'Hidden' : 'Hide'}
            </button>
            <button
              type="button"
              onClick={() => onDuplicateProp(selectedProp.instanceId)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1"
            >
              <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => {
                const count = onApplyToAllSimilar(selectedProp.instanceId);
                onToast(
                  count > 0
                    ? `Applied scale & finish to ${count} similar piece${count === 1 ? '' : 's'}.`
                    : 'No other similar pieces placed yet.'
                );
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-forest/40 bg-cream px-2.5 py-1 text-forest"
            >
              Apply to all similar
            </button>
            <button
              type="button"
              onClick={() => onRemoveProp(selectedProp.instanceId)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-clay/40 bg-ivory px-2.5 py-1 text-clay"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>
      )}

      {/* PLACED ITEMS LAYER LIST */}
      {placedProps.length > 0 && (
        <div className="rounded-[var(--radius)] border border-line bg-ivory p-3 space-y-2">
          <p className="uppercase tracking-wider text-ink-soft">
            Placed in Room ({placedProps.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {placedProps.map((p) => {
              const bp = findPropBlueprint(p.blueprintId);
              const isSel = selectedProp?.instanceId === p.instanceId;
              return (
                <button
                  key={p.instanceId}
                  type="button"
                  onClick={() => onSelectProp(p.instanceId)}
                  className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] ${
                    isSel
                      ? 'border-forest bg-forest text-cream'
                      : 'border-line bg-cream text-ink'
                  } ${p.hidden ? 'opacity-55 line-through' : ''}`}
                >
                  <span>{bp?.name ?? p.blueprintId}</span>
                  {p.locked && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SEARCH + 150-PROP LIBRARY */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="uppercase tracking-wider text-ink-soft">
            Prop Library ({PROP_CATALOGUE.length} items)
          </p>
          <span className="text-[11px] text-ink-soft tabular-nums">
            Showing {filteredProps.length}
          </span>
        </div>

        {/* Search Field */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search 150 studio props"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search jhoola, 360 booth, chai bar, uplight..."
            className="min-h-[40px] w-full rounded-full border border-line bg-ivory pl-9 pr-3.5 text-xs text-ink placeholder:text-ink-soft/70 focus:border-forest focus:outline-none"
          />
        </div>

        {/* Category & Smart Chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] ${
              filterTab === 'all'
                ? 'border-forest bg-forest text-cream font-medium'
                : 'border-line bg-ivory text-ink'
            }`}
          >
            All ({PROP_CATALOGUE.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('favorites')}
            className={`min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] ${
              filterTab === 'favorites'
                ? 'border-forest bg-forest text-cream font-medium'
                : 'border-line bg-ivory text-ink'
            }`}
          >
            Favourites ({favoritePropIds.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('recent')}
            className={`min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] ${
              filterTab === 'recent'
                ? 'border-forest bg-forest text-cream font-medium'
                : 'border-line bg-ivory text-ink'
            }`}
          >
            Recent ({recentPropIds.length})
          </button>
          {PROP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterTab(cat)}
              className={`min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] ${
                filterTab === cat
                  ? 'border-forest bg-forest text-cream font-medium'
                  : 'border-line bg-ivory text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Filtered Prop Cards */}
        {filteredProps.length === 0 ? (
          <div className="rounded-[var(--radius)] border border-line bg-ivory p-4 text-center text-ink-soft">
            No props match your filter. Try clearing the search query.
          </div>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {filteredProps.map((bp) => {
              const isFav = favoritePropIds.includes(bp.id);
              const costMult = getPropCostMultiplier('M');
              return (
                <div
                  key={bp.id}
                  className="flex items-center justify-between gap-2.5 rounded-[var(--radius)] border border-line bg-ivory p-2.5"
                >
                  <PropGlyph kind={bp.kind} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-medium text-ink">{bp.name}</p>
                    </div>
                    <p className="line-clamp-2 text-[11px] text-ink-soft">{bp.note}</p>
                    <p className="mt-0.5 text-[10px] text-ink-soft tabular-nums">
                      PKR {(bp.costPKR * costMult).toLocaleString()}
                      {bp.stemCount > 0 ? ` · +${bp.stemCount} stems` : ''}
                      {bp.candleCount > 0 ? ` · ${bp.candleCount} candles` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={isFav ? `Remove ${bp.name} from favourites` : `Favourite ${bp.name}`}
                      onClick={() => onToggleFavoriteProp(bp.id)}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border ${
                        isFav
                          ? 'border-gold bg-cream text-clay'
                          : 'border-line bg-cream text-ink-soft'
                      }`}
                    >
                      <Heart
                        className="h-3.5 w-3.5"
                        fill={isFav ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onAddProp(bp.id);
                        onToast(`Placed ${bp.name} (drag to position).`);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-forest px-3 py-1.5 text-xs font-medium text-cream can-hover:hover:bg-forest-hover"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SAVED CONCEPTS TRAY */}
      <div className="border-t border-line pt-4">
        <p className="mb-2 uppercase tracking-wider text-ink-soft">
          Saved Concepts ({savedConcepts.length})
        </p>
        {savedConcepts.length === 0 ? (
          <p className="text-ink-soft">
            Click “Save” in the viewport bar to capture thumbnails and compare two looks in A/B Duel.
          </p>
        ) : (
          <div className="space-y-2.5">
            {savedConcepts.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-[var(--radius)] border border-line bg-ivory p-2.5"
              >
                {c.thumbnail ? (
                  <img
                    src={c.thumbnail}
                    alt={c.name}
                    className="h-14 w-20 rounded border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-20 items-center justify-center rounded bg-cream text-[10px] text-ink-soft">
                    3D Look
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{c.name}</p>
                  <p className="text-[11px] text-ink-soft">
                    {c.design.guests} guests · {c.savedAt}
                  </p>
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadConcept(c.id);
                        onToast(`Loaded "${c.name}".`);
                      }}
                      className="text-[11px] font-medium text-forest underline"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConcept(c.id)}
                      className="text-[11px] text-clay underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
