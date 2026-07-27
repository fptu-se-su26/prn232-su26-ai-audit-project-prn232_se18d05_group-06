import type { InventoryKpiSummary } from '../../lib/inventoryApi';

type Props = {
  data: InventoryKpiSummary | null;
  loading?: boolean;
};

type CardSpec = {
  key: keyof InventoryKpiSummary;
  label: string;
  icon: string;
  accent: string;
  ring: string;
  soft: string;
  hint: string;
};

const cards: CardSpec[] = [
  {
    key: 'totalProducts',
    label: 'Tổng sản phẩm',
    icon: 'inventory_2',
    accent: 'bg-sky-500',
    ring: 'bg-sky-50 text-sky-700',
    soft: 'text-sky-700',
    hint: 'SKU đang hoạt động',
  },
  {
    key: 'overstockItems',
    label: 'Tồn đọng',
    icon: 'warehouse',
    accent: 'bg-cyan-400',
    ring: 'bg-cyan-50 text-cyan-700',
    soft: 'text-cyan-700',
    hint: 'Vượt ngưỡng an toàn ≥ 1.5x',
  },
  {
    key: 'lowStockItems',
    label: 'Sắp hết',
    icon: 'warning',
    accent: 'bg-rose-500',
    ring: 'bg-rose-50 text-rose-700',
    soft: 'text-rose-700',
    hint: 'Dưới ngưỡng an toàn',
  },
  {
    key: 'expiringSoonItems',
    label: 'Sắp hết hạn',
    icon: 'event_busy',
    accent: 'bg-slate-900',
    ring: 'bg-slate-100 text-slate-900',
    soft: 'text-slate-900',
    hint: 'Trong 30 ngày tới',
  },
];

const fmt = (n: number | undefined) => (n ?? 0).toLocaleString('en-US');

const InventoryKpiCards: React.FC<Props> = ({ data, loading }) => {
  return (
    <div className="grid gap-6 xl:grid-cols-4">
      {cards.map((card) => {
        const value = data ? data[card.key] : 0;
        return (
          <div
            key={card.key}
            className="relative overflow-hidden rounded-[30px] border border-slate-200/70 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md duration-300"
          >
            <div className={`absolute top-6 left-0 h-20 w-2 rounded-r-full ${card.accent}`} />
            <div className="p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className={`rounded-2xl p-3 shadow-sm ${card.ring}`}>
                  <span className="material-symbols-outlined">{card.icon}</span>
                </span>
              </div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500">{card.label}</p>
              <p className={`mt-4 text-4xl font-black ${loading ? 'opacity-50' : ''}`}>{fmt(value)}</p>
              <p className={`mt-2 text-xs ${card.soft}`}>{card.hint}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default InventoryKpiCards;
