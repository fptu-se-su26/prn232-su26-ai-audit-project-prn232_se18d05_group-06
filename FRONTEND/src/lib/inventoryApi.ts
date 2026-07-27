import api from './api';
import type {
  StockLedgerItem,
} from './stockLedgerApi';

// ---------- Types ----------

export type InventoryStatus =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
  | 'OVERSTOCK'
  | 'EXPIRING_SOON';

export const INVENTORY_STATUS_LABELS: Record<InventoryStatus, string> = {
  IN_STOCK: 'Còn hàng',
  LOW_STOCK: 'Sắp hết',
  OUT_OF_STOCK: 'Hết hàng',
  OVERSTOCK: 'Tồn đọng',
  EXPIRING_SOON: 'Sắp hết hạn',
};

export const INVENTORY_STATUS_VARIANTS: Record<InventoryStatus, string> = {
  IN_STOCK: 'bg-emerald-100 text-emerald-700',
  LOW_STOCK: 'bg-amber-100 text-amber-700',
  OUT_OF_STOCK: 'bg-rose-100 text-rose-700',
  OVERSTOCK: 'bg-sky-100 text-sky-700',
  EXPIRING_SOON: 'bg-fuchsia-100 text-fuchsia-700',
};

export type InventoryRow = {
  inventoryId: number;
  skuid: number;
  skucode: string;
  productName: string;
  categoryName: string | null;
  customerName: string | null;
  binId: number;
  binCode: string;
  shelfCode: string | null;
  zoneName: string | null;
  zoneId: number | null;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  batchNo: string | null;
  inboundDate: string | null;
  expiryDate: string | null;
  lastCountDate: string | null;
  safetyMinQty: number | null;
  status: InventoryStatus;
  daysInStock: number | null;
};

export type InventoryPagedResult = {
  items: InventoryRow[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type InventoryKpiSummary = {
  totalProducts: number;
  overstockItems: number;
  lowStockItems: number;
  outOfStockItems: number;
  expiringSoonItems: number;
};

export type SkuBinBreakdown = {
  binId: number;
  binCode: string;
  zoneName: string | null;
  warehouseName: string;
  quantity: number;
  batchNo: string | null;
  inboundDate: string | null;
  expiryDate: string | null;
};

export type SkuStockSummary = {
  skuid: number;
  skucode: string;
  productName: string;
  totalQuantity: number;
  binsOccupied: number;
  binBreakdown: SkuBinBreakdown[];
  expiringBatches: number;
};

export type InventoryFilter = {
  skucode?: string;
  productName?: string;
  categoryId?: number;
  customerId?: number;
  warehouseId?: number;
  zoneId?: number;
  binId?: number;
  statuses?: InventoryStatus[];
  pageNumber?: number;
  pageSize?: number;
};

// ---------- API ----------

const BASE = '/inventory';

const buildQuery = (filter?: Partial<InventoryFilter>): string => {
  const params = new URLSearchParams();
  if (!filter) return '';
  Object.entries(filter).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach((v) => params.append(key, String(v)));
    } else {
      params.append(key, String(value));
    }
  });
  return params.toString();
};

export const getInventory = async (
  filter?: Partial<InventoryFilter>,
): Promise<InventoryPagedResult> => {
  const qs = buildQuery(filter);
  const res = await api.get<InventoryPagedResult>(`${BASE}${qs ? `?${qs}` : ''}`);
  return res.data;
};

export const getInventoryKpiSummary = async (
  warehouseId?: number,
): Promise<InventoryKpiSummary> => {
  const qs = warehouseId ? `?warehouseId=${warehouseId}` : '';
  const res = await api.get<InventoryKpiSummary>(`${BASE}/kpi-summary${qs}`);
  return res.data;
};

export const getSkuStockSummary = async (skuid: number): Promise<SkuStockSummary> => {
  const res = await api.get<SkuStockSummary>(`${BASE}/by-sku/${skuid}/stock-summary`);
  return res.data;
};

// Re-export ledger type từ stockLedgerApi cho page Consumer, tiện cho tab "Inventory History" trong drawer.
export type { StockLedgerItem };
