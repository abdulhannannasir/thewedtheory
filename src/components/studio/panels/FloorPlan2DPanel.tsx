'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  FlipHorizontal2,
  Ruler,
  Sparkles,
} from 'lucide-react';
import {
  findPropBlueprint,
  type EventDesignState,
} from '../../../lib/studio/catalogue';
import {
  computeFloorPlanWarnings,
  distanceBetweenPointsM,
  type FloorPoint,
  type TableFootprint,
} from '../../../lib/studio/floor-plan-utils';
import { getTablePositions } from '../r3f/RoomLayers';

interface FloorPlan2DPanelProps {
  design: EventDesignState;
  selectedPropId: string | null;
  onSelectProp: (instanceId: string | null) => void;
  onMoveProp: (instanceId: string, x: number, z: number, recordHistory?: boolean) => void;
  onAutoArrangeProps: () => void;
  onMirrorProps: () => void;
  onToast: (msg: string) => void;
}

const WORLD_MIN_X = -14;
const WORLD_MAX_X = 14;
const WORLD_MIN_Z = -13.5;
const WORLD_MAX_Z = 14.5;
const SVG_SIZE = 560;
const SCALE = SVG_SIZE / (WORLD_MAX_X - WORLD_MIN_X); // 20 px per meter

function toSvgX(x: number): number {
  return (x - WORLD_MIN_X) * SCALE;
}

function toSvgY(z: number): number {
  return (z - WORLD_MIN_Z) * SCALE;
}

function fromClientPoint(
  svgEl: SVGSVGElement,
  clientX: number,
  clientY: number
): FloorPoint {
  const rect = svgEl.getBoundingClientRect();
  const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * SVG_SIZE;
  const ny = ((clientY - rect.top) / Math.max(1, rect.height)) * SVG_SIZE;
  return {
    x: Math.round((WORLD_MIN_X + nx / SCALE) * 4) / 4,
    z: Math.round((WORLD_MIN_Z + ny / SCALE) * 4) / 4,
  };
}

