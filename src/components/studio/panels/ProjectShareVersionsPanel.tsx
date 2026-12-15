'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Download,
  Film,
  GitCompare,
  History,
  Link2,
  Lock,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type { EventDesignState } from '../../../lib/studio/catalogue';
import type { PlannerModeState } from '../../../lib/studio/studio-store';
import {
  computeRiggingLoadKg,
  diffDesignVersions,
  encodeShareFragment,
  parseTwtProject,
  serializeTwtProject,
  type NamedVersion,
} from '../../../lib/studio/studio-export-utils';

interface ProjectShareVersionsPanelProps {
  events: EventDesignState[];
  activeDesign: EventDesignState;
  namedVersions: NamedVersion[];
  plannerMode: PlannerModeState;
  isRecordingTour: boolean;
  onSaveNamedVersion: (name: string, note: string) => void;
  onRestoreNamedVersion: (id: string) => void;
  onDeleteNamedVersion: (id: string) => void;
  onUnlockPlanner: (pin: string) => boolean;
  onLockPlanner: () => void;
  onSetPlannerConfig: (patch: Partial<Omit<PlannerModeState, 'unlocked'>>) => void;
  onImportProject: (events: EventDesignState[], versions?: NamedVersion[]) => void;
  onOpenPanorama: () => void;
  onToggleTourRecording: () => void;
  onToast: (msg: string) => void;
}

