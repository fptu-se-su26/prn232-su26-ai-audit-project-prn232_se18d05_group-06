import type { InventoryStatus } from '../../lib/inventoryApi';
import { INVENTORY_STATUS_LABELS, INVENTORY_STATUS_VARIANTS } from '../../lib/inventoryApi';

type Props = {
  status: InventoryStatus;
};

const InventoryStatusBadge: React.FC<Props> = ({ status }) => {
  const label = INVENTORY_STATUS_LABELS[status] ?? status;
  const variant = INVENTORY_STATUS_VARIANTS[status] ?? 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${variant}`}>
      {label}
    </span>
  );
};

export default InventoryStatusBadge;
