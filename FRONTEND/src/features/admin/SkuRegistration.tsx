import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useReactToPrint } from 'react-to-print';
import AdminSidebar from '@components/AdminSidebar';
import Sidebar from '@components/Sidebar';
import AdminHeader from '@components/AdminHeader';
import WarehouseHeader from '@components/WarehouseHeader';
import {
  CategoryOption,
  CustomerOption,
  SkuDto,
  SkuRegistrationResult,
  STORAGE_TEMPS,
  createSku,
  fetchSkuFormOptions,
  getSkuByCode,
  getSkuById,
  listSkus,
  previewSkuBarcodeImage,
  previewSkuQrImage,
  updateSku,
} from '../../lib/skuApi';
import { getStoredUser } from '@components/RoleGuard';

type Audience = 'admin' | 'warehouse';

interface SkuRegistrationProps {
  audience?: Audience;
}

interface FormState {
  skucode: string;
  productName: string;
  barcode: string;
  categoryId: string;
  customerId: string;
  weightKg: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  storageTemp: string;
  isFragile: boolean;
  isHazmat: boolean;
  isHeavy: boolean;
  safetyMinQty: string;
  safetyDebounceH: string;
  expiryDays: string;
  autoGenerateBarcode: boolean;
}

const EMPTY_FORM: FormState = {
  skucode: '',
  productName: '',
  barcode: '',
  categoryId: '',
  customerId: '',
  weightKg: '',
  lengthCm: '',
  widthCm: '',
  heightCm: '',
  storageTemp: 'AMBIENT',
  isFragile: false,
  isHazmat: false,
  isHeavy: false,
  safetyMinQty: '',
  safetyDebounceH: '',
  expiryDays: '',
  autoGenerateBarcode: true,
};

