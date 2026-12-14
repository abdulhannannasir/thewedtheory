'use client';

import React, { useMemo, useState } from 'react';
import { Download, Plus, Printer, Upload, Users } from 'lucide-react';
import type { EventDesignState } from '../../../lib/studio/catalogue';
import { tableCount } from '../../../lib/studio/studio-manifest';
import { formatSeatingCsv, parseSeatingCsv } from '../../../lib/studio/floor-plan-utils';

interface SeatingChartPanelProps {
  design: EventDesignState;
  onSetTableGuests: (tableNum: number, guestList: string[]) => void;
  onImportSeating: (map: Record<number, string[]>) => void;
  onToast: (msg: string) => void;
}

export function SeatingChartPanel({
  design,
  onSetTableGuests,
  onImportSeating,
  onToast,
}: SeatingChartPanelProps) {
  const count = tableCount(design.guests, design.seatingId);
  const [activeTable, setActiveTable] = useState(1);
  const [guestInput, setGuestInput] = useState('');
  const [csvText, setCsvText] = useState('');
  const [showCsvPaste, setShowCsvPaste] = useState(false);

  const assignments = design.seatingAssignments ?? {};

  const totalAssigned = useMemo(
    () =>
      Object.values(assignments).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0
      ),
    [assignments]
  );

  const tableNums = useMemo(() => Array.from({ length: count }, (_, i) => i + 1), [count]);

  const currentGuests = assignments[activeTable] ?? [];

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const name = guestInput.trim();
    if (!name) return;
    if (!currentGuests.includes(name)) {
      onSetTableGuests(activeTable, [...currentGuests, name]);
    }
    setGuestInput('');
  };

  const handleCsvFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const parsed = parseSeatingCsv(reader.result);
        const tableTotal = Object.keys(parsed).length;
        if (tableTotal > 0) {
          onImportSeating(parsed);
          onToast(`Imported seating for ${tableTotal} tables.`);
        } else {
          onToast('No valid "Table,Guest Name" rows found in CSV.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadCsv = () => {
    const csv = formatSeatingCsv(assignments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${design.eventName.toLowerCase().replace(/\s+/g, '-')}-seating.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded seating chart CSV.');
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-line bg-ivory p-3">
        <div>
          <p className="uppercase tracking-wider text-ink-soft">Guest Seating Chart</p>
          <p className="mt-0.5 font-medium text-ink tabular-nums">
            {totalAssigned} guests assigned across {count} tables
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-line bg-cream px-3 py-1 text-ink can-hover:border-forest">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            CSV Import
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => handleCsvFile(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={() => setShowCsvPaste((s) => !s)}
            className="min-h-[36px] rounded-full border border-line bg-cream px-3 py-1 text-ink"
          >
            Paste CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line bg-cream px-3 py-1 text-ink"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-forest bg-forest px-3 py-1 text-cream"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Place Cards
          </button>
        </div>
      </div>

      {showCsvPaste && (
        <div className="rounded-[var(--radius)] border border-gold bg-ivory p-3 space-y-2">
          <p className="text-[11px] text-ink-soft">
            Paste rows as <code className="font-mono">Table,Guest Name</code> (e.g. <code className="font-mono">1,Zara Khan</code>):
          </p>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={'1,Zara Khan\n1,Ahmed Malik\n2,Salma Tariq'}
            className="w-full rounded-[var(--radius)] border border-line bg-cream p-2 text-xs text-ink"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCsvPaste(false)}
              className="min-h-[34px] rounded-full border border-line px-3 py-1"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const parsed = parseSeatingCsv(csvText);
                const keys = Object.keys(parsed).length;
                if (keys > 0) {
                  onImportSeating(parsed);
                  setShowCsvPaste(false);
                  setCsvText('');
                  onToast(`Imported guests across ${keys} tables.`);
                } else {
                  onToast('Could not parse Table,Guest rows.');
                }
              }}
              className="min-h-[34px] rounded-full bg-forest px-3 py-1 text-cream"
            >
              Apply CSV
            </button>
          </div>
        </div>
      )}

      {/* Table Selector Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tableNums.map((num) => {
          const nCount = assignments[num]?.length ?? 0;
          const active = activeTable === num;
          return (
            <button
              key={num}
              type="button"
              onClick={() => setActiveTable(num)}
              className={`min-h-[36px] shrink-0 rounded-full border px-3 py-1 tabular-nums ${
                active
                  ? 'border-forest bg-forest text-cream font-medium'
                  : 'border-line bg-ivory text-ink'
              }`}
            >
              T{num} {nCount > 0 ? `(${nCount})` : ''}
            </button>
          );
        })}
      </div>

      {/* Active Table Guests */}
      <div className="rounded-[var(--radius)] border border-line bg-ivory p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="inline-flex items-center gap-1.5 font-medium text-ink">
            <Users className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            Table {activeTable} ({currentGuests.length} seated)
          </p>
          {currentGuests.length > 0 && (
            <button
              type="button"
              onClick={() => onSetTableGuests(activeTable, [])}
              className="text-[11px] text-clay underline"
            >
              Clear table
            </button>
          )}
        </div>

        <form onSubmit={handleAddGuest} className="flex gap-2">
          <input
            type="text"
            value={guestInput}
            onChange={(e) => setGuestInput(e.target.value)}
            placeholder={`Add guest to Table ${activeTable}...`}
            aria-label={`Add guest to Table ${activeTable}`}
            className="min-h-[40px] flex-1 rounded-full border border-line bg-cream px-3.5 text-xs text-ink"
          />
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-forest px-3.5 text-cream"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </form>

        {currentGuests.length === 0 ? (
          <p className="text-[11px] text-ink-soft">
            No guests assigned to Table {activeTable} yet. Add names above or import a CSV guest list.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {currentGuests.map((guest) => (
              <span
                key={guest}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] text-ink"
              >
                <span>{guest}</span>
                <button
                  type="button"
                  aria-label={`Remove ${guest} from Table ${activeTable}`}
                  onClick={() =>
                    onSetTableGuests(
                      activeTable,
                      currentGuests.filter((g) => g !== guest)
                    )
                  }
                  className="text-clay"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Printable Place Card Summary */}
      {totalAssigned > 0 && (
        <div className="print-shell rounded-[var(--radius)] border border-line bg-ivory p-3">
          <p className="mb-2 text-[11px] uppercase tracking-wider text-ink-soft">
            Place-Card Directory ({totalAssigned} guests)
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-48 overflow-y-auto print:max-h-none print:overflow-visible">
            {Object.entries(assignments)
              .filter(([, list]) => list.length > 0)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([tbl, list]) => (
                <div key={tbl} className="print-card rounded border border-line bg-cream p-2">
                  <p className="font-medium text-forest">Table {tbl}</p>
                  <p className="mt-0.5 text-[11px] text-ink-soft">{list.join(' · ')}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
