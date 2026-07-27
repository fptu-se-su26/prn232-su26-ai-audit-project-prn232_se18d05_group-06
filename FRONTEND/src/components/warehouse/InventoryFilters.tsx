import { useEffect, useState } from 'react';
import api from '../../lib/api';
import type { InventoryStatus } from '../../lib/inventoryApi';
import { INVENTORY_STATUS_LABELS } from '../../lib/inventoryApi';
import WarehouseFilters from './WarehouseFilters';

type CategoryOption = {
  categoryId: number;
  categoryName: string;
};

export type InventoryFilterValues = {
  skucode: string;
  categoryId: number | undefined;
  warehouseId: number | undefined;
  zoneId: number | undefined;
  statuses: InventoryStatus[];
};

type Props = {
  value: InventoryFilterValues;
  onChange: (next: InventoryFilterValues) => void;
  onApply: () => void;
  onReset: () => void;
};

const ALL_STATUSES: InventoryStatus[] = ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'OVERSTOCK', 'EXPIRING_SOON'];

const InventoryFilters: React.FC<Props> = ({ value, onChange, onApply, onReset }) => {
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<CategoryOption[]>('/masterdata?categoryType=PRODUCT_CATEGORY&activeOnly=true')
      .then((res) => {
        if (!cancelled) setCategories(res.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleStatus = (s: InventoryStatus) => {
    const set = new Set(value.statuses);
    if (set.has(s)) set.delete(s);
    else set.add(s);
    onChange({ ...value, statuses: Array.from(set) });
  };

  const inputClass =
    'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

  return (
    <section className="glass-card rounded-[28px] border border-white/80 p-6 shadow-xl shadow-slate-900/5">
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <label className="block text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Tìm SKU / Tên sản phẩm</label>
          <input
            className={inputClass}
            placeholder="VD: SL-H882-W"
            value={value.skucode}
            onChange={(e) => onChange({ ...value, skucode: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Category</label>
          <select
            className={inputClass}
            value={value.categoryId ?? ''}
            onChange={(e) => onChange({ ...value, categoryId: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">Tất cả</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>
        </div>
        <WarehouseFilters
          warehouseId={value.warehouseId}
          zoneId={value.zoneId}
          onWarehouseChange={(id) => onChange({ ...value, warehouseId: id, zoneId: undefined })}
          onZoneChange={(id) => onChange({ ...value, zoneId: id })}
        />
        <div>
          <label className="block text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Trạng thái</label>
          <div className="flex flex-wrap gap-2 pt-1">
            {ALL_STATUSES.map((s) => {
              const active = value.statuses.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleStatus(s)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {INVENTORY_STATUS_LABELS[s]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-3">
        <button
          type="button"
          onClick={onReset}
          className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Đặt lại
        </button>
        <button
          type="button"
          onClick={onApply}
          className="rounded-2xl bg-[#2563eb] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#2563eb]/15 transition hover:bg-[#1d4ed8]"
        >
          Áp dụng
        </button>
      </div>
    </section>
  );
};

export default InventoryFilters;
