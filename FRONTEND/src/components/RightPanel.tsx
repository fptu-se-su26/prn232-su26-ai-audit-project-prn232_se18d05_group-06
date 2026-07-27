import type {
  WarehouseOverviewAlert,
  WarehouseOverviewDock,
} from '../lib/dashboardApi';

type Props = {
  alerts: WarehouseOverviewAlert[];
  overstayAlerts: WarehouseOverviewAlert[];
  docks: WarehouseOverviewDock[];
};

const SEVERITY_BG: Record<string, string> = {
  CRITICAL: 'bg-rose-100 text-rose-700',
  WARNING: 'bg-amber-100 text-amber-700',
  INFO: 'bg-sky-100 text-sky-700',
};

const DOCK_STATUS_BG: Record<string, string> = {
  AVAILABLE: 'bg-emerald-100 text-emerald-700',
  OCCUPIED: 'bg-rose-100 text-rose-700',
  FULL: 'bg-rose-100 text-rose-700',
  IN_USE: 'bg-rose-100 text-rose-700',
  MAINTENANCE: 'bg-amber-100 text-amber-700',
};

const formatTime = (value: string | null) => {
  if (!value) return '';
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const RightPanel: React.FC<Props> = ({ alerts, overstayAlerts, docks }) => {
  const combinedAlerts = [...overstayAlerts, ...alerts];

  return (
    <>
      <div className="glass rounded-3xl shadow-sm p-6 relative overflow-hidden border border-blue-100">
        <div className="absolute -right-4 -top-4 w-32 h-32 bg-blue-100 rounded-full blur-3xl"></div>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg">
            <span className="material-symbols-outlined">priority_high</span>
          </div>
          <div>
            <h3 className="text-xl font-semibold leading-tight">Cảnh báo đang hoạt động</h3>
            <p className="text-[10px] uppercase tracking-widest text-blue-600 font-bold">
              Real-time alerts
            </p>
          </div>
        </div>
        <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
          {combinedAlerts.length === 0 && (
            <p className="text-xs text-slate-500">Không có cảnh báo nào.</p>
          )}
          {combinedAlerts.map((a) => (
            <div
              key={`${a.type}-${a.id}`}
              className="rounded-2xl border border-slate-200/60 bg-white p-3"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    SEVERITY_BG[a.severity] ?? 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {a.severity}
                </span>
                <span className="text-[10px] text-slate-400">{formatTime(a.timestamp)}</span>
              </div>
              <p className="text-sm font-bold text-slate-900">{a.title}</p>
              {a.detail && <p className="text-xs text-slate-500 mt-1">{a.detail}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="glass rounded-3xl shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-white shadow-lg">
            <span className="material-symbols-outlined">dock</span>
          </div>
          <div>
            <h3 className="text-xl font-semibold leading-tight">Trạng thái dock</h3>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
              {docks.length} dock đang hoạt động
            </p>
          </div>
        </div>
        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
          {docks.length === 0 && (
            <p className="text-xs text-slate-500">Kho này chưa có dock nào.</p>
          )}
          {docks.map((d) => (
            <div
              key={d.dockId}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/60 bg-white px-3 py-2"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{d.dockCode}</p>
                <p className="text-[11px] text-slate-500">
                  {d.currentBookingCode
                    ? `${d.currentBookingCode} · ${d.currentTruckPlate ?? '-'}`
                    : 'Đang rảnh'}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  DOCK_STATUS_BG[(d.status ?? '').toUpperCase()] ?? 'bg-slate-100 text-slate-700'
                }`}
              >
                {d.status ?? '-'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default RightPanel;