import { useMemo, useState } from 'react';
import type { WarehouseOverviewLayout, WarehouseOverviewLayoutObject } from '../lib/dashboardApi';

type Props = {
  layout: WarehouseOverviewLayout | null;
  loading?: boolean;
};

const PALETTE_BY_TYPE: Record<string, { fill: string; stroke: string }> = {
  ZONE: { fill: '#EFF6FF', stroke: '#1D4ED8' },
  SHELF: { fill: '#F8FAFC', stroke: '#475569' },
  BIN: { fill: '#FFFFFF', stroke: '#94A3B8' },
  DOCK: { fill: '#FEF3C7', stroke: '#B45309' },
  AISLE: { fill: '#F1F5F9', stroke: '#64748B' },
  WALL: { fill: '#E2E8F0', stroke: '#1E293B' },
  GATE: { fill: '#DCFCE7', stroke: '#15803D' },
  LABEL: { fill: 'transparent', stroke: '#94A3B8' },
};

const FILL_DEFAULT = '#F1F5F9';
const STROKE_DEFAULT = '#64748B';

const fillFor = (type: string, fill?: string | null) =>
  fill ?? PALETTE_BY_TYPE[type]?.fill ?? FILL_DEFAULT;
const strokeFor = (type: string, stroke?: string | null) =>
  stroke ?? PALETTE_BY_TYPE[type]?.stroke ?? STROKE_DEFAULT;

const LEGEND_ORDER = ['ZONE', 'SHELF', 'BIN', 'DOCK', 'AISLE', 'WALL', 'GATE'];

