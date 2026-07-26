import api from './api';

/**
 * UC012 - Đăng ký & Đồng bộ Mã vạch SKU Mới.
 * SKU CRUD + summary + auto-generated QR/Barcode preview helpers.
 */

export interface SkuDto {
  skuid: number;
  skucode: string;
  barcode?: string | null;
  /** Base64 PNG of the QR image (for UI preview). */
  qrcode?: string | null;
  /** Text encoded in the QR (usually = SkuCode). */
  qrPayload?: string | null;
  productName: string;
  categoryId?: number | null;
  categoryName?: string | null;
  customerId?: number | null;
  customerName?: string | null;
  weightKg?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  volumeCbm?: number | null;
  storageTemp?: string | null;
  isFragile?: boolean | null;
  isHazmat?: boolean | null;
  isHeavy?: boolean | null;
  safetyMinQty?: number | null;
  safetyDebounceH?: number | null;
  expiryDays?: number | null;
  isActive?: boolean | null;
  createdAt?: string | null;
  createdBy?: number | null;
  createdByName?: string | null;
}

export interface CreateSkuRequest {
  skucode: string;
  productName: string;
  barcode?: string | null;
  categoryId?: number | null;
  customerId?: number | null;
  weightKg?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  volumeCbm?: number | null;
  storageTemp?: string | null;
  isFragile?: boolean | null;
  isHazmat?: boolean | null;
  isHeavy?: boolean | null;
  safetyMinQty?: number | null;
  safetyDebounceH?: number | null;
  expiryDays?: number | null;
  autoGenerateQrcode?: boolean;
  autoGenerateBarcode?: boolean;
}

export interface UpdateSkuRequest {
  productName: string;
  barcode?: string | null;
  categoryId?: number | null;
  customerId?: number | null;
  weightKg?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  volumeCbm?: number | null;
  storageTemp?: string | null;
  isFragile?: boolean | null;
  isHazmat?: boolean | null;
  isHeavy?: boolean | null;
  safetyMinQty?: number | null;
  safetyDebounceH?: number | null;
  expiryDays?: number | null;
  isActive?: boolean | null;
}

export interface SkuListFilter {
  skucode?: string;
  productName?: string;
  barcode?: string;
  categoryId?: number;
  customerId?: number;
  isActive?: boolean;
  createdFrom?: string;
  createdTo?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface SkuPagedResult {
  items: SkuDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface SkuSummary {
  totalSku: number;
  activeSku: number;
  inactiveSku: number;
  newThisWeek: number;
  byCategory?: number[];
}

export interface SkuRegistrationResult {
  sku: SkuDto;
  qrPngBase64?: string | null;
  barcodePngBase64?: string | null;
  message: string;
}

export interface CategoryOption {
  categoryId: number;
  categoryType?: string;
  code?: string;
  nameVn: string;
  nameEn?: string | null;
  isActive?: boolean | null;
}

export interface CustomerOption {
  customerId: number;
  customerCode?: string;
  customerName: string;
}

const BASE = '/skus';

const buildQuery = (params?: Record<string, string | number | boolean | undefined | null>): string => {
  const search = new URLSearchParams();
  if (!params) return '';
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  return search.toString();
};

export const listSkus = async (filter: SkuListFilter = {}): Promise<SkuPagedResult> => {
  const query = buildQuery({
    skucode: filter.skucode,
    productName: filter.productName,
    barcode: filter.barcode,
    categoryId: filter.categoryId,
    customerId: filter.customerId,
    isActive: filter.isActive === undefined ? undefined : filter.isActive,
    createdFrom: filter.createdFrom,
    createdTo: filter.createdTo,
    pageNumber: filter.pageNumber ?? 1,
    pageSize: filter.pageSize ?? 50,
  });
  const res = await api.get<SkuPagedResult>(`${BASE}${query ? `?${query}` : ''}`);
  return res.data;
};

export const getSkuSummary = async (): Promise<SkuSummary> => {
  const res = await api.get<SkuSummary>(`${BASE}/summary`);
  return res.data;
};

export const getSkuById = async (id: number): Promise<SkuDto> => {
  const res = await api.get<SkuDto>(`${BASE}/${id}`);
  return res.data;
};

export const getSkuByCode = async (skucode: string): Promise<SkuDto> => {
  const res = await api.get<SkuDto>(`${BASE}/by-code/${encodeURIComponent(skucode)}`);
  return res.data;
};

export const getSkuByBarcode = async (barcode: string): Promise<SkuDto> => {
  const res = await api.get<SkuDto>(`${BASE}/by-barcode/${encodeURIComponent(barcode)}`);
  return res.data;
};

export const createSku = async (req: CreateSkuRequest): Promise<SkuRegistrationResult> => {
  const res = await api.post<SkuRegistrationResult>(BASE, {
    autoGenerateQrcode: true,
    autoGenerateBarcode: true,
    ...req,
  });
  return res.data;
};

export const updateSku = async (id: number, req: UpdateSkuRequest): Promise<SkuDto> => {
  const res = await api.put<SkuDto>(`${BASE}/${id}`, req);
  return res.data;
};

export const softDeleteSku = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

/**
 * Helpers trả về URL object cho preview (dùng trong <img src>).
 * Backend expose endpoint anonymous trả PNG bytes, ta chuyển thành blob URL.
 */
export const previewSkuQrImage = async (id: number, size = 300): Promise<string> => {
  const res = await api.get<Blob>(`${BASE}/${id}/qr-image`, {
    params: { size },
    responseType: 'blob',
  });
  return URL.createObjectURL(res.data);
};

export const previewSkuBarcodeImage = async (
  id: number,
  width = 300,
  height = 80,
): Promise<string> => {
  const res = await api.get<Blob>(`${BASE}/${id}/barcode-image`, {
    params: { width, height },
    responseType: 'blob',
  });
  return URL.createObjectURL(res.data);
};

/**
 * Options cho form dropdowns - sử dụng các endpoint master-data / customers hiện có.
 * Lỗi trả về rỗng để form vẫn dùng được nếu backend chưa có endpoint.
 */
export const fetchSkuFormOptions = async (): Promise<{
  categories: CategoryOption[];
  customers: CustomerOption[];
}> => {
  const [categories, customers] = await Promise.all([
    api
      .get<CategoryOption[]>('/master-data', { params: { categoryType: 'CARGO_TYPE' } })
      .then((r) => r.data)
      .catch(() => [] as CategoryOption[]),
    api
      .get<CustomerOption[]>('/customer-tier/customers')
      .then((r) => r.data)
      .catch(() => [] as CustomerOption[]),
  ]);
  return { categories, customers };
};

export const STORAGE_TEMPS: Array<{ value: string; label: string }> = [
  { value: 'AMBIENT', label: 'Thường (AMBIENT)' },
  { value: 'CHILLED', label: 'Mát (CHILLED)' },
  { value: 'FROZEN', label: 'Đông lạnh (FROZEN)' },
];
