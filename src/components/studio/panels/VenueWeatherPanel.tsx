'use client';

import React, { useMemo, useState } from 'react';
import { CloudRain, Sparkles, Upload } from 'lucide-react';
import {
  SEASON_OPTIONS,
  STUDIO_VENUES,
  WEATHER_OPTIONS,
  type CustomHallConfig,
  type EventDesignState,
  type SeasonType,
  type VenueCategory,
  type WeatherType,
} from '../../../lib/studio/catalogue';

interface VenueWeatherPanelProps {
  design: EventDesignState;
  onSelectVenue: (venueId: string, defaultNight: number) => void;
  onToggleMarquee: (checked: boolean) => void;
  onSetWeather: (weather: WeatherType) => void;
  onSetSeason: (season: SeasonType) => void;
  onSetCustomHall: (patch: Partial<CustomHallConfig>) => void;
  onUpdateCustomPhoto: (patch: Partial<EventDesignState['customPhoto']>) => void;
  onToast: (msg: string) => void;
}

const VENUE_TABS: ReadonlyArray<{ id: VenueCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'heritage', label: 'Heritage' },
  { id: 'hotel', label: 'Hotels' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'destination', label: 'Destination' },
  { id: 'home', label: 'Home' },
  { id: 'custom', label: 'Custom' },
];

