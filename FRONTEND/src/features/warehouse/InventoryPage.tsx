import { useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import WarehouseHeader from '../../components/WarehouseHeader';
import InventoryKpiCards from '../../components/warehouse/InventoryKpiCards';
import InventoryFilters, { type InventoryFilterValues } from '../../components/warehouse/InventoryFilters';
import InventoryStatusBadge from '../../components/warehouse/InventoryStatusBadge';
import InventoryDetailDrawer from '../../components/warehouse/InventoryDetailDrawer';
import { useInventoryKpis, useInventoryList } from '../../hooks/useInventory';
import type { InventoryStatus } from '../../lib/inventoryApi';

const PAGE_SIZE = 50;

const EMPTY_FILTER: InventoryFilterValues = {
  skucode: '',
  categoryId: undefined,
  warehouseId: undefined,
  zoneId: undefined,
  statuses: [],
};

const formatDate = (value: string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const InventoryPage = () => {
  const [applied, setApplied] = useState<InventoryFilterValues>(EMPTY_FILTER);
  const [draft, setDraft] = useState<InventoryFilterValues>(EMPTY_FILTER);
  const [page, setPage] = useState(1);
  const [activeSkuid, setActiveSkuid] = useState<number | null>(null);

  const apiFilter = useMemo(
    () => ({
      skucode: applied.skucode || undefined,
      categoryId: applied.categoryId,
      warehouseId: applied.warehouseId,
      zoneId: applied.zoneId,
      statuses: applied.statuses.length > 0 ? applied.statuses : undefined,
      pageNumber: page,
      pageSize: PAGE_SIZE,
    }),
    [applied, page],
  );

  const list = useInventoryList(apiFilter, [page]);
  const kpis = useInventoryKpis(applied.warehouseId);

  const total = list.data?.totalCount ?? 0;
  const totalPages = list.data?.totalPages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total);

  const handleApply = () => {
    setPage(1);
    setApplied(draft);
  };

  const handleReset = () => {
    setDraft(EMPTY_FILTER);
    setApplied(EMPTY_FILTER);
    setPage(1);
  };

  const handleStatusFilter = (status: InventoryStatus) => {
    setDraft((prev) => {
      const set = new Set(prev.statuses);
      if (set.has(status)) set.delete(status);
      else set.add(status);
      return { ...prev, statuses: Array.from(set) };
    });
  };

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased">
      <Sidebar />

      <WarehouseHeader
        title="Inventory Management"
        rightContent={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                kpis.refetch();
                list.refetch();
              }}
              className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-[#0f172a] transition hover:bg-slate-200 flex items-center gap-2"
            >
              <span className="material-symbols-outlined">refresh</span>
              Tải lại
            </button>
          </div>
        }
      />

      <main className="ml-[280px] pt-28 pb-10 px-8">
        <InventoryKpiCards data={kpis.data} loading={kpis.loading} />

        <div className="mt-6">
          <InventoryFilters
            value={draft}
            onChange={setDraft}
            onApply={handleApply}
            onReset={handleReset}
          />
        </div>

        <section className="glass-card mt-6 overflow-hidden rounded-[28px] border border-slate-200/70 shadow-xl shadow-slate-900/5">
          {list.error && (
            <div className="border-b border-rose-200 bg-rose-50 px-6 py-4 text-sm text-rose-700">
              {list.error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-slate-200/30">
                <tr>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">SKU</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Sản phẩm</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Category</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Số lượng</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Vị trí</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Nhập</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Hạn SD</th>
                  <th className="px-6 py-4 text-xs uppercase tracking-[0.2em] text-slate-500">Trạng thái</th>
                  <th className="px-6 py-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/20">
                {list.loading && (
                  <tr>
                    <td colSpan={9} className="px-6 py-10 text-center text-sm text-slate-500">
                      Đang tải dữ liệu tồn kho...
                    </td>
                  </tr>
                )}
                {!list.loading && (list.data?.items.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={9} className="px-6 py-10 text-center text-sm text-slate-500">
                      Không có lô tồn nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
                {!list.loading &&
                  list.data?.items.map((row) => (
                    <tr
                      key={row.inventoryId}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                      onClick={() => setActiveSkuid(row.skuid)}
                    >
                      <td className="px-6 py-4 font-semibold text-[#2563eb]">{row.skucode}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center border border-slate-200">
                            <span className="material-symbols-outlined text-slate-500">inventory_2</span>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{row.productName}</p>
                            {row.customerName && (
                              <p className="text-xs text-slate-500">{row.customerName}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{row.categoryName ?? '—'}</td>
                      <td className="px-6 py-4 text-slate-900">
                        <span className="font-semibold">{row.quantity.toLocaleString('en-US')}</span>
                        <span className="text-xs text-slate-500"> units</span>
                        {row.safetyMinQty != null && (
                          <div className="text-xs text-slate-500">Min: {row.safetyMinQty}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{row.zoneName ?? '—'}</p>
                        <p className="text-xs text-slate-500">
                          {row.warehouseName} · Bin {row.binCode}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{formatDate(row.inboundDate)}</td>
                      <td className="px-6 py-4 text-slate-700">{formatDate(row.expiryDate)}</td>
                      <td className="px-6 py-4">
                        <InventoryStatusBadge status={row.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveSkuid(row.skuid);
                          }}
                          className="rounded-full p-2 text-slate-400 hover:bg-slate-100 transition-all"
                          aria-label="Xem chi tiết"
                        >
                          <span className="material-symbols-outlined">more_vert</span>
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-200/30 bg-slate-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Hiển thị {from.toLocaleString('en-US')}–{to.toLocaleString('en-US')} của {total.toLocaleString('en-US')} lô tồn
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Trước
              </button>
              <span className="grid h-9 min-w-[36px] place-items-center rounded-full bg-[#2563eb] px-3 text-sm font-semibold text-white">
                {page}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Sau
              </button>
            </div>
          </div>
        </section>

        {applied.statuses.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Đang lọc trạng thái:</span>
            {applied.statuses.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleStatusFilter(s)}
                className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-200"
              >
                {s}
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            ))}
          </div>
        )}
      </main>

      <InventoryDetailDrawer skuid={activeSkuid} onClose={() => setActiveSkuid(null)} />
    </div>
  );
};

export default InventoryPage;
