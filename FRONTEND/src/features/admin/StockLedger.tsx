import { useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import AdminHeader from '../../components/AdminHeader';
import {
  getStockLedger,
  getStockLedgerSummary,
  getStockLedgerReference,
  exportStockLedgerCsv,
  TXN_TYPE_LABELS,
  TXN_TYPE_COLORS,
  REF_TYPE_LABELS,
  type StockLedgerItem,
  type StockLedgerSummary,
  type StockLedgerReference,
  type StockLedgerFilter,
} from '../../lib/stockLedgerApi';

const TXN_TYPES = [
  'ALL',
  'INBOUND',
  'OUTBOUND',
  'TRANSFER_IN',
  'TRANSFER_OUT',
  'WRITE_OFF',
  'STOCKTAKE',
  'ADJUSTMENT',
];

const PAGE_SIZE_OPTIONS = [20, 50, 100, 200];

const formatDateTime = (value: string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatDateInput = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const StockLedger = () => {
  const [items, setItems] = useState<StockLedgerItem[]>([]);
  const [summary, setSummary] = useState<StockLedgerSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterSku, setFilterSku] = useState('');
  const [filterTxnType, setFilterTxnType] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);

  // Detail modal
  const [detailItem, setDetailItem] = useState<StockLedgerItem | null>(null);
  const [detailRef, setDetailRef] = useState<StockLedgerReference | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const buildFilter = (): Partial<StockLedgerFilter> => {
    const f: Partial<StockLedgerFilter> = {
      pageNumber: page,
      pageSize,
    };
    if (filterSku.trim()) f.skucode = filterSku.trim();
    if (filterTxnType !== 'ALL') f.txnType = filterTxnType;
    if (dateFrom) f.dateFrom = new Date(dateFrom).toISOString();
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      f.dateTo = to.toISOString();
    }
    return f;
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const filter = buildFilter();
      const [list, sum] = await Promise.all([
        getStockLedger(filter),
        getStockLedgerSummary(filter),
      ]);
      setItems(list.items);
      setTotalCount(list.totalCount);
      setSummary(sum);
    } catch (err) {
      const detail = (err as { response?: { data?: unknown } }).response?.data;
      setError(typeof detail === 'string' ? detail : 'Không tải được lịch sử thẻ kho.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page]);

  const handleApplyFilter = () => {
    setPage(1);
    loadData();
  };

  const handleResetFilter = () => {
    setFilterSku('');
    setFilterTxnType('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setTimeout(loadData, 0);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

// Hiển thị thanh số trang dạng rút gọn: 1 … 4 5 6 … 20
// Luôn hiện trang đầu, trang cuối, và các trang lân cận trang hiện tại.
const pageItems = useMemo<(number | '…')[]>(() => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: (number | '…')[] = [1];
  const left = Math.max(2, page - 1);
  const right = Math.min(totalPages - 1, page + 1);
  if (left > 2) items.push('…');
  for (let i = left; i <= right; i++) items.push(i);
  if (right < totalPages - 1) items.push('…');
  items.push(totalPages);
  return items;
}, [totalPages, page]);

const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
const endRow = Math.min(page * pageSize, totalCount);

const handlePageChange = (p: number) => {
  if (p < 1 || p > totalPages || p === page) return;
  setPage(p);
};

const handlePageSizeChange = (newSize: number) => {
  setPageSize(newSize);
  // Reset về trang 1 để tránh trang rỗng khi đổi size
  setPage(1);
};

  const txnStats = useMemo(() => {
    if (!summary) return [];
    return Object.entries(summary.byTxnType).map(([k, v]) => ({
      type: k,
      count: v,
      label: TXN_TYPE_LABELS[k] ?? k,
      color: TXN_TYPE_COLORS[k] ?? 'slate',
    }));
  }, [summary]);

  const handleOpenDetail = async (item: StockLedgerItem) => {
    setDetailItem(item);
    setDetailRef(null);
    if (item.refType && item.refId) {
      setDetailLoading(true);
      try {
        const ref = await getStockLedgerReference(item.refType, item.refId);
        setDetailRef(ref);
      } catch {
        setDetailRef(null);
      } finally {
        setDetailLoading(false);
      }
    }
  };

  const closeDetail = () => {
    setDetailItem(null);
    setDetailRef(null);
  };

  const handleExport = () => {
    if (items.length === 0) return;
    const filename = `stock-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    exportStockLedgerCsv(items, filename);
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-950 antialiased flex overflow-hidden">
      <Sidebar />
      <main className="ml-[280px] h-screen flex-1 overflow-y-auto bg-[#f5f7fb]">
        <AdminHeader
          title="Lịch sử thẻ kho (Stock Ledger)"
          subtitle="UC011 · Module M1 – Tra cứu lịch sử biến động tồn kho"
        />

        <div className="pt-24 px-8 pb-10 space-y-6 max-w-[1600px] mx-auto w-full">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-sm font-medium flex items-center gap-2">
              <span className="material-symbols-outlined">error</span>
              {error}
            </div>
          )}

          {/* KPI cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Tổng nhập</span>
                <span className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-emerald-600">trending_up</span>
                </span>
              </div>
              <p className="text-3xl font-black text-emerald-600 mt-3">
                +{summary?.totalIn?.toLocaleString('vi-VN') ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Số lượng đã nhập/chuyển vào</p>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Tổng xuất</span>
                <span className="w-9 h-9 rounded-lg bg-rose-50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-rose-600">trending_down</span>
                </span>
              </div>
              <p className="text-3xl font-black text-rose-600 mt-3">
                -{summary?.totalOut?.toLocaleString('vi-VN') ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Số lượng đã xuất/chuyển đi/thanh lý</p>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Net change</span>
                <span className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <span className="material-symbols-outlined text-indigo-600">balance</span>
                </span>
              </div>
              <p className={`text-3xl font-black mt-3 ${(summary?.netChange ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {(summary?.netChange ?? 0) >= 0 ? '+' : ''}
                {summary?.netChange?.toLocaleString('vi-VN') ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Tổng IN - OUT theo filter</p>
            </div>

            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-5 rounded-2xl shadow-md text-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">Số giao dịch</span>
                <span className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                  <span className="material-symbols-outlined">receipt_long</span>
                </span>
              </div>
              <p className="text-3xl font-black mt-3">
                {summary?.transactionCount?.toLocaleString('vi-VN') ?? 0}
              </p>
              <p className="text-xs text-indigo-100 mt-1">Tổng số dòng ledger khớp filter</p>
            </div>
          </div>

          {/* Txn type breakdown */}
          {txnStats.length > 0 && (
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-sm font-bold text-slate-700 mb-3">Phân bố theo loại giao dịch</h3>
              <div className="flex flex-wrap gap-3">
                {txnStats.map((s) => (
                  <div
                    key={s.type}
                    className={`px-4 py-2 rounded-xl border bg-${s.color}-50 border-${s.color}-200 text-${s.color}-700`}
                  >
                    <span className="text-xs font-semibold">{s.label}</span>
                    <span className="ml-2 text-sm font-black">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Tìm SKU
                </label>
                <input
                  type="text"
                  value={filterSku}
                  onChange={(e) => setFilterSku(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyFilter()}
                  placeholder="VD: BOTTLE-001"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Loại giao dịch
                </label>
                <select
                  value={filterTxnType}
                  onChange={(e) => setFilterTxnType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-indigo-500 outline-none"
                >
                  {TXN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t === 'ALL' ? 'Tất cả' : TXN_TYPE_LABELS[t] ?? t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Từ ngày</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Đến ngày</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="md:col-span-2 flex gap-2">
                <button
                  onClick={handleApplyFilter}
                  disabled={loading}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition disabled:opacity-50 shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px] align-middle mr-1">search</span>
                  Tra cứu
                </button>
                <button
                  onClick={handleResetFilter}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition"
                  title="Đặt lại filter"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                </button>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Hiển thị <strong>{items.length}</strong> / {totalCount.toLocaleString('vi-VN')} dòng
                {filterTxnType !== 'ALL' && (
                  <span className="ml-2">
                    · Loại: <strong>{TXN_TYPE_LABELS[filterTxnType]}</strong>
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const today = formatDateInput(new Date());
                    const week = new Date();
                    week.setDate(week.getDate() - 7);
                    setDateFrom(formatDateInput(week));
                    setDateTo(today);
                    setPage(1);
                    setTimeout(loadData, 0);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  7 ngày
                </button>
                <button
                  onClick={() => {
                    const today = formatDateInput(new Date());
                    const month = new Date();
                    month.setDate(month.getDate() - 30);
                    setDateFrom(formatDateInput(month));
                    setDateTo(today);
                    setPage(1);
                    setTimeout(loadData, 0);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  30 ngày
                </button>
                <button
                  onClick={handleExport}
                  disabled={items.length === 0}
                  className="px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition disabled:opacity-50 flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">download</span>
                  Export CSV
                </button>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Thời gian</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Loại</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">SKU / Sản phẩm</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Vị trí</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">SL</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Trước → Sau</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Tham chiếu</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Người tạo</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">#</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && items.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-sm text-slate-500">
                        <span className="material-symbols-outlined animate-spin inline-block mr-2">progress_activity</span>
                        Đang tải...
                      </td>
                    </tr>
                  )}
                  {!loading && items.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-sm text-slate-500">
                        <span className="material-symbols-outlined text-[40px] text-slate-300">inbox</span>
                        <p className="mt-2">Không có dữ liệu ledger khớp filter.</p>
                      </td>
                    </tr>
                  )}
                  {items.map((it) => {
                    const color = TXN_TYPE_COLORS[it.txnType] ?? 'slate';
                    return (
                      <tr key={it.ledgerId} className="border-b border-slate-100 hover:bg-slate-50 transition">
                        <td className="px-4 py-3 text-sm text-slate-700 whitespace-nowrap">
                          {formatDateTime(it.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-${color}-50 text-${color}-700 border border-${color}-200`}>
                            {TXN_TYPE_LABELS[it.txnType] ?? it.txnType}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-bold text-slate-800">{it.skucode ?? '-'}</p>
                          <p className="text-xs text-slate-500">{it.productName ?? '-'}</p>
                          {it.customerName && (
                            <p className="text-xs text-slate-400">KH: {it.customerName}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <p className="text-slate-800 font-medium">{it.binCode ?? '-'}</p>
                          <p className="text-xs text-slate-500">
                            {it.zoneName ?? ''} {it.warehouseName ? `· ${it.warehouseName}` : ''}
                          </p>
                        </td>
                        <td className={`px-4 py-3 text-sm font-bold text-right ${it.qty >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {it.qty >= 0 ? '+' : ''}
                          {it.qty.toLocaleString('vi-VN')}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 text-right whitespace-nowrap">
                          {it.qtyBefore} → <strong className="text-slate-800">{it.qtyAfter}</strong>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {it.refType && it.refId ? (
                            <button
                              onClick={() => handleOpenDetail(it)}
                              className="text-indigo-600 hover:text-indigo-800 font-bold hover:underline"
                            >
                              {REF_TYPE_LABELS[it.refType] ?? it.refType} #{it.refId}
                            </button>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {it.createdByName ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 text-right">{it.ledgerId}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalCount > 0 && (
              <div className="flex flex-col gap-3 px-5 py-4 border-t border-slate-100 sm:flex-row sm:items-center sm:justify-between">
                {/* Range info */}
                <div className="flex items-center gap-3 flex-wrap text-sm text-slate-500">
                  <span>
                    Hiển thị <strong className="text-slate-800">{startRow}</strong>–
                    <strong className="text-slate-800">{endRow}</strong> trong tổng số{' '}
                    <strong className="text-slate-800">{totalCount.toLocaleString('vi-VN')}</strong> dòng
                  </span>
                  <span className="hidden sm:inline text-slate-300">|</span>
                  <label className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Mỗi trang:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                      className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:border-indigo-500"
                    >
                      {PAGE_SIZE_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Page numbers + nav */}
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    onClick={() => handlePageChange(1)}
                    disabled={page === 1}
                    aria-label="Trang đầu"
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    «
                  </button>
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    aria-label="Trang trước"
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    ← Trước
                  </button>

                  {pageItems.map((it, idx) =>
                    it === '…' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 text-slate-400 select-none"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={it}
                        onClick={() => handlePageChange(it)}
                        aria-current={it === page ? 'page' : undefined}
                        aria-label={`Trang ${it}`}
                        className={[
                          'min-w-[40px] px-3 py-1.5 rounded-lg text-sm font-bold transition',
                          it === page
                            ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700',
                        ].join(' ')}
                      >
                        {it}
                      </button>
                    )
                  )}

                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    aria-label="Trang sau"
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Sau →
                  </button>
                  <button
                    onClick={() => handlePageChange(totalPages)}
                    disabled={page === totalPages}
                    aria-label="Trang cuối"
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    »
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Detail modal */}
        {detailItem && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={closeDetail}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Chi tiết giao dịch #{detailItem.ledgerId}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {TXN_TYPE_LABELS[detailItem.txnType] ?? detailItem.txnType} · {formatDateTime(detailItem.createdAt)}
                  </p>
                </div>
                <button onClick={closeDetail} className="text-slate-400 hover:text-slate-700">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className="px-6 py-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">SKU</p>
                    <p className="text-sm font-bold text-slate-800">{detailItem.skucode ?? '-'}</p>
                    <p className="text-xs text-slate-500">{detailItem.productName ?? '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Vị trí</p>
                    <p className="text-sm font-bold text-slate-800">{detailItem.binCode ?? '-'}</p>
                    <p className="text-xs text-slate-500">
                      {detailItem.zoneName ?? ''} {detailItem.warehouseName ? `· ${detailItem.warehouseName}` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Số lượng</p>
                    <p className={`text-2xl font-black ${detailItem.qty >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {detailItem.qty >= 0 ? '+' : ''}
                      {detailItem.qty.toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Trước → Sau</p>
                    <p className="text-sm font-bold text-slate-800">
                      {detailItem.qtyBefore} → {detailItem.qtyAfter}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Người tạo</p>
                    <p className="text-sm font-bold text-slate-800">{detailItem.createdByName ?? '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Thời điểm</p>
                    <p className="text-sm font-bold text-slate-800">{formatDateTime(detailItem.createdAt)}</p>
                  </div>
                </div>
                {detailItem.note && (
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">Ghi chú</p>
                    <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      {detailItem.note}
                    </p>
                  </div>
                )}
                {detailItem.refType && detailItem.refId && (
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">Tham chiếu phiếu gốc</p>
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-200">
                      <p className="text-sm font-bold text-indigo-800">
                        {REF_TYPE_LABELS[detailItem.refType] ?? detailItem.refType} #{detailItem.refId}
                      </p>
                      {detailLoading && (
                        <p className="text-xs text-indigo-600 mt-1">Đang tải thông tin phiếu...</p>
                      )}
                      {detailRef && !detailLoading && (
                        <div className="mt-2 text-xs text-indigo-700 space-y-0.5">
                          {detailRef.refCode && (
                            <p>
                              Mã phiếu: <strong>{detailRef.refCode}</strong>
                            </p>
                          )}
                          {detailRef.status && (
                            <p>
                              Trạng thái: <strong>{detailRef.status}</strong>
                            </p>
                          )}
                          {detailRef.createdAt && (
                            <p>Ngày tạo: {formatDateTime(detailRef.createdAt)}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default StockLedger;
