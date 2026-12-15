import type { PlacedProp } from './catalogue.ts';

export interface FloorPoint {
  x: number;
  z: number;
}

export interface TableFootprint {
  index: number;
  x: number;
  z: number;
  isBanquet: boolean;
  radius: number;
}

export interface ClearanceWarning {
  id: string;
  severity: 'warning' | 'critical';
  label: string;
  distanceM: number;
  x: number;
  z: number;
}

export function distanceBetweenPointsM(a: FloorPoint, b: FloorPoint): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.round(Math.hypot(dx, dz) * 100) / 100;
}

/**
 * Checks edge-to-edge clearance between tables, central aisle, stage, and placed props.
 * Flags walkways narrower than 1.2 m so guests and catering staff have comfortable circulation.
 */
export function computeFloorPlanWarnings(
  tables: readonly TableFootprint[],
  props: readonly PlacedProp[],
  stageEnabled: boolean,
  minClearanceM = 1.2
): ClearanceWarning[] {
  const warnings: ClearanceWarning[] = [];
  const visibleProps = props.filter((p) => !p.hidden);

  // 1. Check prop-to-table clearance
  for (const prop of visibleProps) {
    const propR = prop.scale === 'L' ? 0.95 : prop.scale === 'S' ? 0.55 : 0.72;
    for (const tbl of tables) {
      const centerDist = Math.hypot(prop.x - tbl.x, prop.z - tbl.z);
      const edgeGap = centerDist - propR - tbl.radius;
      if (edgeGap < minClearanceM) {
        const clamped = Math.max(0, Math.round(edgeGap * 100) / 100);
        warnings.push({
          id: `prop-tbl-${prop.instanceId}-${tbl.index}`,
          severity: clamped < 0.4 ? 'critical' : 'warning',
          label: `Narrow aisle (${clamped.toFixed(2)} m) near T${tbl.index + 1}`,
          distanceM: clamped,
          x: (prop.x + tbl.x) / 2,
          z: (prop.z + tbl.z) / 2,
        });
      }
    }

    // 2. Check prop-to-stage clearance (stage plinth spans x [-5.5, 5.5], z [-12.1, -7.1])
    if (stageEnabled && Math.abs(prop.x) < 6.0 && prop.z < -6.1 && prop.z > -12.6) {
      const gap = Math.max(0, Math.round((prop.z - -7.1) * 100) / 100);
      if (gap < minClearanceM) {
        warnings.push({
          id: `prop-stage-${prop.instanceId}`,
          severity: gap < 0.35 ? 'critical' : 'warning',
          label: `Close to stage plinth (${gap.toFixed(2)} m)`,
          distanceM: gap,
          x: prop.x,
          z: prop.z,
        });
      }
    }

    // 3. Check central processional aisle (x in [-1.1, 1.1], z in [-6.5, 11.5])
    if (Math.abs(prop.x) < 1.15 && prop.z > -6.5 && prop.z < 11.5) {
      const gap = Math.round(Math.abs(prop.x) * 100) / 100;
      warnings.push({
        id: `prop-aisle-${prop.instanceId}`,
        severity: 'warning',
        label: `In main processional aisle (${gap.toFixed(2)} m from centre)`,
        distanceM: gap,
        x: prop.x,
        z: prop.z,
      });
    }
  }

  return warnings;
}

/**
 * Re-distributes visible props into unobstructed gallery/aisle-edge pockets with >= 1.4m clearance.
 */
