import { useState, useEffect, useRef } from 'react';
import Sidebar from '../../components/Sidebar';
import WarehouseHeader from '../../components/WarehouseHeader';
import {
  getWriteOffOptions,
  getWriteOffList,
  createWriteOff,
  uploadWriteOffPhoto,
  StockWriteOffOptions,
  StockWriteOffResponse,
} from '../../lib/stockWriteOffApi';
import { getSkuByCode, type SkuDto } from '../../lib/skuApi';

interface SkuLookupPanelProps {
  onSelect: (skuid: number) => void;
}

const SkuLookupPanel: React.FC<SkuLookupPanelProps> = ({ onSelect }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SkuDto | null>(null);
  const [error, setError] = useState('');

  const handleCheck = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const sku = await getSkuByCode(code.trim());
      setResult(sku);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: string | { message?: string } } }).response?.data;
      setError(typeof detail === 'string' ? detail : detail?.message || 'Không tìm thấy SKU.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-3 p-4 rounded-xl border border-amber-200 bg-white">
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
          placeholder="Nhập SKU Code (VD: SKU-IP15-256-BLK)"
          className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 font-medium text-slate-700"
        />
        <button
          type="button"
          onClick={handleCheck}
          disabled={loading}
          className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm rounded-lg transition flex items-center gap-2 disabled:opacity-60"
        >
          <span className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
          Kiểm tra
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-rose-600 font-medium">{error}</p>}
      {result && (
        <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-sm font-bold text-slate-800">{result.productName}</p>
          <p className="text-xs font-mono text-slate-600 mt-0.5">{result.skucode}</p>
          <p className="text-xs text-slate-500 mt-1">
            Trạng thái:{' '}
            <span className={result.isActive === false ? 'text-slate-500 font-bold' : 'text-emerald-700 font-bold'}>
              {result.isActive === false ? 'Vô hiệu' : 'Đang hoạt động'}
            </span>
            {' · '}Tồn kho: <strong>0</strong> (chưa nhập kho).
          </p>
          {result.isActive !== false && (
            <p className="text-xs text-amber-700 mt-2">
              ⚠ SKU này chưa có tồn kho nên không thể tạo phiếu thanh lý. Vui lòng nhập kho (UC001) trước.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const WriteOff = () => {
  const [options, setOptions] = useState<StockWriteOffOptions>({ skus: [], bins: [] });
  const [history, setHistory] = useState<StockWriteOffResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 8;

  // Form states
  const [skuid, setSkuid] = useState('');
  const [binId, setBinId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const userRole = (typeof localStorage !== 'undefined' && JSON.parse(localStorage.getItem('user') || '{}')?.role) || '';

  useEffect(() => {
    fetchOptions();
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [page]);

  const fetchOptions = async () => {
    try {
      const data = await getWriteOffOptions();
      setOptions(data);
    } catch (err) {
      console.error(err);
      setError('Không tải được danh sách SKU/Bin.');
    }
  };

  const fetchHistory = async () => {
    try {
      const data = await getWriteOffList('ALL', page, pageSize);
      setHistory(data.items);
      setTotalCount(data.totalCount);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const newPhotos = [...photoFiles, ...files].slice(0, 6);
    setPhotoFiles(newPhotos);
    const previews = newPhotos.map(f => URL.createObjectURL(f));
    setPhotoPreviews(previews);
  };

  const removePhoto = (index: number) => {
    const newFiles = photoFiles.filter((_, i) => i !== index);
    const newPreviews = photoPreviews.filter((_, i) => i !== index);
    setPhotoFiles(newFiles);
    setPhotoPreviews(newPreviews);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const filteredBins = options.bins.filter(b => b.skuid === parseInt(skuid || '0'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (photoFiles.length < 2) {
      setError('Cần ít nhất 2 ảnh bằng chứng (theo UC002).');
      return;
    }
    if (reason.trim().length < 5) {
      setError('Lý do thanh lý phải có ít nhất 5 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      // Step 1: Upload ảnh lên S3
      setUploadingPhotos(true);
      const uploadedUrls: string[] = [];
      for (const file of photoFiles) {
        const url = await uploadWriteOffPhoto(file);
        uploadedUrls.push(url);
      }
      setUploadingPhotos(false);

      // Step 2: Create write-off với URLs
      await createWriteOff({
        skuid: parseInt(skuid),
        binId: parseInt(binId),
        quantity: parseInt(quantity),
        reason: reason.trim(),
        photoUrls: uploadedUrls,
      });

      setSuccess('Tạo phiếu xử lý hàng hỏng thành công! Đang chờ Admin duyệt.');
      setSkuid(''); setBinId(''); setQuantity(''); setReason('');
      setPhotoFiles([]); setPhotoPreviews([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setPage(1);
      fetchHistory();
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || err?.message || 'Lỗi khi tạo phiếu.');
    } finally {
      setSubmitting(false);
      setUploadingPhotos(false);
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'APPROVED': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'REJECTED': return 'bg-rose-50 text-rose-700 border-rose-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased overflow-hidden">
      <Sidebar />

      <main className="ml-[280px] min-h-screen flex flex-col">
        <WarehouseHeader title="" />

        <div className="pt-24 p-8 space-y-6 flex-1 flex flex-col animate-fade-in-up max-w-[1600px] mx-auto w-full">
          <div className="grid grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
                <span className="material-symbols-outlined">delete_sweep</span>
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Total Write-off Records</p>
                <p className="text-2xl font-bold">{totalCount}</p>
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                <span className="material-symbols-outlined">pending_actions</span>
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Pending Approval</p>
                <p className="text-2xl font-bold">
                  {history.filter(h => h.status === 'PENDING').length}
                </p>
              </div>
            </div>
            <div className="bg-gradient-to-r from-rose-600 to-orange-600 p-6 rounded-2xl shadow-md text-white flex items-center gap-4 relative overflow-hidden">
              <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-[100px] opacity-20">inventory</span>
              <div className="relative z-10">
                <p className="text-sm text-rose-100 font-medium">UC010</p>
                <p className="text-xl font-bold mt-1">Stock Write-off & Disposal</p>
              </div>
            </div>
          </div>

          {options.skus.length === 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 p-5 rounded-2xl flex items-start gap-3">
              <span className="material-symbols-outlined mt-0.5">info</span>
              <div className="flex-1">
                <p className="font-bold">Chưa có SKU nào có tồn kho để thanh lý.</p>
                <p className="text-sm mt-1">
                  SKU mới đăng ký ở UC012 chỉ xuất hiện tại đây <strong>sau khi đã được nhập kho</strong> (UC001).
                  {(options.availableSkusWithoutStock ?? 0) > 0 && (
                    <> Hiện có <strong>{options.availableSkusWithoutStock}</strong> SKU đang hoạt động nhưng chưa nhập kho.</>
                  )}
                </p>
                <details className="mt-3">
                  <summary className="text-sm font-bold cursor-pointer hover:underline">
                    Tra cứu SKU đã đăng ký
                  </summary>
                  <SkuLookupPanel onSelect={(id) => setSkuid(String(id))} />
                </details>
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-[20px] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 mb-6">
              <span className="material-symbols-outlined text-rose-600">add_circle</span>
              <h3 className="text-lg font-bold text-slate-800">Tạo phiếu xử lý hàng hỏng</h3>
            </div>

            {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100 font-medium">{error}</div>}
            {success && <div className="bg-green-50 text-green-700 p-4 rounded-xl text-sm mb-6 border border-green-100 font-medium">{success}</div>}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">SKU</label>
                <select
                  required value={skuid} onChange={e => { setSkuid(e.target.value); setBinId(''); }}
                  className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all font-medium text-slate-700"
                >
                  <option value="">-- Chọn SKU --</option>
                  {options.skus.map(s => (
                    <option key={s.skuid} value={s.skuid}>{s.skucode} - {s.productName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Bin</label>
                <select
                  required value={binId} onChange={e => setBinId(e.target.value)}
                  disabled={!skuid}
                  className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all font-medium text-slate-700 disabled:opacity-50"
                >
                  <option value="">-- Chọn Bin có hàng --</option>
                  {filteredBins.map(b => (
                    <option key={b.binId + '-' + b.skuid} value={b.binId}>
                      {b.binCode} ({b.zoneName}) — Tồn: {b.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Số lượng thanh lý</label>
                <input
                  type="number" required min="1" value={quantity} onChange={e => setQuantity(e.target.value)}
                  className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all font-medium text-slate-700"
                  placeholder="VD: 5"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Lý do hỏng</label>
                <input
                  type="text" required value={reason} onChange={e => setReason(e.target.value)}
                  maxLength={500}
                  className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all font-medium text-slate-700"
                  placeholder="VD: Bao bì rách, móp méo..."
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                  Ảnh bằng chứng <span className="text-rose-600">(tối thiểu 2 ảnh, tối đa 6 ảnh)</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file" accept="image/*" multiple onChange={handleFileChange}
                  className="w-full mt-2 p-3.5 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl outline-none cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-rose-50 file:text-rose-700 file:font-semibold hover:file:bg-rose-100"
                />
                {photoPreviews.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 md:grid-cols-6 gap-3">
                    {photoPreviews.map((src, i) => (
                      <div key={i} className="relative group">
                        <img src={src} alt={`preview-${i}`} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                        <button type="button" onClick={() => removePhoto(i)}
                          className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition">
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit" disabled={submitting || photoFiles.length < 2}
                  className="w-full bg-rose-600 text-white font-bold h-[52px] rounded-xl hover:bg-rose-700 transition-all disabled:opacity-50 shadow-md shadow-rose-500/20 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <span className="material-symbols-outlined animate-spin">refresh</span>
                      {uploadingPhotos ? 'Đang upload ảnh lên S3...' : 'Đang tạo phiếu...'}
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">send</span>
                      GỬI PHIẾU XỬ LÝ
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 flex-1 flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-slate-500">history</span>
                <h3 className="text-lg font-bold text-slate-800">Lịch sử phiếu xử lý</h3>
              </div>
              <button onClick={fetchHistory} className="flex items-center gap-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors">
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã phiếu</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">SKU</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Bin</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">SL</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Lý do</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Ảnh</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                        <span className="material-symbols-outlined text-4xl mb-2 block opacity-50">inbox</span>
                        <p>Chưa có phiếu nào.</p>
                      </td>
                    </tr>
                  ) : (
                    history.map((item) => (
                      <tr key={item.writeOffId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 font-mono text-sm font-medium text-rose-600">{item.writeOffCode}</td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-800">{item.productName || 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{item.skucode}</p>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 font-medium">
                          {item.binCode} <span className="text-slate-400">({item.zoneName})</span>
                        </td>
                        <td className="px-6 py-4 text-center font-bold text-slate-700 text-lg">{item.quantity}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 max-w-xs truncate" title={item.reason}>
                          {item.reason || '—'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {item.photoUrls && item.photoUrls.length > 0 ? (
                            <div className="flex gap-1 justify-center">
                              {item.photoUrls.slice(0, 3).map((url, i) => (
                                <a key={i} href={url} target="_blank" rel="noreferrer">
                                  <img src={url} alt="" className="w-8 h-8 object-cover rounded border border-slate-200 hover:scale-150 transition" />
                                </a>
                              ))}
                              {item.photoUrls.length > 3 && (
                                <span className="text-xs text-slate-500 self-center">+{item.photoUrls.length - 3}</span>
                              )}
                            </div>
                          ) : <span className="text-slate-400 text-xs">—</span>}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColor(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500 font-medium">
                          {item.createdAt ? new Date(item.createdAt).toLocaleString('en-GB', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit'
                          }) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalCount > 0 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
                <p className="text-sm text-slate-500">
                  Hiển thị <span className="font-bold">{((page - 1) * pageSize) + 1}</span>–
                  <span className="font-bold">{Math.min(page * pageSize, totalCount)}</span> / <span className="font-bold">{totalCount}</span>
                </p>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)}
                    className="px-3 py-1 bg-white border border-slate-200 rounded-md text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition">
                    Previous
                  </button>
                  <button disabled={page * pageSize >= totalCount} onClick={() => setPage(page + 1)}
                    className="px-3 py-1 bg-white border border-slate-200 rounded-md text-sm font-medium hover:bg-slate-100 disabled:opacity-50 transition">
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default WriteOff;