export function FloorPlan2DPanel({
  design,
  selectedPropId,
  onSelectProp,
  onMoveProp,
  onAutoArrangeProps,
  onMirrorProps,
  onToast,
}: FloorPlan2DPanelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [measureMode, setMeasureMode] = useState(false);
  const [measureA, setMeasureA] = useState<FloorPoint | null>(null);
  const [measureB, setMeasureB] = useState<FloorPoint | null>(null);

  const tables = useMemo<TableFootprint[]>(() => {
    return getTablePositions(design).map((t, index) => ({
      index,
      x: t.x,
      z: t.z,
      isBanquet: t.isBanquet,
      radius: t.isBanquet ? 1.55 : 1.05,
    }));
  }, [design]);

  const warnings = useMemo(
    () => computeFloorPlanWarnings(tables, design.placedProps, design.layerEnabled.stage, 1.2),
    [tables, design.placedProps, design.layerEnabled.stage]
  );

  const measuredMeters =
    measureA && measureB ? distanceBetweenPointsM(measureA, measureB) : null;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!measureMode || !svgRef.current) return;
    const pt = fromClientPoint(svgRef.current, e.clientX, e.clientY);
    if (!measureA || (measureA && measureB)) {
      setMeasureA(pt);
      setMeasureB(null);
    } else {
      setMeasureB(pt);
      const dist = distanceBetweenPointsM(measureA, pt);
      onToast(`Measured span: ${dist.toFixed(2)} m`);
    }
  };

  return (
    <div className="flex h-full flex-col bg-ivory text-ink font-studio text-xs">
      {/* 2D Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onAutoArrangeProps();
              onToast('Auto-arranged unlocked props into clear aisle pockets.');
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-forest bg-ivory px-3 py-1 font-medium text-forest can-hover:hover:bg-forest can-hover:hover:text-cream"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Auto-arrange
          </button>
          <button
            type="button"
            onClick={() => {
              onMirrorProps();
              onToast('Mirrored props symmetrically across central aisle.');
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-ivory px-3 py-1 text-ink can-hover:border-forest"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
            Mirror symmetry
          </button>
          <button
            type="button"
            onClick={() => {
              setMeasureMode((m) => !m);
              setMeasureA(null);
              setMeasureB(null);
            }}
            aria-pressed={measureMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 ${
              measureMode
                ? 'border-gold bg-forest text-cream'
                : 'border-line bg-ivory text-ink can-hover:border-forest'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
            {measureMode ? 'Tap 2 points…' : 'Measure tape'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {measuredMeters !== null && (
            <span className="rounded-full border border-gold bg-ivory px-2.5 py-1 font-medium text-forest tabular-nums">
              {measuredMeters.toFixed(2)} m
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              warnings.length > 0
                ? 'border border-clay/50 bg-ivory text-clay'
                : 'border border-forest/30 bg-ivory text-forest'
            }`}
          >
            {warnings.length > 0 ? (
              <>
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                {warnings.length} clearance alert{warnings.length === 1 ? '' : 's'} (&lt;1.2 m)
              </>
            ) : (
              'All aisles >= 1.2 m clear'
            )}
          </span>
        </div>
      </div>

      {/* Main Schematic SVG + Clearance List */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3 lg:flex-row">
        <div className="flex flex-1 items-center justify-center rounded-[var(--radius)] border border-line bg-[#faf8f2] p-2">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            onClick={handleSvgClick}
            onPointerMove={(e) => {
              if (!draggingId || !svgRef.current) return;
              const pt = fromClientPoint(svgRef.current, e.clientX, e.clientY);
              onMoveProp(draggingId, pt.x, pt.z, false);
            }}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
            role="img"
            aria-label="Interactive 2D floor plan schematic"
            className={`max-h-[420px] w-full max-w-[460px] select-none touch-none ${
              measureMode ? 'cursor-crosshair' : 'cursor-default'
            }`}
          >
            {/* 2m Architectural Grid */}
            {Array.from({ length: 15 }).map((_, i) => {
              const coord = -14 + i * 2;
              const p = toSvgX(coord);
              return (
                <React.Fragment key={`grid-${coord}`}>
                  <line x1={p} y1={0} x2={p} y2={SVG_SIZE} stroke="#ebe6d8" strokeWidth="1" />
                  <line x1={0} y1={p} x2={SVG_SIZE} y2={p} stroke="#ebe6d8" strokeWidth="1" />
                </React.Fragment>
              );
            })}

            {/* Room Perimeter */}
            <rect
              x={toSvgX(-13.2)}
              y={toSvgY(-12.8)}
              width={26.4 * SCALE}
              height={26.2 * SCALE}
              fill="none"
              stroke="#35342a"
              strokeWidth="2"
              strokeDasharray="6 4"
            />

            {/* Fire Exits */}
            {[
              { x: -13.2, z: -2, label: 'FIRE EXIT' },
              { x: 13.2, z: -2, label: 'FIRE EXIT' },
              { x: -7.5, z: 13.4, label: 'EXIT' },
              { x: 7.5, z: 13.4, label: 'EXIT' },
            ].map((ex, i) => (
              <g key={`exit-${i}`} transform={`translate(${toSvgX(ex.x)}, ${toSvgY(ex.z)})`}>
                <rect x="-24" y="-8" width="48" height="16" rx="4" fill="#2f3b2b" />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#f1e9dc"
                  fontSize="8"
                  fontWeight="600"
                >
                  {ex.label}
                </text>
              </g>
            ))}

            {/* Processional Central Aisle */}
            <rect
              x={toSvgX(-1.25)}
              y={toSvgY(-6.8)}
              width={2.5 * SCALE}
              height={19.0 * SCALE}
              fill="#f1e9dc"
              stroke="#c9a45c"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <text
              x={toSvgX(0)}
              y={toSvgY(2.7)}
              transform={`rotate(-90 ${toSvgX(0)} ${toSvgY(2.7)})`}
              textAnchor="middle"
              fill="#6b675b"
              fontSize="9"
              letterSpacing="2"
            >
              CENTRAL AISLE (2.5 m)
            </text>

            {/* Stage Plinth */}
            {design.layerEnabled.stage && (
              <g>
                <rect
                  x={toSvgX(-5.5)}
                  y={toSvgY(-12.1)}
                  width={11 * SCALE}
                  height={5 * SCALE}
                  rx="6"
                  fill="#e5dac3"
                  stroke="#35342a"
                  strokeWidth="1.8"
                />
                <text
                  x={toSvgX(0)}
                  y={toSvgY(-9.6)}
                  textAnchor="middle"
                  fill="#35342a"
                  fontSize="12"
                  fontWeight="600"
                >
                  STAGE PLINTH (11 m × 5 m)
                </text>
              </g>
            )}

            {/* Entrance Portal */}
            {design.layerEnabled.entrance && (
              <g>
                <rect
                  x={toSvgX(-2.2)}
                  y={toSvgY(11.9)}
                  width={4.4 * SCALE}
                  height={1.1 * SCALE}
                  rx="4"
                  fill="#c9a45c"
                  opacity="0.35"
                  stroke="#c9a45c"
                />
                <text
                  x={toSvgX(0)}
                  y={toSvgY(12.6)}
                  textAnchor="middle"
                  fill="#35342a"
                  fontSize="9"
                  fontWeight="600"
                >
                  ENTRANCE PORTAL
                </text>
              </g>
            )}

            {/* Dining Tables T1..TN */}
            {tables.map((t) => {
              const tableNum = t.index + 1;
              const guestCount = design.seatingAssignments?.[tableNum]?.length ?? 0;
              return (
                <g key={`tbl-${t.index}`} transform={`translate(${toSvgX(t.x)}, ${toSvgY(t.z)})`}>
                  {t.isBanquet ? (
                    <rect
                      x={-1.38 * SCALE}
                      y={-0.6 * SCALE}
                      width={2.76 * SCALE}
                      height={1.2 * SCALE}
                      rx="4"
                      fill="#f8f5ec"
                      stroke="#6b675b"
                      strokeWidth="1.4"
                    />
                  ) : (
                    <circle
                      cx={0}
                      cy={0}
                      r={1.0 * SCALE}
                      fill="#f8f5ec"
                      stroke="#6b675b"
                      strokeWidth="1.4"
                    />
                  )}
                  <text
                    x="0"
                    y={guestCount > 0 ? '-1' : '3'}
                    textAnchor="middle"
                    fill="#35342a"
                    fontSize="9"
                    fontWeight="600"
                  >
                    T{tableNum}
                  </text>
                  {guestCount > 0 && (
                    <text x="0" y="9" textAnchor="middle" fill="#2f3b2b" fontSize="7.5">
                      {guestCount}p
                    </text>
                  )}
                </g>
              );
            })}

            {/* Placed Props (Draggable on 0.25m grid) */}
            {design.placedProps
              .filter((p) => !p.hidden)
              .map((prop) => {
                const bp = findPropBlueprint(prop.blueprintId);
                const isSel = selectedPropId === prop.instanceId;
                const px = toSvgX(prop.x);
                const py = toSvgY(prop.z);
                return (
                  <g
                    key={prop.instanceId}
                    transform={`translate(${px}, ${py})`}
                    onPointerDown={(e) => {
                      if (measureMode) return;
                      e.stopPropagation();
                      onSelectProp(prop.instanceId);
                      if (!prop.locked) setDraggingId(prop.instanceId);
                    }}
                    className={prop.locked ? 'cursor-not-allowed' : 'cursor-grab'}
                  >
                    <circle
                      cx={0}
                      cy={0}
                      r={isSel ? 13 : 10}
                      fill={prop.customHex || (isSel ? '#2f3b2b' : '#c9a45c')}
                      stroke={prop.locked ? '#b86346' : isSel ? '#c9a45c' : '#35342a'}
                      strokeWidth={isSel ? 2.4 : 1.4}
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill={isSel ? '#f1e9dc' : '#1f1e18'}
                      fontSize="8"
                      fontWeight="700"
                    >
                      {(bp?.name ?? 'P').slice(0, 2).toUpperCase()}
                    </text>
                  </g>
                );
              })}

            {/* Clearance Warning Markers */}
            {warnings.map((w) => (
              <g key={w.id} transform={`translate(${toSvgX(w.x)}, ${toSvgY(w.z)})`}>
                <circle cx="0" cy="0" r="8" fill="#b86346" opacity="0.88" />
                <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">
                  !
                </text>
              </g>
            ))}

            {/* Measuring Tape Line */}
            {measureA && (
              <circle cx={toSvgX(measureA.x)} cy={toSvgY(measureA.z)} r="5" fill="#2f3b2b" />
            )}
            {measureA && measureB && (
              <g>
                <line
                  x1={toSvgX(measureA.x)}
                  y1={toSvgY(measureA.z)}
                  x2={toSvgX(measureB.x)}
                  y2={toSvgY(measureB.z)}
                  stroke="#c9a45c"
                  strokeWidth="2.5"
                  strokeDasharray="5 3"
                />
                <circle cx={toSvgX(measureB.x)} cy={toSvgY(measureB.z)} r="5" fill="#2f3b2b" />
              </g>
            )}
          </svg>
        </div>

        {/* Clearance Warnings & Quick Legend */}
        <div className="w-full space-y-2.5 lg:w-56">
          <div className="rounded-[var(--radius)] border border-line bg-cream p-3 space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider text-ink-soft">
              Circulation Audit
            </p>
            {warnings.length === 0 ? (
              <p className="text-[11px] text-forest">
                All tables, central processional aisle, and placed props maintain &ge; 1.2 m catering and guest clearance.
              </p>
            ) : (
              <ul className="max-h-40 space-y-1 overflow-y-auto text-[11px] text-clay">
                {warnings.map((w) => (
                  <li key={w.id} className="rounded bg-ivory px-2 py-1">
                    {w.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-[var(--radius)] border border-line bg-cream p-3 text-[11px] text-ink-soft space-y-1">
            <p className="font-medium text-ink">2D Controls</p>
            <p>• Drag coloured markers to move unlocked props (0.25 m snap).</p>
            <p>• Click Measure tape, then tap any two points on the plan.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
