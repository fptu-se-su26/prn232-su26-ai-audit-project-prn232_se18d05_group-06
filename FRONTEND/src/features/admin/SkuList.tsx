import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useReactToPrint } from 'react-to-print';
import AdminSidebar from '@components/AdminSidebar';
import AdminHeader from '@components/AdminHeader';
import {
  CategoryOption,
  CustomerOption,
  SkuDto,
  SkuSummary,
  fetchSkuFormOptions,
  getSkuById,
  getSkuSummary,
  listSkus,
  previewSkuBarcodeImage,
  previewSkuQrImage,
  softDeleteSku,
  updateSku,
  STORAGE_TEMPS,
} from '../../lib/skuApi';

interface EditFormState {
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
  isActive: boolean;
}

const EMPTY_EDIT: EditFormState = {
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
  isActive: true,
};

const PAGE_SIZE_OPTIONS = [20, 50, 100, 200];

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

const SkuList: React.FC = () => {
  const [items, setItems] = useState<SkuDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [summary, setSummary] = useState<SkuSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filters
  const [filterSku, setFilterSku] = useState('');
  const [filterBarcode, setFilterBarcode] = useState('');
  const [filterProduct, setFilterProduct] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // Selection
  const [selected, setSelected] = useState<Set<number>>(new Set());

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SkuDto | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>(EMPTY_EDIT);
  const [editSaving, setEditSaving] = useState(false);

  // Bulk action
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Label preview
  const [previewTarget, setPreviewTarget] = useState<SkuDto | null>(null);
  const [previewQrUrl, setPreviewQrUrl] = useState<string | null>(null);
  const [previewBarcodeUrl, setPreviewBarcodeUrl] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: previewTarget ? `SKU-${previewTarget.skucode}` : 'SKU-Label',
  });

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);

  useEffect(() => {
    fetchSkuFormOptions()
      .then(({ categories: c, customers: cu }) => {
        setCategories(c);
        setCustomers(cu);
      })
      .catch(() => undefined);
  }, []);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalCount / pageSize)), [totalCount, pageSize]);

  const buildFilter = () => {
    const f: Parameters<typeof listSkus>[0] = { pageNumber: page, pageSize };
    if (filterSku.trim()) f.skucode = filterSku.trim();
    if (filterProduct.trim()) f.productName = filterProduct.trim();
    if (filterBarcode.trim()) f.barcode = filterBarcode.trim();
    if (filterCategory) f.categoryId = Number(filterCategory);
    if (filterCustomer) f.customerId = Number(filterCustomer);
    if (filterStatus !== 'all') f.isActive = filterStatus === 'active';
    if (dateFrom) f.createdFrom = new Date(dateFrom).toISOString();
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      f.createdTo = to.toISOString();
    }
    return f;
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const filter = buildFilter();
      const [list, sum] = await Promise.all([
        listSkus(filter),
        getSkuSummary().catch(() => null),
      ]);
      setItems(list.items);
      setTotalCount(list.totalCount);
      setSummary(sum);
      setSelected(new Set());
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setError(typeof detail === 'string' ? detail : detail?.message || 'Không tải được danh sách SKU.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  useEffect(() => {
    return () => {
      if (previewQrUrl) URL.revokeObjectURL(previewQrUrl);
      if (previewBarcodeUrl) URL.revokeObjectURL(previewBarcodeUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyFilter = () => {
    setPage(1);
    loadData();
  };

  const handleResetFilter = () => {
    setFilterSku('');
    setFilterBarcode('');
    setFilterProduct('');
    setFilterCategory('');
    setFilterCustomer('');
    setFilterStatus('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setPageSize(50);
    setTimeout(loadData, 0);
  };

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelected((prev) => {
      if (items.every((it) => prev.has(it.skuid))) return new Set();
      return new Set(items.map((it) => it.skuid));
    });
  };

  const openEdit = async (sku: SkuDto) => {
    try {
      const detail = await getSkuById(sku.skuid);
      setEditTarget(detail);
      setEditForm({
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
        isActive: detail.isActive !== false,
      });
      setEditOpen(true);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setError(typeof detail === 'string' ? detail : detail?.message || 'Không tải được chi tiết SKU.');
    }
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    if (!editForm.productName.trim()) {
      setError('Tên sản phẩm là bắt buộc.');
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
        isActive: editForm.isActive,
      });
      setSuccess(`Đã cập nhật SKU ${editTarget.skucode}.`);
      setEditOpen(false);
      setEditTarget(null);
      loadData();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setError(typeof detail === 'string' ? detail : detail?.message || 'Lỗi khi cập nhật SKU.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleSoftDelete = async (sku: SkuDto) => {
    const ok = window.confirm(
      `Vô hiệu hóa SKU "${sku.skucode}"? SKU đang có tồn kho sẽ không bị xóa và trả lỗi.`,
    );
    if (!ok) return;
    try {
      await softDeleteSku(sku.skuid);
      setSuccess(`Đã vô hiệu hóa SKU ${sku.skucode}.`);
      loadData();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setError(typeof detail === 'string' ? detail : detail?.message || 'Lỗi khi vô hiệu hóa SKU.');
    }
  };

  const handleBulkDeactivate = async () => {
    if (selected.size === 0) return;
    const ok = window.confirm(
      `Vô hiệu hóa ${selected.size} SKU đã chọn? SKU đang có tồn kho sẽ bị bỏ qua.`,
    );
    if (!ok) return;
    setBulkProcessing(true);
    let successCount = 0;
    const failed: string[] = [];
    try {
      for (const id of Array.from(selected)) {
        try {
          await softDeleteSku(id);
          successCount += 1;
        } catch (err: unknown) {
          const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
          failed.push(typeof detail === 'string' ? detail : detail?.message || `Lỗi SKU #${id}`);
        }
      }
      setSuccess(`Đã vô hiệu hóa ${successCount} SKU.`);
      if (failed.length) setError(`Một số SKU không thể vô hiệu hóa: ${failed.slice(0, 3).join('; ')}`);
      loadData();
    } finally {
      setBulkProcessing(false);
    }
  };

  const openPreview = async (sku: SkuDto) => {
    setPreviewTarget(sku);
    setPreviewQrUrl(null);
    setPreviewBarcodeUrl(null);
    try {
      const url = await previewSkuQrImage(sku.skuid, 300);
      setPreviewQrUrl(url);
    } catch {
      setPreviewQrUrl(sku.qrcode ? `data:image/png;base64,${sku.qrcode}` : null);
    }
    if (sku.barcode) {
      try {
        const bcUrl = await previewSkuBarcodeImage(sku.skuid, 320, 80);
        setPreviewBarcodeUrl(bcUrl);
      } catch {
        setPreviewBarcodeUrl(null);
      }
    }
  };

  const closePreview = () => {
    setPreviewTarget(null);
    setPreviewQrUrl(null);
    setPreviewBarcodeUrl(null);
  };

  const exportCsv = () => {
    const header = ['skucode', 'productName', 'barcode', 'category', 'customer', 'isActive', 'createdAt'];
    const rows = items.map((it) => [
      it.skucode,
      (it.productName ?? '').replace(/"/g, '""'),
      it.barcode ?? '',
      it.categoryName ?? '',
      it.customerName ?? '',
      it.isActive === false ? 'inactive' : 'active',
      it.createdAt ?? '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skus-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const allSelected = items.length > 0 && items.every((it) => selected.has(it.skuid));

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased">
      <AdminSidebar />

      <main className="ml-[280px] min-h-screen flex flex-col">
        <AdminHeader title="Quản lý SKU" subtitle="UC012 · SKU List, Filter & Bulk Actions" />

        <div className="pt-24 p-8 space-y-6 max-w-[1600px] mx-auto w-full">
          {error && (
            <div className="bg-rose-50 text-rose-700 p-4 rounded-xl text-sm border border-rose-200 font-medium flex items-center gap-2">
              <span className="material-symbols-outlined">error</span>
              {error}
            </div>
          )}
          {success && (
            <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl text-sm border border-emerald-200 font-medium flex items-center gap-2">
              <span className="material-symbols-outlined">check_circle</span>
              {success}
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Danh sách SKU</h2>
              <p className="text-sm text-slate-500 mt-0.5">Quản lý, lọc và thực hiện thao tác hàng loạt.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportCsv}
                disabled={items.length === 0}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                Xuất CSV
              </button>
              <button
                onClick={loadData}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2.5 bg-cyan-700 text-white rounded-xl text-sm font-bold hover:bg-cyan-800 transition shadow-sm disabled:opacity-60"
              >
                <span className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
                Tải lại
              </button>
            </div>
          </div>

          {/* KPI */}
          {summary && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cyan-50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-cyan-700">inventory_2</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Tổng SKU</p>
                  <p className="text-2xl font-black text-slate-800 mt-0.5">{summary.totalSku}</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-emerald-600">verified</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Đang hoạt động</p>
                  <p className="text-2xl font-black text-slate-800 mt-0.5">{summary.activeSku}</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-slate-600">block</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Vô hiệu</p>
                  <p className="text-2xl font-black text-slate-800 mt-0.5">{summary.inactiveSku}</p>
                </div>
              </div>
              <div className="bg-gradient-to-r from-indigo-600 to-cyan-600 p-5 rounded-2xl shadow-md text-white flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <span className="material-symbols-outlined">new_releases</span>
                </div>
                <div>
                  <p className="text-xs text-indigo-100 font-semibold uppercase tracking-wider">Mới trong tuần</p>
                  <p className="text-2xl font-black mt-0.5">{summary.newThisWeek}</p>
                </div>
              </div>
            </div>
          )}

          {/* Filter bar */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 grid grid-cols-1 md:grid-cols-6 gap-3">
            <input
              value={filterSku}
              onChange={(e) => setFilterSku(e.target.value)}
              placeholder="Mã SKU"
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
            />
            <input
              value={filterBarcode}
              onChange={(e) => setFilterBarcode(e.target.value)}
              placeholder="Barcode"
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
            />
            <input
              value={filterProduct}
              onChange={(e) => setFilterProduct(e.target.value)}
              placeholder="Tên sản phẩm"
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.nameVn}
                </option>
              ))}
            </select>
            <select
              value={filterCustomer}
              onChange={(e) => setFilterCustomer(e.target.value)}
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
            >
              <option value="">Tất cả khách hàng</option>
              {customers.map((c) => (
                <option key={c.customerId} value={c.customerId}>
                  {c.customerName}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Vô hiệu</option>
            </select>

            <div className="md:col-span-2 grid grid-cols-2 gap-3">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10"
              />
            </div>

            <div className="md:col-span-4 flex justify-end gap-2">
              <button
                onClick={handleResetFilter}
                className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Đặt lại
              </button>
              <button
                onClick={handleApplyFilter}
                className="px-5 py-2.5 bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-sm rounded-xl transition flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">filter_alt</span>
                Áp dụng
              </button>
            </div>
          </div>

          {/* Bulk actions */}
          {selected.size > 0 && (
            <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
              <p className="text-sm font-bold text-cyan-900">
                Đã chọn <span className="font-black">{selected.size}</span> SKU.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelected(new Set())}
                  className="px-4 py-2 bg-white border border-cyan-200 rounded-xl text-sm font-semibold text-cyan-900 hover:bg-cyan-100 transition"
                >
                  Bỏ chọn
                </button>
                <button
                  onClick={handleBulkDeactivate}
                  disabled={bulkProcessing}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-xl transition flex items-center gap-2 disabled:opacity-60"
                >
                  <span className={`material-symbols-outlined text-[18px] ${bulkProcessing ? 'animate-spin' : ''}`}>refresh</span>
                  Vô hiệu hóa hàng loạt
                </button>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-4 py-4 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-slate-300"
                        aria-label="Chọn tất cả"
                      />
                    </th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã SKU</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Sản phẩm</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Barcode</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Danh mục</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Bảo quản</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                    <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="px-5 py-12 text-center text-slate-500">
                        <span className="material-symbols-outlined animate-spin inline-block mr-2">refresh</span>
                        Đang tải dữ liệu...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-5 py-16 text-center text-slate-400">
                        <span className="material-symbols-outlined text-5xl mb-2 block opacity-40">inbox</span>
                        <p className="font-semibold">Không có SKU nào phù hợp.</p>
                      </td>
                    </tr>
                  ) : (
                    items.map((sku) => (
                      <tr key={sku.skuid} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selected.has(sku.skuid)}
                            onChange={() => toggleSelect(sku.skuid)}
                            className="h-4 w-4 rounded border-slate-300"
                            aria-label={`Chọn ${sku.skucode}`}
                          />
                        </td>
                        <td className="px-4 py-3 font-mono text-sm font-bold text-cyan-700">{sku.skucode}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-800">{sku.productName}</td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-600">{sku.barcode ?? '—'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{sku.categoryName ?? '—'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{sku.customerName ?? '—'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {sku.storageTemp ?? '—'}
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {sku.isFragile ? 'Dễ vỡ' : ''} {sku.isHazmat ? '· Hazmat' : ''}{' '}
                            {sku.isHeavy ? '· Nặng' : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3">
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
                        <td className="px-4 py-3 text-sm text-slate-500">{formatDateTime(sku.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => openPreview(sku)}
                              className="p-2 rounded-lg text-cyan-700 hover:bg-cyan-50 transition"
                              title="Xem nhãn"
                            >
                              <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
                            </button>
                            <button
                              onClick={() => openEdit(sku)}
                              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
                              title="Sửa"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </button>
                            <button
                              onClick={() => handleSoftDelete(sku)}
                              disabled={sku.isActive === false}
                              className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition disabled:opacity-30"
                              title="Vô hiệu hóa"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-slate-50">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>Hiển thị</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-sm"
                >
                  {PAGE_SIZE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <span>
                  / Tổng <span className="font-bold text-slate-700">{totalCount}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                  Trước
                </button>
                <span className="px-3 py-1.5 text-sm text-slate-600 font-medium">
                  Trang {page} / {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition flex items-center gap-1"
                >
                  Sau
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </div>
            </div>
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

              <div className="md:col-span-2 grid grid-cols-4 gap-3">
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
                <label
                  className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition ${
                    editForm.isActive ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={editForm.isActive}
                    onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span className="text-sm font-semibold text-slate-700">Đang hoạt động</span>
                </label>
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
                onClick={handleSaveEdit}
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

      {/* Preview modal */}
      {previewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col bg-white rounded-2xl shadow-2xl">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-cyan-50 to-white">
              <div>
                <div className="text-sm text-slate-500 font-medium">Nhãn SKU</div>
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
              <div ref={printRef} className="rounded-xl border-2 border-dashed border-slate-200 p-5 bg-slate-50">
                <div className="bg-white p-5 rounded-xl border border-slate-200 text-center">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">SmartLog AI</p>
                  <p className="mt-1 text-base font-black text-slate-800">{previewTarget.productName}</p>
                  <div className="mt-4 flex justify-center">
                    {previewQrUrl ? (
                      <img src={previewQrUrl} alt="QR" className="w-[180px] h-[180px]" />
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
                        {previewBarcodeUrl ? (
                          <img src={previewBarcodeUrl} alt="Barcode" className="max-w-full h-12" />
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
                  onClick={() => handlePrint()}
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

export default SkuList;
