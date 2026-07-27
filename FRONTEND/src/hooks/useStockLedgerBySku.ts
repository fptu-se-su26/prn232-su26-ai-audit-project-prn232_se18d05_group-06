import { useEffect, useState } from 'react';
import { getStockLedgerBySku, type StockLedgerItem } from '../lib/stockLedgerApi';

export const useStockLedgerBySku = (skuid: number | null, top = 50) => {
  const [items, setItems] = useState<StockLedgerItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (skuid == null) {
      setItems([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getStockLedgerBySku(skuid, top)
      .then((res) => {
        if (!cancelled) setItems(res);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Không tải được lịch sử tồn kho.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [skuid, top]);

  return { items, loading, error };
};