const WarehouseMap: React.FC<Props> = ({ layout, loading }) => {
  const w = layout?.canvasWidth ?? 1200;
  const h = layout?.canvasHeight ?? 800;
  const objects = useMemo<WarehouseOverviewLayoutObject[]>(
    () => [...(layout?.objects ?? [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)),
    [layout?.objects],
  );

  // Padding quanh canvas để dashed border không bị clip.
  const PAD = 24;
  const viewW = w + PAD * 2;
  const viewH = h + PAD * 2;

  const occupancyPct =
    layout && layout.totalBins > 0
      ? Math.round((layout.occupiedBins / layout.totalBins) * 100)
      : 0;

  const [hover, setHover] = useState<WarehouseOverviewLayoutObject | null>(null);

  const renderLabel = (o: WarehouseOverviewLayoutObject) => {
    if (!o.label) return null;
    // Font-size đo bằng unit viewBox; clamp theo cả width và height.
    const baseSize = Math.max(10, Math.min(o.width, o.height) / 6);
    const showLabel = o.width >= 30 && o.height >= 18;
    if (!showLabel) return null;
    return (
      <text
        x={o.width / 2}
        y={o.height / 2 + baseSize * 0.35}
        textAnchor="middle"
        fontSize={baseSize}
        fontWeight={700}
        fill="#0F172A"
        style={{ pointerEvents: 'none' }}
      >
        {o.label}
      </text>
    );
  };

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200/70 bg-white px-6 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sơ đồ kho 2D</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {layout?.mapName ? `${layout.mapName} · ` : ''}
            {layout
              ? `${layout.occupiedBins}/${layout.totalBins} bin đang có hàng · ${occupancyPct}% occupancy`
              : 'Đang tải...'}
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
          2D View
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px]">
        <div className="relative bg-gradient-to-br from-slate-50 to-slate-100/70" style={{ minHeight: 520 }}>
          {loading && (
            <div className="absolute inset-0 grid place-items-center text-sm text-slate-500">
              Đang tải sơ đồ kho...
            </div>
          )}
          {!loading && objects.length === 0 && (
            <div className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-slate-500">
              <div>
                Kho chưa có sơ đồ 2D.
                <br />
                Vào <code className="rounded bg-slate-100 px-1.5">/admin/warehouses</code> → tab{' '}
                <b>2D Layout</b> để tạo.
              </div>
            </div>
          )}
          {objects.length > 0 && (
            <svg
              viewBox={`${-PAD} ${-PAD} ${viewW} ${viewH}`}
              preserveAspectRatio="xMidYMid meet"
              className="block h-full w-full"
              style={{ maxHeight: 560 }}
            >
              <defs>
                <pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
                </pattern>
                <pattern id="mapGridBold" width="200" height="200" patternUnits="userSpaceOnUse">
                  <path d="M 200 0 L 0 0 0 200" fill="none" stroke="#CBD5E1" strokeWidth="1" />
                </pattern>
              </defs>

              {/* Nền lưới */}
              <rect x={-PAD} y={-PAD} width={viewW} height={viewH} fill="url(#mapGrid)" />
              <rect x={-PAD} y={-PAD} width={viewW} height={viewH} fill="url(#mapGridBold)" />

              {/* Khung kho dashed */}
              <rect
                x={0}
                y={0}
                width={w}
                height={h}
                rx={16}
                fill="white"
                fillOpacity={0.6}
                stroke="#94A3B8"
                strokeWidth={1.5}
                strokeDasharray="10 8"
              />

              {/* Object layer */}
              {objects.map((o) => {
                const isHover = hover?.objectId === o.objectId;
                return (
                  <g
                    key={o.objectId}
                    transform={`translate(${o.x},${o.y}) rotate(${o.rotationDeg ?? 0})`}
                    onMouseEnter={() => setHover(o)}
                    onMouseLeave={() => setHover(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      width={o.width}
                      height={o.height}
                      rx={o.objectType === 'ZONE' ? 10 : 4}
                      fill={fillFor(o.objectType, o.fillColor)}
                      stroke={strokeFor(o.objectType, o.strokeColor)}
                      strokeWidth={isHover ? 3 : o.objectType === 'BIN' ? 1.2 : 1.8}
                    />
                    {renderLabel(o)}
                  </g>
                );
              })}
            </svg>
          )}

          {/* Tooltip */}
          {hover && (
            <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                {hover.objectType}
              </p>
              <p className="text-sm font-bold text-slate-900">{hover.label ?? `#${hover.objectId}`}</p>
              <p className="text-[10px] text-slate-500">
                {hover.width.toFixed(0)} × {hover.height.toFixed(0)} px
                {hover.refId ? ` · ref ${hover.refType ?? ''}#${hover.refId}` : ''}
              </p>
            </div>
          )}
        </div>

        {/* Side legend */}
        <div className="border-t border-slate-200/70 bg-white px-5 py-5 lg:border-l lg:border-t-0">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
            Chú thích
          </p>
          <ul className="mt-3 space-y-2">
            {LEGEND_ORDER.map((key) => (
              <li key={key} className="flex items-center gap-2 text-xs">
                <span
                  className="h-3.5 w-3.5 rounded-sm border"
                  style={{
                    background: PALETTE_BY_TYPE[key].fill,
                    borderColor: PALETTE_BY_TYPE[key].stroke,
                  }}
                />
                <span className="font-semibold text-slate-700">{key}</span>
              </li>
            ))}
          </ul>

          {layout && (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Tổng quan
              </p>
              <dl className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Canvas</dt>
                  <dd className="font-semibold text-slate-700">
                    {layout.canvasWidth} × {layout.canvasHeight}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Bin</dt>
                  <dd className="font-semibold text-slate-700">{layout.totalBins}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Đang có hàng</dt>
                  <dd className="font-semibold text-slate-700">{layout.occupiedBins}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Trống</dt>
                  <dd className="font-semibold text-slate-700">
                    {Math.max(layout.totalBins - layout.occupiedBins, 0)}
                  </dd>
                </div>
              </dl>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
              <p className="mt-1 text-right text-[10px] font-semibold text-slate-500">
                Occupancy {occupancyPct}%
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WarehouseMap;