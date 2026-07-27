import api from './api';

export interface CreateStockWriteOffRequest {
  skuid: number;
  binId: number;
  quantity: number;
  reason: string;
  photoUrls: string[];
}

export interface ApproveWriteOffRequest {
  note?: string;
}

export interface RejectWriteOffRequest {
  note: string;
}

export interface StockWriteOffResponse {
  writeOffId: number;
  writeOffCode: string;
  skuid: number;
  skucode: string;
  productName: string;
  binId: number;
  binCode: string;
  zoneName: string;
  quantity: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  reason: string;
  photoUrls: string[];
  approvedBy?: number | null;
  approvedByName?: string | null;
  approvedAt?: string | null;
  approvalNote?: string | null;
  createdBy?: number | null;
  createdByName?: string | null;
  createdAt?: string | null;
  availableInBin?: number;
}

export interface StockWriteOffPagedResult {
  totalCount: number;
  totalPending: number;
  totalApproved: number;
  totalRejected: number;
  items: StockWriteOffResponse[];
}

export interface WriteOffSkuOption {
  skuid: number;
  skucode: string;
  productName: string;
}

export interface WriteOffBinOption {
  binId: number;
  binCode: string;
  zoneName: string;
  skuid: number;
  quantity: number;
}

export interface StockWriteOffOptions {
  skus: WriteOffSkuOption[];
  bins: WriteOffBinOption[];
  /** Tất cả SKU đang active (kể cả chưa nhập kho) — dùng cho tra cứu. */
  availableSkus?: WriteOffSkuOption[];
  /** Số SKU active nhưng chưa có tồn kho. */
  availableSkusWithoutStock?: number;
}

const BASE = '/stockwriteoffs';

export const getWriteOffOptions = async (): Promise<StockWriteOffOptions> => {
  const res = await api.get<StockWriteOffOptions>(`${BASE}/options`);
  return res.data;
};

export const getWriteOffList = async (
  status: string = 'ALL',
  page: number = 1,
  pageSize: number = 10
): Promise<StockWriteOffPagedResult> => {
  const params = new URLSearchParams();
  if (status && status !== 'ALL') params.append('status', status);
  params.append('page', String(page));
  params.append('pageSize', String(pageSize));
  const res = await api.get<StockWriteOffPagedResult>(`${BASE}?${params.toString()}`);
  return res.data;
};

export const getWriteOffById = async (id: number): Promise<StockWriteOffResponse> => {
  const res = await api.get<StockWriteOffResponse>(`${BASE}/${id}`);
  return res.data;
};

export const createWriteOff = async (
  request: CreateStockWriteOffRequest
): Promise<StockWriteOffResponse> => {
  const res = await api.post<StockWriteOffResponse>(BASE, request);
  return res.data;
};

export const approveWriteOff = async (
  id: number,
  request: ApproveWriteOffRequest = {}
): Promise<StockWriteOffResponse> => {
  const res = await api.post<StockWriteOffResponse>(`${BASE}/${id}/approve`, request);
  return res.data;
};

export const rejectWriteOff = async (
  id: number,
  request: RejectWriteOffRequest
): Promise<StockWriteOffResponse> => {
  const res = await api.post<StockWriteOffResponse>(`${BASE}/${id}/reject`, request);
  return res.data;
};

/**
 * Upload 1 ảnh lên S3 (qua CargoPhoto endpoint hiện có).
 * Tái sử dụng endpoint inbound photos - phù hợp vì cùng pattern S3.
 * Trả về URL public để lưu vào StockWriteOff.Reason payload.
 */
export const uploadWriteOffPhoto = async (file: File): Promise<string> => {
  const form = new FormData();
  form.append('file', file);
  form.append('isDamaged', 'true');

  const res = await api.post<{ photoUrl: string }>(`${BASE}/photos/upload-public`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.photoUrl;
};
