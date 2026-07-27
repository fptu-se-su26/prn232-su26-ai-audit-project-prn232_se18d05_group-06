import type {
  WarehouseOverviewRecentItem,
  WarehouseOverviewBookingItem,
} from '../lib/dashboardApi';

type Props = {
  inbound: WarehouseOverviewRecentItem[];
  outbound: WarehouseOverviewRecentItem[];
  bookings: WarehouseOverviewBookingItem[];
};

const formatTime = (value: string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const STATUS_BADGE: Record<string, string> = {
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  CANCELLED: 'bg-rose-100 text-rose-700',
  SCHEDULED: 'bg-slate-100 text-slate-700',
  CHECKED_IN: 'bg-cyan-100 text-cyan-700',
  DEPARTED: 'bg-violet-100 text-violet-700',
};

const RecentOrders: React.FC<Props> = ({ inbound, outbound, bookings }) => {
  return (
    <div className="glass rounded-3xl shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-300/30">
        <h2 className="text-2xl font-semibold">Recent Warehouse Activity</h2>
        <p className="text-xs text-slate-500 mt-1">Đơn inbound, outbound và booking gần đây</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200/40">
          <div className="bg-sky-50 px-4 py-2 border-b border-sky-100">
            <p className="text-xs font-black uppercase tracking-wider text-sky-700">Inbound gần đây</p>
          </div>
          <div className="divide-y divide-slate-100">
            {inbound.length === 0 && (
              <p className="px-4 py-4 text-xs text-slate-500">Chưa có đơn nhập gần đây.</p>
            )}
            {inbound.map((o) => (
              <div key={o.id} className="px-4 py-3">
                <p className="font-mono text-sm font-bold text-slate-900">{o.code}</p>
                <p className="text-xs text-slate-500">
                  {o.customerName ?? '—'} · {o.lineCount} line
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[o.status ?? ''] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {o.status ?? '-'}
                  </span>
                  <span className="text-[10px] text-slate-400">{formatTime(o.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/40">
          <div className="bg-violet-50 px-4 py-2 border-b border-violet-100">
            <p className="text-xs font-black uppercase tracking-wider text-violet-700">Outbound gần đây</p>
          </div>
          <div className="divide-y divide-slate-100">
            {outbound.length === 0 && (
              <p className="px-4 py-4 text-xs text-slate-500">Chưa có đơn xuất gần đây.</p>
            )}
            {outbound.map((o) => (
              <div key={o.id} className="px-4 py-3">
                <p className="font-mono text-sm font-bold text-slate-900">{o.code}</p>
                <p className="text-xs text-slate-500">
                  {o.customerName ?? '—'} · {o.lineCount} line
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[o.status ?? ''] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {o.status ?? '-'}
                  </span>
                  <span className="text-[10px] text-slate-400">{formatTime(o.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/40">
          <div className="bg-emerald-50 px-4 py-2 border-b border-emerald-100">
            <p className="text-xs font-black uppercase tracking-wider text-emerald-700">Booking gần đây</p>
          </div>
          <div className="divide-y divide-slate-100">
            {bookings.length === 0 && (
              <p className="px-4 py-4 text-xs text-slate-500">Chưa có booking gần đây.</p>
            )}
            {bookings.map((b) => (
              <div key={b.bookingId} className="px-4 py-3">
                <p className="font-mono text-sm font-bold text-slate-900">{b.bookingCode}</p>
                <p className="text-xs text-slate-500">
                  {b.truckPlate ?? '—'} · {b.driverName ?? '—'}
                </p>
                <p className="text-[10px] text-slate-400">
                  {b.scheduledDate ?? '—'} · {b.scheduledStart ?? '?'}–{b.scheduledEnd ?? '?'}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[b.status ?? ''] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {b.status ?? '-'}
                  </span>
                  {b.dockCode && (
                    <span className="text-[10px] text-slate-500">Dock {b.dockCode}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentOrders;