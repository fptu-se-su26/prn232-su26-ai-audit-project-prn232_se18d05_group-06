import api from './api';

// Types for UC011 - Stock Ledger Tracking
export type TxnType = 'INBOUND' | 'OUTBOUND' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'WRITE_OFF' | 'STOCKTAKE' | 'ADJUSTMENT';

export const TXN_TYPE_LABELS: Record<string, string> = {
  INBOUND: 'Nhập kho',
  OUTBOUND: 'Xuất kho',
  TRANSFER_IN: 'Chuyển đến',
  TRANSFER_OUT: 'Chuyển đi',
  WRITE_OFF: 'Thanh lý',
  STOCKTAKE: 'Kiểm kê',
  ADJUSTMENT: 'Điều chỉnh',
};

export const TXN_TYPE_COLORS: Record<string, string> = {
  INBOUND: 'emerald',
  OUTBOUND: 'rose',
  TRANSFER_IN: 'blue',
  TRANSFER_OUT: 'amber',
  WRITE_OFF: 'slate',
  STOCKTAKE: 'violet',
  ADJUSTMENT: 'cyan',
};

export const REF_TYPE_LABELS: Record<string, string> = {
  INBOUND_ORDER: 'Phiếu nhập',
  OutboundOrder: 'Phiếu xuất',
  StockTransfer: 'Phiếu chuyển',
  StockWriteOff: 'Phiếu thanh lý',
  StocktakeOrder: 'Phiếu kiểm kê',
  AdjustmentNote: 'Phiếu điều chỉnh',
};

export type StockLedgerItem = {
  ledgerId: number;
  skuid: number;
  skucode: string | null;
  productName: string | null;
  customerName: string | null;
  binId: number | null;
  binCode: string | null;
  zoneName: string | null;
  warehouseName: string | null;
  txnType: string;
  qty: number;
  qtyBefore: number;
  qtyAfter: number;
  refType: string | null;
  refId: number | null;
  note: string | null;
  createdBy: number | null;
  createdByName: string | null;
  createdAt: string | null;
};

export type StockLedgerSummary = {
  totalIn: number;
  totalOut: number;
  netChange: number;
  transactionCount: number;
  byTxnType: Record<string, number>;
};

export type StockLedgerFilter = {
  skucode?: string;
  skuid?: number;
  binId?: number;
  warehouseId?: number;
  txnType?: string;
  refType?: string;
  dateFrom?: string;
  dateTo?: string;
  createdBy?: number;
  pageNumber?: number;
  pageSize?: number;
};

export type StockLedgerPagedResult = {
  items: StockLedgerItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type StockLedgerReference = {
  refType: string;
  refId: number;
  refCode: string | null;
  status: string | null;
  createdAt: string | null;
};

const BASE = '/stockledger';

const buildQuery = (filter?: Partial<StockLedgerFilter>): string => {
  const params = new URLSearchParams();
  if (filter) {
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });
  }
  return params.toString();
};

export const getStockLedger = async (
  filter?: Partial<StockLedgerFilter>
): Promise<StockLedgerPagedResult> => {
  const qs = buildQuery(filter);
  const res = await api.get<StockLedgerPagedResult>(`${BASE}${qs ? `?${qs}` : ''}`);
  return res.data;
};

export const getStockLedgerSummary = async (
  filter?: Partial<StockLedgerFilter>
): Promise<StockLedgerSummary> => {
  const qs = buildQuery(filter);
  const res = await api.get<StockLedgerSummary>(`${BASE}/summary${qs ? `?${qs}` : ''}`);
  return res.data;
};

export const getStockLedgerById = async (id: number): Promise<StockLedgerItem> => {
  const res = await api.get<StockLedgerItem>(`${BASE}/${id}`);
  return res.data;
};

export const getStockLedgerReference = async (
  refType: string,
  refId: number
): Promise<StockLedgerReference> => {
  const res = await api.get<StockLedgerReference>(`${BASE}/reference`, {
    params: { refType, refId },
  });
  return res.data;
};

export const getStockLedgerBySku = async (skuid: number, top = 100): Promise<StockLedgerItem[]> => {
  const res = await api.get<StockLedgerItem[]>(`${BASE}/by-sku/${skuid}`, {
    params: { top },
  });
  return res.data;
};

export const exportStockLedgerCsv = (
  items: StockLedgerItem[],
  filename = 'stock-ledger.csv'
) => {
  const headers = [
    'LedgerId',
    'CreatedAt',
    'TxnType',
    'SKU',
    'Product',
    'Customer',
    'Warehouse',
    'Zone',
    'Bin',
    'Qty',
    'QtyBefore',
    'QtyAfter',
    'RefType',
    'RefId',
    'CreatedBy',
    'Note',
  ];
  const escape = (v: unknown) => {
    if (v === null || v === undefined) return '';
    const s = String(v).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const rows = items.map((it) =>
    [
      it.ledgerId,
      it.createdAt,
      it.txnType,
      it.skucode,
      it.productName,
      it.customerName,
      it.warehouseName,
      it.zoneName,
      it.binCode,
      it.qty,
      it.qtyBefore,
      it.qtyAfter,
      it.refType,
      it.refId,
      it.createdByName,
      it.note,
    ]
      .map(escape)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
