import { useEffect, useState } from 'react';
import api from '../../lib/api';

type WarehouseOption = {
  warehouseId: number;
  warehouseName: string;
};

type ZoneOption = {
  zoneId: number;
  zoneName: string;
};

type WarehouseFiltersProps = {
  warehouseId?: number;
  zoneId?: number;
  onWarehouseChange: (id: number | undefined) => void;
  onZoneChange: (id: number | undefined) => void;
  compact?: boolean;
};

type WarehouseTree = {
  warehouseId: number;
  warehouseName: string;
  zones: Array<{ zoneId: number; zoneName: string }>;
};

const WarehouseFilters: React.FC<WarehouseFiltersProps> = ({
  warehouseId,
  zoneId,
  onWarehouseChange,
  onZoneChange,
  compact = false,
}) => {
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [zones, setZones] = useState<ZoneOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<WarehouseOption[]>('/admin/warehouses')
      .then((res) => {
        if (!cancelled) setWarehouses(res.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (warehouseId == null) {
      setZones([]);
      onZoneChange(undefined);
      return;
    }
    let cancelled = false;
    api
      .get<WarehouseTree[]>(`/admin/warehouse-layout/tree?warehouseId=${warehouseId}`)
      .then((res) => {
        if (cancelled) return;
        const tree = res.data[0];
        setZones(tree ? tree.zones.map((z) => ({ zoneId: z.zoneId, zoneName: z.zoneName })) : []);
      })
      .catch(() => {
        if (!cancelled) setZones([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warehouseId]);

  const inputClass = compact
    ? 'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
    : 'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

  return (
    <>
      <div>
        <label className="block text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Warehouse</label>
        <select
          className={inputClass}
          value={warehouseId ?? ''}
          onChange={(e) => onWarehouseChange(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">Tất cả kho</option>
          {warehouses.map((w) => (
            <option key={w.warehouseId} value={w.warehouseId}>
              {w.warehouseName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs uppercase tracking-[0.24em] text-slate-500 mb-2">Zone</label>
        <select
          className={inputClass}
          value={zoneId ?? ''}
          disabled={warehouseId == null}
          onChange={(e) => onZoneChange(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">{warehouseId == null ? 'Chọn kho trước' : 'Tất cả zone'}</option>
          {zones.map((z) => (
            <option key={z.zoneId} value={z.zoneId}>
              {z.zoneName}
            </option>
          ))}
        </select>
      </div>
    </>
  );
};

export default WarehouseFilters;
