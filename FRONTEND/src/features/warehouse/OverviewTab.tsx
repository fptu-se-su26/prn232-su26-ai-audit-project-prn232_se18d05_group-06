import React from 'react';
import KpiCards from '../../components/KpiCards';
import WarehouseMap from '../../components/WarehouseMap';
import RecentOrders from '../../components/RecentOrders';
import RightPanel from '../../components/RightPanel';
import { useWarehouseOverview } from '../../hooks/useWarehouseOverview';

type Props = {
  warehouseId?: number;
};

const OverviewTab: React.FC<Props> = ({ warehouseId }) => {
  const { data, loading, error, refetch } = useWarehouseOverview(warehouseId);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tổng quan kho</h1>
          <p className="text-xs text-slate-500 mt-1">
            {data
              ? `Cập nhật lúc ${new Date(data.generatedAt).toLocaleString('vi-VN')}`
              : 'Đang tải dữ liệu...'}
          </p>
        </div>
        <button
          type="button"
          onClick={refetch}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-base">refresh</span>
          Tải lại
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <KpiCards data={data?.kpi ?? null} loading={loading} />

      <div className="grid grid-cols-12 items-start gap-6">
        <section className="col-span-12 space-y-6 xl:col-span-8">
          <WarehouseMap layout={data?.layout ?? null} loading={loading} />
          <RecentOrders
            inbound={data?.recentInbound ?? []}
            outbound={data?.recentOutbound ?? []}
            bookings={data?.recentBookings ?? []}
          />
        </section>

        <section className="col-span-12 space-y-6 xl:col-span-4">
          <RightPanel
            alerts={data?.expiringBatches ?? []}
            overstayAlerts={data?.overstayAlerts ?? []}
            docks={data?.docks ?? []}
          />
        </section>
      </div>
    </div>
  );
};

export default OverviewTab;