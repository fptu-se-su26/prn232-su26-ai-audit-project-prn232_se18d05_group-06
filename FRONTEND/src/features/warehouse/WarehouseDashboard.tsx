import { useEffect, useState } from 'react';
import { LayoutDashboard, Truck } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import WarehouseHeader from '../../components/WarehouseHeader';
import FloatingActionButton from '../../components/FloatingActionButton';
import OverviewTab from './OverviewTab';
import VehicleDashboard from './VehicleDashboard';
import api from '../../lib/api';

type WarehouseOption = {
  warehouseId: number;
  warehouseName: string;
  warehouseCode: string;
};

const WarehouseDashboard = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'vehicle'>('overview');
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | undefined>();

  useEffect(() => {
    let cancelled = false;
    api
      .get<WarehouseOption[]>('/admin/warehouses')
      .then((res) => {
        if (cancelled) return;
        setWarehouses(res.data);
        if (res.data.length > 0) setSelectedWarehouseId(res.data[0].warehouseId);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased overflow-hidden">
      <Sidebar />

      <main className="ml-[280px] flex-1 h-screen overflow-y-auto custom-scrollbar flex flex-col animate-fade-in-up">
        <WarehouseHeader
          title="Warehouse Dashboard"
          subtitle="Welcome to the SmartLog AI Warehouse Management System."
          rightContent={
            warehouses.length > 0 && (
              <select
                value={selectedWarehouseId ?? ''}
                onChange={(e) => setSelectedWarehouseId(Number(e.target.value))}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {warehouses.map((w) => (
                  <option key={w.warehouseId} value={w.warehouseId}>
                    {w.warehouseCode} - {w.warehouseName}
                  </option>
                ))}
              </select>
            )
          }
        />

        <div className="p-8 pt-24 flex-1 flex flex-col">
          <div className="mb-6 border-b border-gray-200">
            <nav className="flex space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex items-center gap-2 whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'overview'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <LayoutDashboard size={18} />
                Tổng quan
              </button>
              <button
                onClick={() => setActiveTab('vehicle')}
                className={`flex items-center gap-2 whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'vehicle'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Truck size={18} />
                Trạng thái xe
              </button>
            </nav>
          </div>

          <div className="flex-1">
            {activeTab === 'overview' && <OverviewTab warehouseId={selectedWarehouseId} />}
            {activeTab === 'vehicle' && <VehicleDashboard />}
          </div>
        </div>
      </main>

      <FloatingActionButton />
    </div>
  );
};

export default WarehouseDashboard;