const formatDateTime = (value?: string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const toNumberOrNull = (value: string): number | null => {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const SkuRegistration: React.FC<SkuRegistrationProps> = ({ audience = 'admin' }) => {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [recent, setRecent] = useState<SkuDto[]>([]);
  const [recentPage, setRecentPage] = useState(1);
  const [recentTotalPages, setRecentTotalPages] = useState(1);
  const [recentTotalCount, setRecentTotalCount] = useState(0);
  const RECENT_PAGE_SIZE = 8;
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [result, setResult] = useState<SkuRegistrationResult | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [barcodePreviewUrl, setBarcodePreviewUrl] = useState<string | null>(null);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SkuDto | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY_FORM);
  const [editSaving, setEditSaving] = useState(false);

  // Lookup
  const [lookupValue, setLookupValue] = useState('');
  const [lookupResult, setLookupResult] = useState<SkuDto | null>(null);
  const [lookupError, setLookupError] = useState('');

  // Label preview for recent table
  const [previewTarget, setPreviewTarget] = useState<SkuDto | null>(null);
  const [previewQrUrlRecent, setPreviewQrUrlRecent] = useState<string | null>(null);
  const [previewBarcodeUrlRecent, setPreviewBarcodeUrlRecent] = useState<string | null>(null);
  const printPreviewRef = useRef<HTMLDivElement>(null);
  const handlePrintPreview = useReactToPrint({
    contentRef: printPreviewRef,
    documentTitle: previewTarget ? `SKU-${previewTarget.skucode}` : 'SKU-Label',
  });

  const printRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: result?.sku ? `SKU-${result!.sku.skucode}` : 'SKU-Label',
  });

  const user = getStoredUser();
  const audienceLabel = audience === 'admin' ? 'Admin · Đăng ký SKU' : 'Kho · Đăng ký SKU';
  const sidebarEl = audience === 'admin' ? <AdminSidebar /> : <Sidebar />;
  const headerEl =
    audience === 'admin' ? (
      <AdminHeader title="Đăng ký & Đồng bộ Mã vạch SKU" subtitle="UC012 · SKU Registration & Barcode Sync" />
    ) : (
      <WarehouseHeader title="Đăng ký & Đồng bộ Mã vạch SKU" subtitle="UC012 · SKU Registration & Barcode Sync" />
    );

  const refreshRecent = async (pageToLoad: number = recentPage) => {
    setLoading(true);
    try {
      const data = await listSkus({ pageNumber: pageToLoad, pageSize: RECENT_PAGE_SIZE });
      setRecent(data.items);
      setRecentTotalCount(data.totalCount);
      setRecentTotalPages(Math.max(1, Math.ceil(data.totalCount / RECENT_PAGE_SIZE)));
    } catch {
      setRecent([]);
      setRecentTotalCount(0);
      setRecentTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshRecent(recentPage);
  }, [recentPage]);

  useEffect(() => {
    fetchSkuFormOptions()
      .then(({ categories: c, customers: cu }) => {
        setCategories(c);
        setCustomers(cu);
      })
      .catch(() => {
        setCategories([]);
        setCustomers([]);
      });
  }, []);

  useEffect(() => {
    return () => {
      if (qrPreviewUrl) URL.revokeObjectURL(qrPreviewUrl);
      if (barcodePreviewUrl) URL.revokeObjectURL(barcodePreviewUrl);
      if (previewQrUrlRecent) URL.revokeObjectURL(previewQrUrlRecent);
      if (previewBarcodeUrlRecent) URL.revokeObjectURL(previewBarcodeUrlRecent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!form.skucode.trim() || !form.productName.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng nhập Mã SKU và Tên sản phẩm.' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        skucode: form.skucode.trim(),
        productName: form.productName.trim(),
        barcode: form.barcode.trim() ? form.barcode.trim() : null,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        customerId: form.customerId ? Number(form.customerId) : null,
        weightKg: toNumberOrNull(form.weightKg),
        lengthCm: toNumberOrNull(form.lengthCm),
        widthCm: toNumberOrNull(form.widthCm),
        heightCm: toNumberOrNull(form.heightCm),
        storageTemp: form.storageTemp || null,
        isFragile: form.isFragile,
        isHazmat: form.isHazmat,
        isHeavy: form.isHeavy,
        safetyMinQty: toNumberOrNull(form.safetyMinQty),
        safetyDebounceH: toNumberOrNull(form.safetyDebounceH),
        expiryDays: toNumberOrNull(form.expiryDays),
        autoGenerateQrcode: true,
        autoGenerateBarcode: form.autoGenerateBarcode,
      };

      const res = await createSku(payload);
      setResult(res);

      if (qrPreviewUrl) URL.revokeObjectURL(qrPreviewUrl);
      if (barcodePreviewUrl) URL.revokeObjectURL(barcodePreviewUrl);

      try {
        const url = await previewSkuQrImage(res.sku.skuid, 300);
        setQrPreviewUrl(url);
      } catch {
        setQrPreviewUrl(res.qrPngBase64 ? `data:image/png;base64,${res.qrPngBase64}` : null);
      }

      try {
        const bcUrl = await previewSkuBarcodeImage(res.sku.skuid, 300, 80);
        setBarcodePreviewUrl(bcUrl);
      } catch {
        setBarcodePreviewUrl(res.barcodePngBase64 ? `data:image/png;base64,${res.barcodePngBase64}` : null);
      }

      setFeedback({ type: 'success', message: res.message || `Đã đăng ký SKU ${res.sku.skucode}.` });
      setForm({ ...EMPTY_FORM, storageTemp: form.storageTemp });
      if (recentPage === 1) {
        refreshRecent(1);
      } else {
        setRecentPage(1); // will trigger refresh via useEffect
      }
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      const message =
        typeof detail === 'string'
          ? detail
          : detail?.message || (err as Error).message || 'Lỗi khi đăng ký SKU.';
      setFeedback({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async () => {
    setLookupError('');
    setLookupResult(null);
    if (!lookupValue.trim()) return;
    try {
      let data: SkuDto;
      try {
        data = await getSkuByCode(lookupValue.trim());
      } catch {
        data = await getSkuByCode(lookupValue.trim()).catch(async () => {
          return await getSkuByCode(lookupValue.trim());
        });
      }
      setLookupResult(data);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setLookupError(
        typeof detail === 'string' ? detail : detail?.message || 'Không tìm thấy SKU phù hợp.',
      );
    }
  };

  const openEdit = async (sku: SkuDto) => {
    try {
      const detail = await getSkuById(sku.skuid);
      setEditTarget(detail);
      setEditForm({
        ...EMPTY_FORM,
        productName: detail.productName ?? '',
        barcode: detail.barcode ?? '',
        categoryId: detail.categoryId ? String(detail.categoryId) : '',
        customerId: detail.customerId ? String(detail.customerId) : '',
        weightKg: detail.weightKg != null ? String(detail.weightKg) : '',
        lengthCm: detail.lengthCm != null ? String(detail.lengthCm) : '',
        widthCm: detail.widthCm != null ? String(detail.widthCm) : '',
        heightCm: detail.heightCm != null ? String(detail.heightCm) : '',
        storageTemp: detail.storageTemp ?? 'AMBIENT',
        isFragile: !!detail.isFragile,
        isHazmat: !!detail.isHazmat,
        isHeavy: !!detail.isHeavy,
        safetyMinQty: detail.safetyMinQty != null ? String(detail.safetyMinQty) : '',
        safetyDebounceH: detail.safetyDebounceH != null ? String(detail.safetyDebounceH) : '',
        expiryDays: detail.expiryDays != null ? String(detail.expiryDays) : '',
      });
      setEditOpen(true);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setFeedback({
        type: 'error',
        message: typeof detail === 'string' ? detail : detail?.message || 'Không tải được chi tiết SKU.',
      });
    }
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    if (!editForm.productName.trim()) {
      setFeedback({ type: 'error', message: 'Tên sản phẩm là bắt buộc.' });
      return;
    }
    setEditSaving(true);
    try {
      await updateSku(editTarget.skuid, {
        productName: editForm.productName.trim(),
        barcode: editForm.barcode.trim() ? editForm.barcode.trim() : null,
        categoryId: editForm.categoryId ? Number(editForm.categoryId) : null,
        customerId: editForm.customerId ? Number(editForm.customerId) : null,
        weightKg: toNumberOrNull(editForm.weightKg),
        lengthCm: toNumberOrNull(editForm.lengthCm),
        widthCm: toNumberOrNull(editForm.widthCm),
        heightCm: toNumberOrNull(editForm.heightCm),
        storageTemp: editForm.storageTemp || null,
        isFragile: editForm.isFragile,
        isHazmat: editForm.isHazmat,
        isHeavy: editForm.isHeavy,
        safetyMinQty: toNumberOrNull(editForm.safetyMinQty),
        safetyDebounceH: toNumberOrNull(editForm.safetyDebounceH),
        expiryDays: toNumberOrNull(editForm.expiryDays),
        isActive: editTarget.isActive ?? true,
      });
      setFeedback({ type: 'success', message: `Đã cập nhật SKU ${editTarget.skucode}.` });
      setEditOpen(false);
      setEditTarget(null);
      refreshRecent(recentPage);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setFeedback({
        type: 'error',
        message: typeof detail === 'string' ? detail : detail?.message || 'Lỗi khi cập nhật SKU.',
      });
    } finally {
      setEditSaving(false);
    }
  };

  const openPreview = async (sku: SkuDto) => {
    setPreviewTarget(sku);
    setPreviewQrUrlRecent(null);
    setPreviewBarcodeUrlRecent(null);
    try {
      const url = await previewSkuQrImage(sku.skuid, 300);
      setPreviewQrUrlRecent(url);
    } catch {
      setPreviewQrUrlRecent(sku.qrcode ? `data:image/png;base64,${sku.qrcode}` : null);
    }
    if (sku.barcode) {
      try {
        const bcUrl = await previewSkuBarcodeImage(sku.skuid, 320, 80);
        setPreviewBarcodeUrlRecent(bcUrl);
      } catch {
        setPreviewBarcodeUrlRecent(null);
      }
    }
  };

  const closePreview = () => {
    setPreviewTarget(null);
    setPreviewQrUrlRecent(null);
    setPreviewBarcodeUrlRecent(null);
  };

  const previewSrc = useMemo(() => {
    if (!result?.sku) return null;
    if (qrPreviewUrl) return qrPreviewUrl;
    if (result.qrPngBase64) return `data:image/png;base64,${result.qrPngBase64}`;
    return null;
  }, [result, qrPreviewUrl]);

  const barcodeSrc = useMemo(() => {
    if (!result?.sku) return null;
    if (barcodePreviewUrl) return barcodePreviewUrl;
    if (result.barcodePngBase64) return `data:image/png;base64,${result.barcodePngBase64}`;
    return null;
  }, [result, barcodePreviewUrl]);

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased">
      {sidebarEl}

      <main className="ml-[280px] min-h-screen flex flex-col">
        {headerEl}

        <div className="pt-24 p-8 space-y-6 max-w-[1600px] mx-auto w-full">
          {/* Header strip */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-700">{audienceLabel}</p>
              <h2 className="text-2xl font-black text-slate-800 mt-1">Tạo SKU mới & đồng bộ mã vạch</h2>
              <p className="text-sm text-slate-500 mt-1">
                Đăng ký mã SKU, tự sinh QR/Barcode dùng cho scan-IN/OUT.
                {user?.name ? ` Xin chào, ${user.name}.` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => refreshRecent()}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
            >
              <span className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
              Làm mới
            </button>
          </div>

          {feedback && (
            <div
              className={`p-4 rounded-xl text-sm border font-medium flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <span className="material-symbols-outlined">
                {feedback.type === 'success' ? 'check_circle' : 'error'}
              </span>
              {feedback.message}
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Form */}
            <div className="xl:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100">
              <div className="p-6 border-b border-slate-100 flex items-center gap-2">
                <span className="material-symbols-outlined text-cyan-700">qr_code_2</span>
                <h3 className="text-lg font-bold text-slate-800">Thông tin SKU mới</h3>
              </div>

              <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Mã SKU <span className="text-rose-600">*</span>
                  </label>
                  <input
                    value={form.skucode}
                    onChange={(e) => update('skucode', e.target.value)}
                    placeholder="VD: SKU-IP15-256-BLK"
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Tên sản phẩm <span className="text-rose-600">*</span>
                  </label>
                  <input
                    value={form.productName}
                    onChange={(e) => update('productName', e.target.value)}
                    placeholder="VD: iPhone 15 256GB Đen"
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Barcode</label>
                  <div className="mt-2 flex gap-2 items-center">
                    <input
                      value={form.barcode}
                      onChange={(e) => update('barcode', e.target.value)}
                      disabled={form.autoGenerateBarcode}
                      placeholder="Để trống để tự sinh = SKU Code"
                      className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700 disabled:opacity-60"
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={form.autoGenerateBarcode}
                        onChange={(e) => update('autoGenerateBarcode', e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      Auto
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Loại hàng (Category)</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => update('categoryId', e.target.value)}
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  >
                    <option value="">-- Không chọn --</option>
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {c.nameVn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Khách hàng sở hữu</label>
                  <select
                    value={form.customerId}
                    onChange={(e) => update('customerId', e.target.value)}
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  >
                    <option value="">-- Không chọn --</option>
                    {customers.map((c) => (
                      <option key={c.customerId} value={c.customerId}>
                        {c.customerName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Điều kiện bảo quản</label>
                  <select
                    value={form.storageTemp}
                    onChange={(e) => update('storageTemp', e.target.value)}
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  >
                    {STORAGE_TEMPS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Trọng lượng (kg)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.weightKg}
                    onChange={(e) => update('weightKg', e.target.value)}
                    placeholder="VD: 0.6"
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Dài (cm)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.lengthCm}
                      onChange={(e) => update('lengthCm', e.target.value)}
                      className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Rộng (cm)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.widthCm}
                      onChange={(e) => update('widthCm', e.target.value)}
                      className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Cao (cm)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.heightCm}
                      onChange={(e) => update('heightCm', e.target.value)}
                      className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Tồn tối thiểu</label>
                  <input
                    type="number"
                    min="0"
                    value={form.safetyMinQty}
                    onChange={(e) => update('safetyMinQty', e.target.value)}
                    placeholder="VD: 10"
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Debounce cảnh báo (giờ)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.safetyDebounceH}
                    onChange={(e) => update('safetyDebounceH', e.target.value)}
                    placeholder="VD: 24"
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Hạn sử dụng (ngày)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.expiryDays}
                    onChange={(e) => update('expiryDays', e.target.value)}
                    placeholder="VD: 365"
                    className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  />
                </div>

                <div className="md:col-span-2 grid grid-cols-3 gap-3">
                  {(['isFragile', 'isHazmat', 'isHeavy'] as const).map((key) => (
                    <label
                      key={key}
                      className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition ${
                        form[key] ? 'border-cyan-400 bg-cyan-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form[key]}
                        onChange={(e) => update(key, e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      <span className="text-sm font-semibold text-slate-700">
                        {key === 'isFragile' ? 'Dễ vỡ' : key === 'isHazmat' ? 'Hàng nguy hiểm' : 'Hàng nặng'}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-cyan-700 hover:bg-cyan-800 disabled:opacity-60 transition text-white font-bold h-[52px] rounded-xl shadow-md shadow-cyan-700/20 flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <span className="material-symbols-outlined animate-spin">refresh</span>
                        Đang đăng ký...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined">qr_code_2</span>
                        ĐĂNG KÝ SKU & SINH MÃ
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Right column: preview + lookup + recent */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-cyan-700">preview</span>
                    <h3 className="text-lg font-bold text-slate-800">Preview nhãn</h3>
                  </div>
                  {result?.sku && (
                    <button
                      type="button"
                      onClick={() => handlePrint()}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-700 text-white text-xs font-bold hover:bg-cyan-800 transition"
                    >
                      <span className="material-symbols-outlined text-[16px]">print</span>
                      In nhãn
                    </button>
                  )}
                </div>

                {result?.sku ? (
                  <div ref={printRef} className="rounded-xl border-2 border-dashed border-slate-200 p-5 bg-slate-50">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 text-center">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">SmartLog AI</p>
                      <p className="mt-1 text-base font-black text-slate-800">{result.sku.productName}</p>
                      <div className="mt-4 flex justify-center">
                        {previewSrc ? (
                          <img src={previewSrc} alt="QR" className="w-[180px] h-[180px]" />
                        ) : (
                          <div className="w-[180px] h-[180px] grid place-items-center bg-slate-100 text-slate-400 text-xs">
                            Đang tải QR...
                          </div>
                        )}
                      </div>
                      <p className="mt-2 font-mono text-sm font-bold text-cyan-700">{result.sku.skucode}</p>
                      <p className="text-[11px] text-slate-500">QR Payload: {result.sku.qrPayload ?? result.sku.skucode}</p>
                      <div className="mt-4 flex justify-center">
                        {barcodeSrc ? (
                          <img src={barcodeSrc} alt="Barcode" className="max-w-full h-12" />
                        ) : result.sku.barcode ? (
                          <p className="text-xs text-slate-400">Đang tải Barcode...</p>
                        ) : (
                          <p className="text-xs text-slate-400">SKU chưa có Barcode.</p>
                        )}
                      </div>
                      {result.sku.barcode && <p className="font-mono text-xs text-slate-700 mt-1">{result.sku.barcode}</p>}
                      <p className="mt-3 text-[10px] text-slate-400">
                        Tạo lúc {formatDateTime(result.sku.createdAt)} · Người tạo: {result.sku.createdByName ?? '-'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 bg-slate-50 text-center">
                    <span className="material-symbols-outlined text-4xl text-slate-300">qr_code_2</span>
                    <p className="mt-3 text-sm text-slate-500 font-medium">Đăng ký SKU để xem trước QR & Barcode.</p>
                    <div className="mt-5 flex justify-center">
                      <QRCodeSVG value="SKU-PREVIEW" size={120} level="H" />
                    </div>
                    <p className="mt-3 text-[10px] uppercase tracking-[0.2em] text-slate-400">Preview placeholder</p>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-cyan-700">search</span>
                  <h3 className="text-lg font-bold text-slate-800">Tra cứu nhanh</h3>
                </div>
                <div className="flex gap-2">
                  <input
                    value={lookupValue}
                    onChange={(e) => setLookupValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                    placeholder="Nhập SKU Code hoặc Barcode"
                    className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={handleLookup}
                    className="px-4 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-sm transition"
                  >
                    Tìm
                  </button>
                </div>
                {lookupError && (
                  <p className="mt-3 text-sm text-rose-600 font-medium">{lookupError}</p>
                )}
                {lookupResult && (
                  <div className="mt-4 p-4 rounded-xl border border-cyan-200 bg-cyan-50">
                    <p className="text-sm font-bold text-cyan-900">{lookupResult.productName}</p>
                    <p className="text-xs font-mono text-cyan-700 mt-0.5">{lookupResult.skucode}</p>
                    {lookupResult.barcode && (
                      <p className="text-xs text-cyan-700 mt-0.5">Barcode: {lookupResult.barcode}</p>
                    )}
                    {lookupResult.categoryName && (
                      <p className="text-xs text-cyan-700 mt-0.5">Danh mục: {lookupResult.categoryName}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent SKU table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-cyan-700">inventory_2</span>
                <h3 className="text-lg font-bold text-slate-800">SKU mới tạo gần đây</h3>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã SKU</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Sản phẩm</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Barcode</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Danh mục</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                        <span className="material-symbols-outlined text-4xl mb-2 block opacity-50">inbox</span>
                        Chưa có SKU nào.
                      </td>
                    </tr>
                  ) : (
                    recent.map((sku) => (
                      <tr key={sku.skuid} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono text-sm font-bold text-cyan-700">{sku.skucode}</td>
                        <td className="px-5 py-4 text-sm text-slate-800 font-semibold">{sku.productName}</td>
                        <td className="px-5 py-4 text-sm font-mono text-slate-600">{sku.barcode ?? '—'}</td>
                        <td className="px-5 py-4 text-sm text-slate-600">{sku.categoryName ?? '—'}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border ${
                              sku.isActive === false
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {sku.isActive === false ? 'Vô hiệu' : 'Hoạt động'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-500">{formatDateTime(sku.createdAt)}</td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => openPreview(sku)}
                              className="p-2 rounded-lg text-cyan-700 hover:bg-cyan-50 transition"
                              title="Xem chi tiết"
                            >
                              <span className="material-symbols-outlined text-[18px]">visibility</span>
                            </button>
                            <button
                              onClick={() => openEdit(sku)}
                              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
                              title="Sửa"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination for Recent SKUs */}
            {recentTotalCount > 0 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-slate-50">
                <div className="text-sm text-slate-500">
                  Tổng cộng <span className="font-bold text-slate-700">{recentTotalCount}</span> SKU
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={recentPage === 1 || loading}
                    onClick={() => setRecentPage(recentPage - 1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                    Trước
                  </button>
                  <span className="px-3 py-1.5 text-sm text-slate-600 font-medium">
                    Trang {recentPage} / {recentTotalPages}
                  </span>
                  <button
                    disabled={recentPage >= recentTotalPages || loading}
                    onClick={() => setRecentPage(recentPage + 1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition flex items-center gap-1"
                  >
                    Sau
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Edit modal */}
      {editOpen && editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col bg-white rounded-2xl shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-cyan-50 to-white">
              <div>
                <div className="text-sm text-slate-500 font-medium">Cập nhật SKU</div>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{editTarget.skucode}</h3>
              </div>
              <button
                onClick={() => {
                  setEditOpen(false);
                  setEditTarget(null);
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Tên sản phẩm *</label>
                <input
                  value={editForm.productName}
                  onChange={(e) => setEditForm({ ...editForm, productName: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Barcode</label>
                <input
                  value={editForm.barcode}
                  onChange={(e) => setEditForm({ ...editForm, barcode: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Loại hàng</label>
                <select
                  value={editForm.categoryId}
                  onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                >
                  <option value="">-- Không chọn --</option>
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.nameVn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Khách hàng</label>
                <select
                  value={editForm.customerId}
                  onChange={(e) => setEditForm({ ...editForm, customerId: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                >
                  <option value="">-- Không chọn --</option>
                  {customers.map((c) => (
                    <option key={c.customerId} value={c.customerId}>
                      {c.customerName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Điều kiện bảo quản</label>
                <select
                  value={editForm.storageTemp}
                  onChange={(e) => setEditForm({ ...editForm, storageTemp: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                >
                  {STORAGE_TEMPS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Trọng lượng (kg)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.weightKg}
                  onChange={(e) => setEditForm({ ...editForm, weightKg: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Dài (cm)</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={editForm.lengthCm}
                  onChange={(e) => setEditForm({ ...editForm, lengthCm: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Rộng (cm)</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={editForm.widthCm}
                  onChange={(e) => setEditForm({ ...editForm, widthCm: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Cao (cm)</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={editForm.heightCm}
                  onChange={(e) => setEditForm({ ...editForm, heightCm: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Tồn tối thiểu</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.safetyMinQty}
                  onChange={(e) => setEditForm({ ...editForm, safetyMinQty: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Debounce (giờ)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.safetyDebounceH}
                  onChange={(e) => setEditForm({ ...editForm, safetyDebounceH: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Hạn sử dụng (ngày)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.expiryDays}
                  onChange={(e) => setEditForm({ ...editForm, expiryDays: e.target.value })}
                  className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 text-sm font-medium text-slate-700"
                />
              </div>

              <div className="md:col-span-2 grid grid-cols-3 gap-3">
                {(['isFragile', 'isHazmat', 'isHeavy'] as const).map((key) => (
                  <label
                    key={key}
                    className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition ${
                      editForm[key] ? 'border-cyan-400 bg-cyan-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={editForm[key]}
                      onChange={(e) => setEditForm({ ...editForm, [key]: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span className="text-sm font-semibold text-slate-700">
                      {key === 'isFragile' ? 'Dễ vỡ' : key === 'isHazmat' ? 'Hàng nguy hiểm' : 'Hàng nặng'}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
              <button
                onClick={() => {
                  setEditOpen(false);
                  setEditTarget(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleEditSave}
                disabled={editSaving}
                className="px-5 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-sm transition flex items-center gap-2 disabled:opacity-60"
              >
                <span className={`material-symbols-outlined ${editSaving ? 'animate-spin' : ''}`}>refresh</span>
                {editSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview modal for recent table */}
      {previewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col bg-white rounded-2xl shadow-2xl">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-cyan-50 to-white">
              <div>
                <div className="text-sm text-slate-500 font-medium">Chi tiết SKU (Nhãn)</div>
                <h3 className="text-xl font-black text-slate-800 mt-0.5">{previewTarget.skucode}</h3>
              </div>
              <button
                onClick={closePreview}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              <div ref={printPreviewRef} className="rounded-xl border-2 border-dashed border-slate-200 p-5 bg-slate-50">
                <div className="bg-white p-5 rounded-xl border border-slate-200 text-center">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">SmartLog AI</p>
                  <p className="mt-1 text-base font-black text-slate-800">{previewTarget.productName}</p>
                  <div className="mt-4 flex justify-center">
                    {previewQrUrlRecent ? (
                      <img src={previewQrUrlRecent} alt="QR" className="w-[180px] h-[180px]" />
                    ) : previewTarget.qrcode ? (
                      <img src={`data:image/png;base64,${previewTarget.qrcode}`} alt="QR" className="w-[180px] h-[180px]" />
                    ) : (
                      <QRCodeSVG value={previewTarget.qrPayload ?? previewTarget.skucode} size={180} level="H" />
                    )}
                  </div>
                  <p className="mt-2 font-mono text-sm font-bold text-cyan-700">{previewTarget.skucode}</p>
                  {previewTarget.barcode && (
                    <>
                      <div className="mt-4 flex justify-center">
                        {previewBarcodeUrlRecent ? (
                          <img src={previewBarcodeUrlRecent} alt="Barcode" className="max-w-full h-12" />
                        ) : (
                          <p className="text-xs text-slate-400">Đang tải Barcode...</p>
                        )}
                      </div>
                      <p className="font-mono text-xs text-slate-700 mt-1">{previewTarget.barcode}</p>
                    </>
                  )}
                  {previewTarget.categoryName && (
                    <p className="mt-3 text-xs text-slate-500">Danh mục: {previewTarget.categoryName}</p>
                  )}
                  {previewTarget.storageTemp && (
                    <p className="text-xs text-slate-500">Bảo quản: {previewTarget.storageTemp}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => handlePrintPreview()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-sm transition"
                >
                  <span className="material-symbols-outlined text-[18px]">print</span>
                  In nhãn này
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SkuRegistration;
