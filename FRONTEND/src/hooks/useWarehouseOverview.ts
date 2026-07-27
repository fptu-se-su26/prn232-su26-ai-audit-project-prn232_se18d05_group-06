import { useCallback, useEffect, useState } from 'react';
import { getWarehouseOverview, type WarehouseOverview } from '../lib/dashboardApi';

export const useWarehouseOverview = (warehouseId?: number) => {
  const [data, setData] = useState<WarehouseOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getWarehouseOverview(warehouseId);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được dashboard.');
    } finally {
      setLoading(false);
    }
  }, [warehouseId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};