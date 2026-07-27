import { useCallback, useEffect, useState } from 'react';
import {
  getInventory,
  getInventoryKpiSummary,
  getSkuStockSummary,
  type InventoryFilter,
  type InventoryKpiSummary,
  type InventoryPagedResult,
  type SkuStockSummary,
} from '../lib/inventoryApi';

type UseInventoryListState = {
  data: InventoryPagedResult | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
};

export const useInventoryList = (
  filter: InventoryFilter,
  deps: ReadonlyArray<unknown> = [],
): UseInventoryListState => {
  const [data, setData] = useState<InventoryPagedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getInventory(filter);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được danh sách tồn kho.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filter)]);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchData, ...deps]);

  return { data, loading, error, refetch: fetchData };
};

export const useInventoryKpis = (warehouseId?: number) => {
  const [data, setData] = useState<InventoryKpiSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getInventoryKpiSummary(warehouseId);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được KPI tồn kho.');
    } finally {
      setLoading(false);
    }
  }, [warehouseId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

export const useSkuStockSummary = (skuid: number | null) => {
  const [data, setData] = useState<SkuStockSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (skuid == null) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getSkuStockSummary(skuid)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Không tải được stock summary.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [skuid]);

  return { data, loading, error };
};