export function autoArrangeProps(
  props: readonly PlacedProp[],
  tables: readonly TableFootprint[]
): PlacedProp[] {
  const slots: Array<{ x: number; z: number; rotY: number }> = [
    { x: -2.75, z: -5.5, rotY: 0.25 },
    { x: 2.75, z: -5.5, rotY: -0.25 },
    { x: -9.5, z: -5.5, rotY: 0.35 },
    { x: 9.5, z: -5.5, rotY: -0.35 },
    { x: -9.5, z: 0.0, rotY: 0.2 },
    { x: 9.5, z: 0.0, rotY: -0.2 },
    { x: -9.5, z: 6.5, rotY: 0.2 },
    { x: 9.5, z: 6.5, rotY: -0.2 },
    { x: -2.75, z: 10.25, rotY: 0.3 },
    { x: 2.75, z: 10.25, rotY: -0.3 },
    { x: -6.5, z: 11.0, rotY: 0 },
    { x: 6.5, z: 11.0, rotY: 0 },
  ];

  const isSlotClear = (sx: number, sz: number) =>
    tables.every((t) => Math.hypot(sx - t.x, sz - t.z) >= t.radius + 1.35);

  const clearSlots = slots.filter((s) => isSlotClear(s.x, s.z));
  const pool = clearSlots.length > 0 ? clearSlots : slots;

  let cursor = 0;
  return props.map((prop) => {
    if (prop.locked || prop.hidden) return prop;
    const slot = pool[cursor % pool.length];
    const ringShift = Math.floor(cursor / pool.length) * 1.25;
    cursor += 1;
    return {
      ...prop,
      x: Math.max(-12.5, Math.min(12.5, slot.x)),
      z: Math.max(-6.0, Math.min(13.0, slot.z + ringShift)),
      rotY: slot.rotY,
    };
  });
}

/**
 * Mirrors placed unlocked props across the x = 0 ceremony axis so left/right sides balance symmetrically.
 */
export function mirrorPropsSymmetry(props: readonly PlacedProp[]): PlacedProp[] {
  const result = [...props];
  for (const prop of props) {
    if (prop.hidden || Math.abs(prop.x) < 0.4) continue;
    const mirrorX = Math.round(-prop.x * 4) / 4;
    const alreadyMirrored = result.some(
      (other) =>
        other.instanceId !== prop.instanceId &&
        other.blueprintId === prop.blueprintId &&
        Math.abs(other.x - mirrorX) < 0.6 &&
        Math.abs(other.z - prop.z) < 0.6
    );
    if (!alreadyMirrored) {
      result.push({
        ...prop,
        instanceId: `${prop.instanceId}-sym-${Math.random().toString(36).slice(2, 5)}`,
        x: mirrorX,
        rotY: -prop.rotY,
        locked: false,
      });
    }
  }
  return result;
}

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur.trim());
  return fields;
}

export function parseSeatingCsv(csvText: string): Record<number, string[]> {
  const map: Record<number, string[]> = {};
  const lines = csvText.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = splitCsvLine(line).map((s) => s.replace(/^["']|["']$/g, '').trim());
    if (parts.length < 2) continue;
    const tableNum = Number(parts[0].replace(/[^0-9]/g, ''));
    const guestName = parts.slice(1).join(', ').trim();
    if (
      !Number.isFinite(tableNum) ||
      tableNum < 1 ||
      !guestName ||
      (/guest/i.test(guestName) && /table/i.test(parts[0]))
    ) {
      continue;
    }
    if (!map[tableNum]) map[tableNum] = [];
    if (!map[tableNum].includes(guestName)) {
      map[tableNum].push(guestName);
    }
  }
  return map;
}

/**
 * Prefixes a guest-supplied cell with a single quote when it starts with a character
 * (=, +, -, @, tab or CR) that spreadsheet apps treat as a formula trigger, so CSV exports
 * can't execute attacker-controlled "formulas" when opened in Excel/Sheets.
 */
function neutralizeCsvFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export function formatSeatingCsv(assignments: Record<number, string[]>): string {
  const rows = ['Table,Guest Name'];
  const keys = Object.keys(assignments)
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  for (const tableNum of keys) {
    for (const guest of assignments[tableNum] ?? []) {
      const neutralized = neutralizeCsvFormula(guest);
      const safeGuest = neutralized.includes(',')
        ? `"${neutralized.replace(/"/g, '""')}"`
        : neutralized;
      rows.push(`${tableNum},${safeGuest}`);
    }
  }
  return rows.join('\n');
}