export function VenueWeatherPanel({
  design,
  onSelectVenue,
  onToggleMarquee,
  onSetWeather,
  onSetSeason,
  onSetCustomHall,
  onUpdateCustomPhoto,
  onToast,
}: VenueWeatherPanelProps) {
  const [catFilter, setCatFilter] = useState<VenueCategory | 'all'>('all');

  const filteredVenues = useMemo(() => {
    if (catFilter === 'all') return STUDIO_VENUES;
    return STUDIO_VENUES.filter((v) => v.category === catFilter);
  }, [catFilter]);

  const hall = design.customHall;

  return (
    <div className="space-y-4">
      {/* Venue Category Filter Chips */}
      <div className="space-y-2">
        <p className="text-[11px] uppercase tracking-wider text-ink-soft">
          Venue Setting ({filteredVenues.length})
        </p>
        <div className="flex flex-wrap gap-1">
          {VENUE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCatFilter(t.id)}
              className={`min-h-[32px] rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                catFilter === t.id
                  ? 'border-forest bg-forest text-cream font-medium'
                  : 'border-line bg-ivory text-ink-soft can-hover:hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {filteredVenues.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectVenue(v.id, v.defaultNight)}
              className={`w-full rounded-[var(--radius)] border p-3 text-left transition-colors ${
                design.venueId === v.id
                  ? 'border-forest bg-ivory ring-1 ring-forest'
                  : 'border-line bg-ivory/75 can-hover:hover:border-forest/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-ink">{v.name}</p>
                <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink-soft">
                  {v.category}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-soft">{v.summary}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Farmhouse / Home Marquee Toggle */}
      {(design.venueId === 'bedian-farmhouse' || design.venueId === 'gulberg-home') && (
        <label className="flex min-h-[44px] items-center justify-between rounded-[var(--radius)] border border-line bg-ivory px-3.5 py-2 text-xs">
          <span>Clear-span courtyard marquee</span>
          <input
            type="checkbox"
            checked={design.farmhouseMarquee}
            onChange={(e) => onToggleMarquee(e.target.checked)}
            className="h-4 w-4 accent-forest"
          />
        </label>
      )}

      {/* CUSTOM HALL BUILDER ("Build my venue") */}
      {design.venueId === 'custom-hall' && (
        <div className="rounded-[var(--radius)] border border-gold bg-ivory p-3.5 space-y-3 text-xs">
          <p className="flex items-center gap-1.5 font-medium text-ink">
            <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Custom Room Builder
          </p>

          <div>
            <div className="flex justify-between text-ink-soft">
              <label htmlFor="hall-width">Width</label>
              <span className="tabular-nums font-medium text-ink">{hall.widthM} m</span>
            </div>
            <input
              id="hall-width"
              type="range"
              min={14}
              max={40}
              step={1}
              value={hall.widthM}
              onChange={(e) => onSetCustomHall({ widthM: Number(e.target.value) })}
              className="mt-1 w-full accent-forest"
            />
          </div>

          <div>
            <div className="flex justify-between text-ink-soft">
              <label htmlFor="hall-length">Length</label>
              <span className="tabular-nums font-medium text-ink">{hall.lengthM} m</span>
            </div>
            <input
              id="hall-length"
              type="range"
              min={14}
              max={48}
              step={1}
              value={hall.lengthM}
              onChange={(e) => onSetCustomHall({ lengthM: Number(e.target.value) })}
              className="mt-1 w-full accent-forest"
            />
          </div>

          <div>
            <div className="flex justify-between text-ink-soft">
              <label htmlFor="hall-height">Ceiling Height</label>
              <span className="tabular-nums font-medium text-ink">{hall.heightM} m</span>
            </div>
            <input
              id="hall-height"
              type="range"
              min={4.5}
              max={14}
              step={0.5}
              value={hall.heightM}
              onChange={(e) => onSetCustomHall({ heightM: Number(e.target.value) })}
              className="mt-1 w-full accent-forest"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px] text-ink-soft">
              Floor Material
              <select
                value={hall.floorMaterial}
                onChange={(e) =>
                  onSetCustomHall({
                    floorMaterial: e.target.value as CustomHallConfig['floorMaterial'],
                  })
                }
                className="min-h-[38px] w-full rounded-[var(--radius)] border border-line bg-cream px-2 text-xs text-ink"
              >
                <option value="marble">Honed Marble</option>
                <option value="carpet">Woven Carpet</option>
                <option value="wood">Timber Parquet</option>
                <option value="lawn">Turf Lawn</option>
              </select>
            </label>

            <label className="space-y-1 text-[11px] text-ink-soft">
              Ceiling Structure
              <select
                value={hall.ceilingType}
                onChange={(e) =>
                  onSetCustomHall({
                    ceilingType: e.target.value as CustomHallConfig['ceilingType'],
                  })
                }
                className="min-h-[38px] w-full rounded-[var(--radius)] border border-line bg-cream px-2 text-xs text-ink"
              >
                <option value="coffered">Coffered Plaster</option>
                <option value="flat">Clean Flat Soffit</option>
                <option value="glass-atrium">Glass Atrium</option>
                <option value="open">Open Sky</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-[11px] text-ink-soft">
              Wall Tone
              <input
                type="color"
                aria-label="Custom hall wall color"
                value={hall.wallColor}
                onChange={(e) => onSetCustomHall({ wallColor: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border border-line bg-transparent p-0.5"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[11px] text-ink-soft">
              Doors
              <input
                type="number"
                min={1}
                max={4}
                value={hall.doorsCount}
                onChange={(e) =>
                  onSetCustomHall({
                    doorsCount: Math.max(1, Math.min(4, Number(e.target.value) || 1)),
                  })
                }
                className="min-h-[34px] w-14 rounded border border-line bg-cream px-2 text-center text-xs text-ink"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex min-h-[38px] items-center justify-between rounded border border-line bg-cream px-2.5">
              <span>Tall Windows</span>
              <input
                type="checkbox"
                checked={hall.hasWindows}
                onChange={(e) => onSetCustomHall({ hasWindows: e.target.checked })}
                className="h-4 w-4 accent-forest"
              />
            </label>
            <label className="flex min-h-[38px] items-center justify-between rounded border border-line bg-cream px-2.5">
              <span>Side Pillars</span>
              <input
                type="checkbox"
                checked={hall.hasPillars}
                onChange={(e) => onSetCustomHall({ hasPillars: e.target.checked })}
                className="h-4 w-4 accent-forest"
              />
            </label>
          </div>
        </div>
      )}

      {/* CUSTOM PHOTO ALIGNMENT */}
      {design.venueId === 'custom-photo' && (
        <div className="rounded-[var(--radius)] border border-gold bg-ivory p-3.5 space-y-3 text-xs">
          <p className="font-medium text-ink">Align uploaded site photo with 3D shadows</p>
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-forest bg-forest px-4 py-2 text-cream">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {design.customPhoto.dataUrl ? 'Change site photo' : 'Upload site photo'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onUpdateCustomPhoto({
                      dataUrl: reader.result,
                      fileName: file.name,
                    });
                    onToast(`Aligned "${file.name}" behind 3D floor.`);
                  }
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>

          <div>
            <div className="flex justify-between text-ink-soft">
              <label htmlFor="photo-horizon">Horizon alignment</label>
              <span className="tabular-nums">
                {Math.round(design.customPhoto.horizonOffset * 100)}%
              </span>
            </div>
            <input
              id="photo-horizon"
              type="range"
              min={-0.35}
              max={0.35}
              step={0.01}
              value={design.customPhoto.horizonOffset}
              onChange={(e) => onUpdateCustomPhoto({ horizonOffset: Number(e.target.value) })}
              className="mt-1 w-full accent-forest"
            />
          </div>

          <div>
            <div className="flex justify-between text-ink-soft">
              <label htmlFor="photo-scale">Photo backdrop scale</label>
              <span className="tabular-nums">
                {Math.round(design.customPhoto.photoScale * 100)}%
              </span>
            </div>
            <input
              id="photo-scale"
              type="range"
              min={0.6}
              max={1.8}
              step={0.05}
              value={design.customPhoto.photoScale}
              onChange={(e) => onUpdateCustomPhoto({ photoScale: Number(e.target.value) })}
              className="mt-1 w-full accent-forest"
            />
          </div>
        </div>
      )}

      {/* WEATHER & SEASON CONTROLS */}
      <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-3 text-xs">
        <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-ink-soft">
          <CloudRain className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
          Weather &amp; Sky
        </p>
        <div className="flex flex-wrap gap-1.5">
          {WEATHER_OPTIONS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onSetWeather(w.id)}
              title={w.note}
              className={`min-h-[34px] rounded-full border px-3 py-1 transition-colors ${
                design.weather === w.id
                  ? 'border-forest bg-forest text-cream font-medium'
                  : 'border-line bg-cream text-ink can-hover:hover:border-forest'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        <p className="pt-1 text-[11px] uppercase tracking-wider text-ink-soft">Season</p>
        <div className="grid grid-cols-4 gap-1">
          {SEASON_OPTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSetSeason(s.id)}
              className={`min-h-[34px] rounded-full border transition-colors ${
                design.season === s.id
                  ? 'border-forest bg-forest text-cream font-medium'
                  : 'border-line bg-cream text-ink can-hover:hover:border-forest'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}
