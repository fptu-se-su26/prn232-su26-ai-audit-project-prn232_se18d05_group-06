import { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/Sidebar';
import AdminHeader from '../../components/AdminHeader';
import {
  getWriteOffList,
  getWriteOffById,
  approveWriteOff,
  rejectWriteOff,
  StockWriteOffResponse,
} from '../../lib/stockWriteOffApi';

type StatusFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

const WriteOffApproval = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<StockWriteOffResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 8;

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalItem, setModalItem] = useState<StockWriteOffResponse | null>(null);
  const [modalTab, setModalTab] = useState<'approve' | 'reject' | null>(null);
  const [approveNote, setApproveNote] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Lightbox for photos
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page]);

  const fetchList = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getWriteOffList(statusFilter, page, pageSize);
      setItems(data.items);
      setTotalCount(data.totalCount);
      setCounts({
        pending: data.totalPending,
        approved: data.totalApproved,
        rejected: data.totalRejected,
        total: data.totalCount,
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Lỗi tải dữ liệu.');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (i) =>
        i.writeOffCode.toLowerCase().includes(q) ||
        i.skucode.toLowerCase().includes(q) ||
        i.productName.toLowerCase().includes(q) ||
        (i.createdByName || '').toLowerCase().includes(q) ||
        i.reason.toLowerCase().includes(q)
    );
  }, [items, search]);

  const openModal = async (item: StockWriteOffResponse) => {
    setError('');
    setSuccess('');
    try {
      const detail = await getWriteOffById(item.writeOffId);
      setModalItem(detail);
      setModalTab(null);
      setApproveNote('');
      setRejectNote('');
      setModalOpen(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Lỗi tải chi tiết.');
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalItem(null);
    setModalTab(null);
  };

  const handleApprove = async () => {
    if (!modalItem) return;
    setActionLoading(true);
    try {
      await approveWriteOff(modalItem.writeOffId, { note: approveNote });
      setSuccess(`Đã duyệt phiếu ${modalItem.writeOffCode}.`);
      closeModal();
      fetchList();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Lỗi khi duyệt.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!modalItem) return;
    if (rejectNote.trim().length < 3) {
      setError('Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự).');
      return;
    }
    setActionLoading(true);
    try {
      await rejectWriteOff(modalItem.writeOffId, { note: rejectNote });
      setSuccess(`Đã từ chối phiếu ${modalItem.writeOffCode}.`);
      closeModal();
      fetchList();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Lỗi khi từ chối.');
    } finally {
      setActionLoading(false);
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'APPROVED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'REJECTED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'Chờ duyệt';
      case 'APPROVED':
        return 'Đã duyệt';
      case 'REJECTED':
        return 'Từ chối';
      default:
        return status;
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased">
      <Sidebar />

      <main className="ml-[280px] min-h-screen flex flex-col">
        <AdminHeader title="Duyệt phiếu thanh lý" subtitle="UC010 · Stock Write-off Approval" />

        <div className="pt-24 p-8 space-y-6 max-w-[1600px] mx-auto w-full">
          {/* Toast notifications */}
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

          {/* Action bar */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Danh sách phiếu chờ xử lý</h2>
              <p className="text-sm text-slate-500 mt-0.5">Xem xét và phê duyệt các phiếu thanh lý từ kho.</p>
            </div>
            <button onClick={fetchList} disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm disabled:opacity-50">
              <span className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
              Làm mới
            </button>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
                <span className="material-symbols-outlined text-amber-600">pending_actions</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Chờ duyệt</p>
                <p className="text-2xl font-black text-slate-800 mt-0.5">{counts.pending}</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                <span className="material-symbols-outlined text-emerald-600">check_circle</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Đã duyệt</p>
                <p className="text-2xl font-black text-slate-800 mt-0.5">{counts.approved}</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center">
                <span className="material-symbols-outlined text-rose-600">cancel</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Từ chối</p>
                <p className="text-2xl font-black text-slate-800 mt-0.5">{counts.rejected}</p>
              </div>
            </div>
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-5 rounded-2xl shadow-md text-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <span className="material-symbols-outlined">inventory</span>
              </div>
              <div>
                <p className="text-xs text-indigo-100 font-semibold uppercase tracking-wider">Tổng cộng</p>
                <p className="text-2xl font-black mt-0.5">{counts.total}</p>
              </div>
            </div>
          </div>

          {/* Filter + search */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 flex-wrap">
            <div className="flex gap-2 flex-wrap">
              {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as StatusFilter[]).map((f) => (
                <button key={f} onClick={() => { setStatusFilter(f); setPage(1); setSearch(''); }}
                  className={`px-4 py-2 rounded-xl text-sm font-bold transition border ${
                    statusFilter === f
                      ? 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-500/20'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}>
                  {f === 'ALL' ? 'Tất cả' : statusLabel(f)}
                </button>
              ))}
            </div>
            <div className="flex-1 min-w-[220px] relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">search</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo mã phiếu, SKU, sản phẩm, người tạo..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 text-sm font-medium text-slate-700"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã phiếu</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">SKU / Sản phẩm</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Bin</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">SL</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Người tạo</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                        <span className="material-symbols-outlined animate-spin inline-block mr-2">refresh</span>
                        Đang tải dữ liệu...
                      </td>
                    </tr>
                  ) : filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-16 text-center text-slate-400">
                        <span className="material-symbols-outlined text-5xl mb-2 block opacity-40">inbox</span>
                        <p className="font-semibold">{search ? 'Không tìm thấy kết quả phù hợp.' : 'Không có phiếu nào.'}</p>
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => (
                      <tr key={item.writeOffId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono text-sm font-bold text-rose-600">{item.writeOffCode}</td>
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-800">{item.productName}</p>
                          <p className="text-xs text-slate-500">{item.skucode}</p>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          <p className="font-bold">{item.binCode}</p>
                          <p className="text-xs text-slate-400">{item.zoneName}</p>
                        </td>
                        <td className="px-5 py-4 text-center font-bold text-slate-800 text-lg">{item.quantity}</td>
                        <td className="px-5 py-4 text-sm text-slate-600 font-medium">{item.createdByName || '—'}</td>
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          }) : '—'}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColor(item.status)}`}>
                            {statusLabel(item.status)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button onClick={() => openModal(item)}
                            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 ml-auto shadow-sm">
                            <span className="material-symbols-outlined text-[16px]">visibility</span>
                            Xem chi tiết
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalCount > 0 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
                <p className="text-sm text-slate-500">
                  Hiển thị <span className="font-bold">{((page - 1) * pageSize) + 1}</span>–
                  <span className="font-bold">{Math.min(page * pageSize, totalCount)}</span> / <span className="font-bold">{totalCount}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition">
                    <span className="material-symbols-outlined text-[16px] inline-block align-middle">chevron_left</span>
                    Trước
                  </button>
                  <span className="px-3 py-1.5 text-sm text-slate-600 font-medium">
                    Trang {page} / {totalPages}
                  </span>
                  <button disabled={page * pageSize >= totalCount} onClick={() => setPage(page + 1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition">
                    Sau
                    <span className="material-symbols-outlined text-[16px] inline-block align-middle">chevron_right</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Detail / Action Modal */}
      {modalOpen && modalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col bg-white rounded-2xl shadow-2xl">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-rose-50 to-white">
              <div>
                <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
                  <span className="material-symbols-outlined text-[18px]">description</span>
                  <span>Phiếu thanh lý</span>
                </div>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{modalItem.writeOffCode}</h3>
                <div className="mt-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColor(modalItem.status)}`}>
                    {statusLabel(modalItem.status)}
                  </span>
                </div>
              </div>
              <button onClick={closeModal} className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 space-y-6">
              {/* Info grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl">
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Sản phẩm</p>
                  <p className="font-bold text-slate-800 mt-1">{modalItem.productName}</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{modalItem.skucode}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl">
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Vị trí Bin</p>
                  <p className="font-bold text-slate-800 mt-1">{modalItem.binCode}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{modalItem.zoneName}</p>
                </div>
                <div className="bg-rose-50 p-4 rounded-xl border border-rose-100">
                  <p className="text-xs text-rose-600 font-bold uppercase tracking-wider">SL thanh lý</p>
                  <p className="text-3xl font-black text-rose-700 mt-1">{modalItem.quantity}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl">
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Tồn hiện tại</p>
                  <p className="text-3xl font-black text-slate-800 mt-1">{modalItem.availableInBin ?? '—'}</p>
                </div>
              </div>

              {/* Reason */}
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">Lý do hỏng</p>
                <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {modalItem.reason || '—'}
                </div>
              </div>

              {/* Photos */}
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">
                  Ảnh bằng chứng <span className="text-rose-600">({modalItem.photoUrls?.length || 0})</span>
                </p>
                {modalItem.photoUrls && modalItem.photoUrls.length > 0 ? (
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                    {modalItem.photoUrls.map((url, i) => (
                      <button key={i} onClick={() => setLightboxUrl(url)}
                        className="block aspect-square rounded-xl overflow-hidden border border-slate-200 hover:border-rose-500 hover:shadow-md transition group">
                        <img src={url} alt={`evidence-${i}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bg-slate-50 p-6 rounded-xl text-center text-slate-400 italic">
                    Không có ảnh bằng chứng.
                  </div>
                )}
              </div>

              {/* Audit info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Người tạo</p>
                  <p className="text-slate-800 font-medium mt-1">{modalItem.createdByName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Ngày tạo</p>
                  <p className="text-slate-800 font-medium mt-1">
                    {modalItem.createdAt ? new Date(modalItem.createdAt).toLocaleString('vi-VN') : '—'}
                  </p>
                </div>
                {modalItem.status !== 'PENDING' && (
                  <>
                    <div>
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Xử lý bởi</p>
                      <p className="text-slate-800 font-medium mt-1">{modalItem.approvedByName || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Thời điểm</p>
                      <p className="text-slate-800 font-medium mt-1">
                        {modalItem.approvedAt ? new Date(modalItem.approvedAt).toLocaleString('vi-VN') : '—'}
                      </p>
                    </div>
                    {modalItem.approvalNote && (
                      <div className="col-span-2">
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Ghi chú</p>
                        <p className="text-slate-800 font-medium mt-1 italic">"{modalItem.approvalNote}"</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Action zone */}
              {modalItem.status === 'PENDING' && (
                <div className="border-t border-slate-100 pt-5">
                  {modalTab === null && (
                    <div className="flex gap-3 justify-end">
                      <button onClick={() => setModalTab('reject')}
                        className="px-5 py-2.5 bg-white border-2 border-rose-200 text-rose-600 hover:bg-rose-50 font-bold rounded-xl transition flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px]">cancel</span>
                        Từ chối
                      </button>
                      <button onClick={() => setModalTab('approve')}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition flex items-center gap-2 shadow-md shadow-emerald-500/20">
                        <span className="material-symbols-outlined text-[20px]">check_circle</span>
                        Duyệt & Trừ tồn kho
                      </button>
                    </div>
                  )}

                  {modalTab === 'approve' && (
                    <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-emerald-600">check_circle</span>
                        <h4 className="font-bold text-emerald-800">Xác nhận duyệt phiếu</h4>
                      </div>
                      <p className="text-sm text-emerald-700">
                        Khi duyệt, hệ thống sẽ trừ <strong>{modalItem.quantity}</strong> sản phẩm khỏi bin <strong>{modalItem.binCode}</strong>.
                      </p>
                      <div>
                        <label className="text-xs text-emerald-700 font-bold uppercase tracking-wider">Ghi chú (tùy chọn)</label>
                        <textarea value={approveNote} onChange={e => setApproveNote(e.target.value)}
                          rows={2}
                          className="w-full mt-2 p-3 bg-white border border-emerald-200 rounded-lg text-slate-800 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                          placeholder="VD: Đồng ý thanh lý theo quy trình..." />
                      </div>
                      <div className="flex gap-3 justify-end">
                        <button onClick={() => { setModalTab(null); setApproveNote(''); }}
                          className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition">
                          Hủy
                        </button>
                        <button onClick={handleApprove} disabled={actionLoading}
                          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl disabled:opacity-50 transition flex items-center gap-2 shadow-md shadow-emerald-500/20">
                          {actionLoading ? <span className="material-symbols-outlined animate-spin text-[20px]">refresh</span> : <span className="material-symbols-outlined text-[20px]">check_circle</span>}
                          Xác nhận duyệt
                        </button>
                      </div>
                    </div>
                  )}

                  {modalTab === 'reject' && (
                    <div className="bg-rose-50 border border-rose-200 p-5 rounded-xl space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-rose-600">cancel</span>
                        <h4 className="font-bold text-rose-800">Từ chối phiếu</h4>
                      </div>
                      <div>
                        <label className="text-xs text-rose-700 font-bold uppercase tracking-wider">Lý do từ chối <span className="text-rose-600">*</span></label>
                        <textarea value={rejectNote} onChange={e => setRejectNote(e.target.value)}
                          rows={3}
                          className="w-full mt-2 p-3 bg-white border border-rose-200 rounded-lg text-slate-800 text-sm outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                          placeholder="VD: Ảnh chưa rõ, vui lòng bổ sung bằng chứng..." />
                      </div>
                      <div className="flex gap-3 justify-end">
                        <button onClick={() => { setModalTab(null); setRejectNote(''); }}
                          className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition">
                          Hủy
                        </button>
                        <button onClick={handleReject} disabled={actionLoading}
                          className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl disabled:opacity-50 transition flex items-center gap-2 shadow-md shadow-rose-500/20">
                          {actionLoading ? <span className="material-symbols-outlined animate-spin text-[20px]">refresh</span> : <span className="material-symbols-outlined text-[20px]">cancel</span>}
                          Xác nhận từ chối
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxUrl && (
        <div onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 cursor-zoom-out">
          <img src={lightboxUrl} alt="zoomed" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl" />
          <button onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default WriteOffApproval;