export function ProjectShareVersionsPanel({
  events,
  activeDesign,
  namedVersions,
  plannerMode,
  isRecordingTour,
  onSaveNamedVersion,
  onRestoreNamedVersion,
  onDeleteNamedVersion,
  onUnlockPlanner,
  onLockPlanner,
  onSetPlannerConfig,
  onImportProject,
  onOpenPanorama,
  onToggleTourRecording,
  onToast,
}: ProjectShareVersionsPanelProps) {
  const [versionName, setVersionName] = useState('');
  const [versionNote, setVersionNote] = useState('');
  const [diffId, setDiffId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const riggingAudit = computeRiggingLoadKg(activeDesign);
  const diffTarget = namedVersions.find((v) => v.id === diffId) ?? null;
  const diffResult = diffTarget ? diffDesignVersions(diffTarget.design, activeDesign) : null;

  const handleCopyShareUrl = () => {
    const fragment = encodeShareFragment(events);
    const shareUrl = `${window.location.origin}${window.location.pathname}#${fragment}`;
    navigator.clipboard?.writeText(shareUrl);
    onToast('Copied compressed #share link (read-only client preview).');
  };

  const handleDownloadTwtJson = () => {
    const json = serializeTwtProject(events, namedVersions);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDesign.eventName.toLowerCase().replace(/\s+/g, '-')}.twt.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported .twt.json studio project file.');
  };

  const handleUploadTwtJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const parsed = parseTwtProject(reader.result);
      if (!parsed) {
        onToast('Invalid .twt.json project file.');
        return;
      }
      onImportProject(parsed.events, parsed.namedVersions);
      onToast(`Loaded ${parsed.events.length} event(s) from .twt.json.`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. EXPORT, SHARE LINK, 360 PANORAMA & WEBM TOUR */}
      <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-2.5">
        <p className="text-[11px] uppercase tracking-wider text-ink-soft">
          Share, Media &amp; Archive
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-forest bg-cream px-3 py-1 font-medium text-forest can-hover:bg-forest can-hover:text-cream"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Share URL
          </button>
          <button
            type="button"
            onClick={handleDownloadTwtJson}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-ink can-hover:border-forest"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save .twt.json
          </button>
          <label className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-ink can-hover:border-forest">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Load .twt.json
            <input
              type="file"
              accept=".json,.twt.json"
              className="sr-only"
              onChange={(e) => handleUploadTwtJson(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={onOpenPanorama}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-gold bg-cream px-3 py-1 font-medium text-forest"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            360° Panorama
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTourRecording}
          className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 font-medium ${
            isRecordingTour
              ? 'border-clay bg-clay text-cream'
              : 'border-forest bg-forest text-cream can-hover:bg-forest-hover'
          }`}
        >
          <Film className="h-3.5 w-3.5" aria-hidden="true" />
          {isRecordingTour ? 'Stop & Save WebM Video Tour' : 'Record Guided Tour (.webm)'}
        </button>
      </div>

      {/* 2. NAMED VERSIONS & DIFF */}
      <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-ink-soft">
            <History className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            Named Versions ({namedVersions.length})
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveNamedVersion(
              versionName || `Revision ${namedVersions.length + 1}`,
              versionNote
            );
            setVersionName('');
            setVersionNote('');
            onToast('Saved named revision snapshot.');
          }}
          className="space-y-1.5"
        >
          <div className="flex gap-1.5">
            <input
              type="text"
              value={versionName}
              onChange={(e) => setVersionName(e.target.value)}
              placeholder="Revision name (e.g. Client Round 2)"
              className="min-h-[38px] flex-1 rounded-full border border-line bg-cream px-3 text-ink"
            />
            <button
              type="submit"
              className="min-h-[38px] rounded-full bg-forest px-3.5 font-medium text-cream"
            >
              Snapshot
            </button>
          </div>
          <input
            type="text"
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
            placeholder="Optional planner note..."
            className="min-h-[34px] w-full rounded-full border border-line bg-cream px-3 text-[11px] text-ink"
          />
        </form>

        {namedVersions.length > 0 && (
          <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
            {namedVersions.map((ver) => (
              <div
                key={ver.id}
                className="rounded-[var(--radius)] border border-line bg-cream p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-ink">{ver.name}</p>
                  <span className="text-[10px] text-ink-soft">{ver.createdAt}</span>
                </div>
                {ver.authorNote && (
                  <p className="text-[11px] italic text-ink-soft">{ver.authorNote}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setDiffId((cur) => (cur === ver.id ? null : ver.id))}
                    className="inline-flex items-center gap-1 text-[11px] text-forest underline"
                  >
                    <GitCompare className="h-3 w-3" aria-hidden="true" />
                    {diffId === ver.id ? 'Hide diff' : 'Compare'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreNamedVersion(ver.id);
                      onToast(`Restored "${ver.name}".`);
                    }}
                    className="text-[11px] font-medium text-ink underline"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNamedVersion(ver.id)}
                    aria-label={`Delete ${ver.name}`}
                    className="ml-auto text-clay"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {diffResult && diffTarget && (
          <div className="rounded-[var(--radius)] border border-gold bg-cream p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="font-medium text-forest">
                Diff vs &quot;{diffTarget.name}&quot;
              </p>
              <span className="tabular-nums font-medium text-ink">
                {diffResult.costDeltaPkr >= 0 ? '+' : ''}
                PKR {diffResult.costDeltaPkr.toLocaleString()}
              </span>
            </div>
            {diffResult.diffs.length === 0 ? (
              <p className="text-[11px] text-ink-soft">No architectural changes from this version.</p>
            ) : (
              <ul className="space-y-1 text-[11px]">
                {diffResult.diffs.map((d) => (
                  <li key={d.field} className="flex justify-between gap-2">
                    <span className="text-ink-soft">{d.label}</span>
                    <span className="truncate text-right text-ink">
                      {d.before} → <strong>{d.after}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* 3. RIGGING LOAD & STRUCTURAL AUDIT */}
      <div
        className={`rounded-[var(--radius)] border p-3.5 space-y-1.5 ${
          riggingAudit.status === 'overload'
            ? 'border-clay bg-ivory text-clay'
            : riggingAudit.status === 'caution'
              ? 'border-gold bg-ivory text-ink'
              : 'border-line bg-ivory text-ink'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-medium">
            {riggingAudit.status === 'safe' ? (
              <ShieldCheck className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Overhead Rigging Audit
          </span>
          <span className="tabular-nums text-[11px] font-medium">
            {riggingAudit.totalKg} / {riggingAudit.maxRecommendedKg} kg
          </span>
        </div>
        {riggingAudit.warning ? (
          <p className="text-[11px]">{riggingAudit.warning}</p>
        ) : (
          <p className="text-[11px] text-ink-soft">
            Suspended truss weight is safely within venue ceiling limits.
          </p>
        )}
      </div>

      {/* 4. PIN-PROTECTED PLANNER MODE */}
      <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="inline-flex items-center gap-1.5 font-medium text-ink">
            {plannerMode.unlocked ? (
              <Unlock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
            )}
            Planner Mode (Studio Internal)
          </p>
          {plannerMode.unlocked && (
            <button
              type="button"
              onClick={onLockPlanner}
              className="text-[11px] text-clay underline"
            >
              Lock
            </button>
          )}
        </div>

        {!plannerMode.unlocked ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = onUnlockPlanner(pinInput);
              setPinError(!ok);
              if (ok) {
                setPinInput('');
                onToast('Planner Mode unlocked.');
              }
            }}
            className="space-y-1.5"
          >
            <div className="flex gap-1.5">
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="Enter studio PIN (default: 2700)"
                aria-label="Planner PIN"
                className="min-h-[38px] flex-1 rounded-full border border-line bg-cream px-3 text-ink"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-full bg-forest px-3.5 font-medium text-cream"
              >
                Unlock
              </button>
            </div>
            {pinError && <p className="text-[11px] text-clay">Incorrect studio PIN.</p>}
          </form>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="pl-margin" className="block text-[10px] uppercase text-ink-soft">
                  Margin Adjust (%)
                </label>
                <input
                  id="pl-margin"
                  type="number"
                  min={-25}
                  max={80}
                  value={plannerMode.marginPercent}
                  onChange={(e) =>
                    onSetPlannerConfig({ marginPercent: Number(e.target.value) || 0 })
                  }
                  className="mt-1 min-h-[36px] w-full rounded-[var(--radius)] border border-line bg-cream px-2.5 tabular-nums text-ink"
                />
              </div>
              <div>
                <label htmlFor="pl-adj" className="block text-[10px] uppercase text-ink-soft">
                  Custom PKR Delta
                </label>
                <input
                  id="pl-adj"
                  type="number"
                  step={10000}
                  value={plannerMode.customAdjustmentPkr}
                  onChange={(e) =>
                    onSetPlannerConfig({ customAdjustmentPkr: Number(e.target.value) || 0 })
                  }
                  className="mt-1 min-h-[36px] w-full rounded-[var(--radius)] border border-line bg-cream px-2.5 tabular-nums text-ink"
                />
              </div>
            </div>
            <div>
              <label htmlFor="pl-notes" className="block text-[10px] uppercase text-ink-soft">
                Vendor &amp; Crew Rigging Notes (Internal Only)
              </label>
              <textarea
                id="pl-notes"
                rows={2}
                value={plannerMode.vendorNotes}
                onChange={(e) => onSetPlannerConfig({ vendorNotes: e.target.value })}
                placeholder="Truss load-in 6 AM, generator backup, floral chiller van..."
                className="mt-1 w-full rounded-[var(--radius)] border border-line bg-cream p-2 text-[11px] text-ink"
              />
            </div>
            <p className="inline-flex items-center gap-1 text-[10px] text-forest">
              <Check className="h-3 w-3" aria-hidden="true" />
              Pricing overrides sync to Proposal totals automatically.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
