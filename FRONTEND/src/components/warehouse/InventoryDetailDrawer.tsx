import { useState } from 'react';
import { useSkuStockSummary } from '../../hooks/useInventory';
import { useStockLedgerBySku } from '../../hooks/useStockLedgerBySku';
import {
  TXN_TYPE_LABELS,
  TXN_TYPE_COLORS,
} from '../../lib/stockLedgerApi';

type Props = {
  skuid: number | null;
  onClose: () => void;
};

const COLOR_BG: Record<string, string> = {
  emerald: 'bg-emerald-100 text-emerald-700',
  rose: 'bg-rose-100 text-rose-700',
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-700',
  slate: 'bg-slate-100 text-slate-700',
  violet: 'bg-violet-100 text-violet-700',
  cyan: 'bg-cyan-100 text-cyan-700',
};

const formatDate = (value: string | null) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const InventoryDetailDrawer: React.FC<Props> = ({ skuid, onClose }) => {
  const [tab, setTab] = useState<'breakdown' | 'history'>('breakdown');
  const { data, loading } = useSkuStockSummary(skuid);
  const ledger = useStockLedgerBySku(skuid);

  const open = skuid != null;

  return (
    <aside
      className={`fixed top-0 right-0 z-50 h-full w-[520px] bg-[#f7f9fb] shadow-2xl border-l border-slate-200 overflow-y-auto transition-transform duration-500 ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/30 bg-[#f7f9fb] px-8 py-6">
        <div>
          <h2 className="text-xl font-semibold">{data?.productName ?? 'Chi tiết sản phẩm'}</h2>
          <p className="text-sm text-slate-500">{data?.skucode ?? '—'}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-2 text-slate-600 hover:bg-slate-100 transition"
          aria-label="Đóng"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      <div className="p-8 space-y-6 animate-fade-in-up">
        {loading && (
          <div className="text-sm text-slate-500">Đang tải chi tiết...</div>
        )}

        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-slate-200 bg-white p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Tổng tồn</p>
                <p className="mt-3 text-3xl font-black text-[#111827]">{data.totalQuantity.toLocaleString('en-US')}</p>
                <p className="text-xs text-slate-500">SKU</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Vị trí chứa</p>
                <p className="mt-3 text-3xl font-black text-[#111827]">{data.binsOccupied}</p>
                <p className="text-xs text-slate-500">bins</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Lô sắp hết hạn</p>
                <p className="mt-3 text-3xl font-black text-[#111827]">{data.expiringBatches}</p>
                <p className="text-xs text-slate-500">trong 30 ngày</p>
              </div>
            </div>

            <div className="flex gap-2 border-b border-slate-200/60">
              <button
                type="button"
                onClick={() => setTab('breakdown')}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  tab === 'breakdown'
                    ? 'border-b-2 border-[#2563eb] text-[#2563eb]'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Phân bổ vị trí
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  tab === 'history'
                    ? 'border-b-2 border-[#2563eb] text-[#2563eb]'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Lịch sử tồn
              </button>
            </div>

            {tab === 'breakdown' ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Bin</th>
                      <th className="px-4 py-3">Zone / Kho</th>
                      <th className="px-4 py-3">SL</th>
                      <th className="px-4 py-3">Batch</th>
                      <th className="px-4 py-3">Nhập</th>
                      <th className="px-4 py-3">Hạn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.binBreakdown.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                          SKU này hiện chưa có lô tồn nào.
                        </td>
                      </tr>
                    )}
                    {data.binBreakdown.map((b) => (
                      <tr key={b.binId} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">{b.binCode}</td>
                        <td className="px-4 py-3 text-slate-700">
                          <div>{b.zoneName ?? '—'}</div>
                          <div className="text-xs text-slate-500">{b.warehouseName}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold">{b.quantity.toLocaleString('en-US')}</td>
                        <td className="px-4 py-3 text-slate-600">{b.batchNo ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(b.inboundDate)}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(b.expiryDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {ledger.loading && (
                  <div className="px-4 py-6 text-center text-sm text-slate-500">Đang tải lịch sử...</div>
                )}
                {!ledger.loading && ledger.items.length === 0 && (
                  <div className="px-4 py-6 text-center text-sm text-slate-500">
                    Chưa có biến động tồn kho cho SKU này.
                  </div>
                )}
                {!ledger.loading && ledger.items.length > 0 && (
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Thời gian</th>
                        <th className="px-4 py-3">Loại</th>
                        <th className="px-4 py-3">SL</th>
                        <th className="px-4 py-3">Sau GD</th>
                        <th className="px-4 py-3">Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ledger.items.slice(0, 30).map((it) => {
                        const color = TXN_TYPE_COLORS[it.txnType] ?? 'slate';
                        const cls = COLOR_BG[color] ?? 'bg-slate-100 text-slate-700';
                        return (
                          <tr key={it.ledgerId} className="hover:bg-slate-50">
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {it.createdAt ? new Date(it.createdAt).toLocaleString('vi-VN') : '-'}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>
                                {TXN_TYPE_LABELS[it.txnType] ?? it.txnType}
                              </span>
                            </td>
                            <td className={`px-4 py-3 font-semibold ${it.qty >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {it.qty > 0 ? `+${it.qty}` : it.qty}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{it.qtyAfter}</td>
                            <td className="px-4 py-3 text-xs text-slate-500">{it.note ?? '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};

export default InventoryDetailDrawer;
