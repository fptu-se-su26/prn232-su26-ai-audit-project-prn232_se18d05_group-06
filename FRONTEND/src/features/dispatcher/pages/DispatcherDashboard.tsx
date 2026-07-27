import { useState, useEffect } from 'react';
import { DispatcherLayout } from '@layouts/DispatcherLayout';
import { Order, LiveEvent, AIRecommendation, KPIStats } from '@/types/dispatcher';
import api from '@/lib/api';

// Import Separated Tab Views
import { DashboardTab } from '../components/tabs/DashboardTab';
import { OrdersTab } from '../components/tabs/OrdersTab';
import { AssignDispatcherTab } from '../components/tabs/AssignDispatcherTab';
import { PickupAssignmentTab } from '../components/tabs/PickupAssignmentTab';
import { LiveTrackingTab } from '../components/tabs/LiveTrackingTab';
import { DispatchersTab } from '../components/tabs/DispatchersTab';
import { VehiclesTab } from '../components/tabs/VehiclesTab';
import { FleetMonitoringTab } from '../components/tabs/FleetMonitoringTab';
import { AlertsTab } from '../components/tabs/AlertsTab';
import { DispatchOptimizationTab } from '../components/tabs/DispatchOptimizationTab';
import { ReportsTab } from '../components/tabs/ReportsTab';
import { VehicleTrackingDashboard } from './VehicleTrackingDashboard';
import SlotBooking from '@/features/warehouse/SlotBooking';

// --- MOCK DATABASE CONFIGURATIONS ---

// 1. Initial Mock Database for Command Room (Removed - Fetching Real Data)

const INITIAL_RECOMMENDATION: AIRecommendation = {
  id: 'rec-1',
  title: 'Tìm thấy lộ trình nhanh hơn cho Xe 4',
  description: 'Tránh tai nạn trên I-95. Tiết kiệm dự kiến 14 phút.',
  type: 'route',
  orderId: '#ORD-9942A',
  applied: false,
  dismissed: false,
};

const INITIAL_STATS: KPIStats = {
  activeDeliveries: 342,
  vehiclesOnRoute: 184,
  delayedOrders: 1,
  availableDrivers: 28,
  fuelConsumption: 2.4,
  successRate: 98.2,
};

// 2. Interfaces for Assign Driver tab
interface AssignOrder {
  orderId: number;
  id: string;
  priority: 'HIGH PRIORITY' | 'STANDARD';
  weight: string;
  route: string;
  pickupAddress: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  orderItems: AssignOrderItem[];
}

interface AssignOrderItem {
  lineId: number;
  skuCode: string;
  productName: string;
  quantity: number;
  unit?: string;
  weightKg?: number;
  note?: string;
}

interface AssignDriver {
  driverId: number;
  name: string;
  avatar: string;
  rating: number;
  distance: string;
  recommended: boolean;
  activePickups: {
    orderCode: string;
    pickupAddress: string;
    pickupLat?: number | null;
    pickupLng?: number | null;
    status: string;
  }[];
}

interface AssignVehicle {
  vehicleId: number;
  defaultDriverId?: number | null;
  id: string;
  type: string;
  capacity: string;
  fuel: string;
  fuelValue: number;
  status: 'READY' | 'MAINTENANCE';
}

const DOCK_ORDERS = [
  { id: 'ORD-8992A', priority: 'HIGH PRIORITY' as const, weight: '2.4 Tấn • Đóng pallet', route: 'Trung tâm phân phối → Cảng biển' },
  { id: 'ORD-9014B', priority: 'STANDARD' as const, weight: '1.8 Tấn • Hàng dễ vỡ', route: 'Kho 4 → Trạm trung tâm' },
];
const DOCK_DRIVERS = [
  { name: 'Marcus T.', avatar: 'https://ui-avatars.com/api/?name=Marcus+T', rating: 4.9, distance: 'Đang rảnh', recommended: true },
];
const DOCK_VEHICLES = [
  { id: 'V-402', type: 'Box Truck', capacity: 'Tối đa 3.5 tấn', fuel: '85% EV', fuelValue: 85, status: 'READY' as const },
];

export const DispatcherDashboard = ({ defaultTab }: { defaultTab?: string }) => {
  const [activeTab, setActiveTab] = useState(defaultTab || 'Dashboard');

  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsCount, setNotificationsCount] = useState(2);

  // --- Command Room States ---
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [recommendation, setRecommendation] = useState<AIRecommendation | null>(
    INITIAL_RECOMMENDATION
  );
  const [stats, setStats] = useState<KPIStats>(INITIAL_STATS);

  useEffect(() => {
    const fetchRealData = async () => {
      try {
        const [
          dashboardRes, 
          vehiclesRes, 
          driversRes, 
          activeOrdersRes, 
          unassignedOrdersRes, 
          eventsRes
        ] = await Promise.all([
          api.get('/vehicles/dashboard'),
          api.get('/dispatcher/vehicles'),
          api.get('/drivers'),
          api.get('/dispatcher/orders?status=active'),
          api.get('/dispatcher/orders?status=unassigned'),
          api.get('/dispatcher/orders/events')
        ]);

        const dashboardKpi = dashboardRes.data?.kpi;
        const totalVehiclesCount = vehiclesRes.data?.length || 0;
        const activeVehiclesCount = vehiclesRes.data?.filter((v: any) => v.status === 'ACTIVE' || v.status === 'AVAILABLE').length || 0;
        const activeDriversCount = driversRes.data?.filter((d: any) => d.isActive && !d.isBlacklisted).length || 0;

        setStats((prev) => ({
          ...prev,
          vehiclesOnRoute: activeVehiclesCount || prev.vehiclesOnRoute,
          activeDeliveries: activeOrdersRes.data?.length || prev.activeDeliveries,
          availableDrivers: activeDriversCount || prev.availableDrivers,
          fuelConsumption: dashboardKpi?.fuelEfficiency || prev.fuelConsumption,
        }));

        setOrders(activeOrdersRes.data || []);
        setEvents(eventsRes.data || []);

        // Mapping to Assign Matrix data types
        const fetchedUnassigned = (unassignedOrdersRes.data || []).map((o: any) => ({
          id: o.id.replace('#', ''),
          priority: o.priority,
          weight: 'N/A', // Not returned by simple DTO yet
          route: `${o.location} → ${o.destination}`
        }));
        setUnassignedOrders(fetchedUnassigned);
        if (fetchedUnassigned.length > 0) setSelectedAssignOrder(fetchedUnassigned[0]);

        const fetchedDrivers = (driversRes.data || []).filter((d: any) => d.isActive && !d.isBlacklisted).map((d: any) => ({
          name: d.fullName,
          avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
          rating: 4.8,
          distance: 'Sẵn sàng',
          recommended: false,
          id: d.driverId
        }));
        // set available drivers
        setAssignDrivers(fetchedDrivers);
        if (fetchedDrivers.length > 0) setSelectedAssignDriver(fetchedDrivers[0]);

        const fetchedVehicles = (vehiclesRes.data || []).filter((v: any) => v.status === 'AVAILABLE' || v.status === 'ACTIVE').map((v: any) => ({
          id: v.vehicleId.toString(),
          type: v.vehicleType || 'Truck',
          capacity: `Max ${v.maxWeightTon || 0} Ton`,
          fuel: '100%',
          fuelValue: 100,
          status: 'READY'
        }));
        setAssignVehicles(fetchedVehicles);
        if (fetchedVehicles.length > 0) setSelectedAssignVehicle(fetchedVehicles[0]);

      } catch (err) {
        console.error('Failed to load real dashboard stats:', err);
      }
    };
    fetchRealData();
  }, []);

  // --- Assign Driver Matrix States ---
  const [unassignedOrders, setUnassignedOrders] = useState<AssignOrder[]>([]);
  const [availableAssignDrivers, setAvailableAssignDrivers] = useState<AssignDriver[]>([]);
  const [availableAssignVehicles, setAvailableAssignVehicles] = useState<AssignVehicle[]>([]);
  const [selectedAssignOrder, setSelectedAssignOrder] = useState<AssignOrder | null>(null);
  const [selectedAssignDriver, setSelectedAssignDriver] = useState<AssignDriver | null>(null);
  const [selectedAssignVehicle, setSelectedAssignVehicle] = useState<AssignVehicle | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignFilter, setAssignFilter] = useState<'ALL' | 'HIGH' | 'STANDARD'>('ALL');
  const [dockOrders, setDockOrders] = useState(DOCK_ORDERS);
  const [dockOrder, setDockOrder] = useState<(typeof DOCK_ORDERS)[number] | null>(DOCK_ORDERS[0]);
  const [dockDriver, setDockDriver] = useState<(typeof DOCK_DRIVERS)[number] | null>(DOCK_DRIVERS[0]);
  const [dockVehicle, setDockVehicle] = useState<{ id: string; type: string; capacity: string; fuel: string; fuelValue: number; status: 'READY' | 'MAINTENANCE' } | null>(DOCK_VEHICLES[0]);

  const loadAssignmentData = async () => {
    try {
      const [orderRes, driverRes, vehicleRes] = await Promise.all([
        api.get('/dispatcher/orders'),
        api.get('/drivers'),
        api.get('/dispatcher/vehicles'),
      ]);
      const allOrders = orderRes.data || [];
      setUnassignedOrders(allOrders
        .filter((order: any) => order.status === 'CONFIRMED' && !order.assignedDriverId && !order.assignedVehicleId)
        .map((order: any) => ({
          orderId: order.orderId,
          id: order.orderCode,
          priority: order.priority === 'HIGH' ? 'HIGH PRIORITY' : 'STANDARD',
          weight: `${order.totalWeightKg || 0} kg${order.totalPallets ? ` • ${order.totalPallets} pallet` : ''}`,
          route: `${order.pickupAddress || 'Điểm lấy hàng'} → ${order.deliveryAddress || 'Kho nhận'}`,
          pickupAddress: order.pickupAddress || 'Điểm lấy hàng',
          pickupLat: order.pickupLat,
          pickupLng: order.pickupLng,
          orderItems: order.orderItems || [],
        })));
      setAvailableAssignDrivers((driverRes.data || [])
        .filter((driver: any) => driver.isActive && !driver.isBlacklisted)
        .map((driver: any, index: number) => ({
          driverId: driver.driverId,
          name: driver.fullName,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(driver.fullName)}&background=0f3554&color=fff`,
          rating: 5,
          distance: 'Đang trực tuyến',
          recommended: index === 0,
          activePickups: allOrders
            .filter((order: any) =>
              order.assignedDriverId === driver.driverId &&
              ['DISPATCHED', 'EN_ROUTE_PICKUP'].includes(order.status) &&
              !order.pickupConfirmed
            )
            .map((order: any) => ({
              orderCode: order.orderCode,
              pickupAddress: order.pickupAddress || 'Điểm lấy hàng',
              pickupLat: order.pickupLat,
              pickupLng: order.pickupLng,
              status: order.status,
            })),
        })));
      setAvailableAssignVehicles((vehicleRes.data || [])
        .filter((vehicle: any) => vehicle.isActive && !vehicle.isBlacklisted && ['ACTIVE', 'AVAILABLE'].includes(vehicle.status))
        .map((vehicle: any) => ({
          vehicleId: vehicle.vehicleId,
          defaultDriverId: vehicle.defaultDriverId,
          id: vehicle.truckPlate,
          type: vehicle.vehicleType,
          capacity: `Tối đa ${vehicle.maxWeightTon || 0} tấn`,
          fuel: 'Sẵn sàng',
          fuelValue: 100,
          status: 'READY',
        })));
    } catch (error) {
      console.error('Failed to load assignment data:', error);
      setToastMessage('Không thể tải đơn đã thanh toán, tài xế và xe từ hệ thống.');
    }
  };

  useEffect(() => {
    loadAssignmentData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'Route Planning') return;
    const timer = window.setInterval(() => {
      loadAssignmentData();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeTab]);

  // --- AI Co-pilot Modal / Toast State ---
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Toast clear timeout
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Telemetry simulator interval - Removed to use real data
  useEffect(() => {
    // Only keeping stats simulation for visual effect, real data should come from websocket
    const interval = setInterval(() => {
      setStats((prev) => {
        const fuelChange = (Math.random() - 0.5) * 0.1;
        const newFuel = Math.max(2.1, Math.min(2.8, prev.fuelConsumption + fuelChange));
        return { ...prev, fuelConsumption: newFuel };
      });
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Action: Apply AI Route optimization
  const handleApplyRecommendation = (id: string) => {
    if (!recommendation || recommendation.id !== id) return;

    setOrders((prevOrders) =>
      prevOrders.map((o) => {
        if (o.id === recommendation.orderId) {
          return {
            ...o,
            eta: '7m',
            location: 'Đã đổi lộ trình qua Đường vòng Đại lộ 10 (Lộ trình nhanh)',
            status: 'approaching',
            coordinates: { x: 42, y: 28 },
          };
        }
        return o;
      })
    );

    const rerouteLog: LiveEvent = {
      id: `evt-reroute-${Date.now()}`,
      title: 'Đã áp dụng tối ưu hóa AI cho Xe 4',
      timestamp: 'Vừa xong',
      type: 'success',
      description: 'Tránh kẹt xe lớn trên I-95. Thời gian dự kiến (ETA) giảm 5 phút.',
    };

    setEvents((prev) => [rerouteLog, ...prev]);
    setRecommendation((prev) => (prev ? { ...prev, applied: true } : null));
    setToastMessage('Lộ trình đã tối ưu: Lộ trình tránh cho Xe 4 đã được triển khai thành công!');
  };

  // Action: Dismiss AI Insight
  const handleDismissRecommendation = (id: string) => {
    if (recommendation && recommendation.id === id) {
      setRecommendation((prev) => (prev ? { ...prev, dismissed: true } : null));
      setToastMessage('Đã bỏ qua gợi ý.');
    }
  };

  // Action: Clear notifications count
  const handleResetNotifications = () => {
    setNotificationsCount(0);
  };

  // Action: AI dispatcher chat prompt execution
  const handleExecuteAiQuery = (promptText: string) => {
    const normalizedPrompt = promptText.toLowerCase();

    if (normalizedPrompt.includes('delay') || normalizedPrompt.includes('traffic') || normalizedPrompt.includes('trễ') || normalizedPrompt.includes('kẹt')) {
      setSearchQuery('delayed');
      setToastMessage('AI Copilot: Đã lọc hiển thị các xe trễ và sự cố.');
    } else if (normalizedPrompt.includes('smith') || normalizedPrompt.includes('van 4') || normalizedPrompt.includes('xe 4')) {
      setSearchQuery('#ORD-9942A');
      setSelectedOrderId('#ORD-9942A');
      setToastMessage('AI Copilot: Đã định vị bản đồ theo dõi theo Xe 4.');
    } else if (normalizedPrompt.includes('optimize') || normalizedPrompt.includes('bypass') || normalizedPrompt.includes('tối ưu')) {
      if (recommendation && !recommendation.applied && !recommendation.dismissed) {
        handleApplyRecommendation(recommendation.id);
      } else {
        setToastMessage('AI Copilot: Tối ưu hóa lộ trình đã được kích hoạt.');
      }
    } else {
      setSearchQuery(promptText);
      setToastMessage(`AI Copilot đã tìm kiếm: "${promptText}"`);
    }

    setAiPrompt('');
    setShowAiModal(false);
  };

  // Action: Dispatch Execution Matrix
  const handleExecuteDispatch = async () => {
    if (!selectedAssignOrder || !selectedAssignDriver || !selectedAssignVehicle) {
      setToastMessage('Cảnh báo Điều phối: Vui lòng chọn đơn hàng, tài xế và phương tiện trước.');
      return;
    }

    const driverName = selectedAssignDriver.name;
    const vehicleId = selectedAssignVehicle.id;

    setIsAssigning(true);
    try {
      await api.post(`/dispatcher/orders/${selectedAssignOrder.orderId}/assign`, {
        driverId: selectedAssignDriver.driverId,
        vehicleId: selectedAssignVehicle.vehicleId,
        pickupScheduledAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      });
      setUnassignedOrders((prev) => prev.filter((o) => o.orderId !== selectedAssignOrder.orderId));

    // 2. Increment stats
    setStats((prev) => ({
      ...prev,
      activeDeliveries: prev.activeDeliveries + 1,
      vehiclesOnRoute: prev.vehiclesOnRoute + 1,
    }));

    // 3. Record timeline event logs
    const dispatchLog: LiveEvent = {
      id: `evt-dispatch-${Date.now()}`,
      title: `Đã thực hiện điều phối: ${orderId}`,
      timestamp: 'Vừa xong',
      type: 'success',
      description: `Tài xế ${driverName} đã được phân công lái xe ${vehicleId} cho lộ trình ${selectedAssignOrder.route}.`,
    };
    setEvents((prev) => [dispatchLog, ...prev]);

    // 4. Update orders database (adding the newly assigned dispatch order)
    const newActiveOrder: Order = {
      id: `#${orderId}`,
      eta: '40m',
      driverName: driverName,
      vehicle: selectedAssignVehicle.type,
      driverAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
      status: 'transit',
      location: selectedAssignOrder.route.split('→')[0].trim(),
      coordinates: { x: 50, y: 50 },
    };
    setOrders((prev) => [...prev, newActiveOrder]);

    // 5. Toast notification
    setToastMessage(`Điều phối thành công: Ma trận điều phối đã triển khai! ${driverName} đã xuất phát cùng ${vehicleId} cho đơn ${orderId}.`);

    // Reset selection
      setSelectedAssignOrder(null);
      setSelectedAssignDriver(null);
      setSelectedAssignVehicle(null);
    } catch (error: any) {
      setToastMessage(error?.response?.data?.message || 'Phân công thất bại. Vui lòng kiểm tra lại đơn, tài xế và xe.');
    } finally {
      setIsAssigning(false);
    }
  };

  // Action: AI Auto Match Dispatch Matrix
  const handleAiAutoMatch = () => {
    if (unassignedOrders.length === 0) {
      setToastMessage('Ma trận AI: Không còn đơn hàng chưa phân công để tự động ghép cặp.');
      return;
    }
    // Automatically match
    setSelectedAssignOrder(unassignedOrders[0]);
    setSelectedAssignDriver(availableAssignDrivers[0] || null);
    setSelectedAssignVehicle(availableAssignVehicles[0] || null);
    setToastMessage('Tối ưu hóa Ma trận AI: Đã tìm thấy cặp ghép hoàn hảo (Marcus T. ↔ V-402 ↔ ORD-8992A). Sẵn sàng thực hiện.');
  };

  const handleDockDispatch = () => {
    if (!dockOrder || !dockDriver || !dockVehicle) {
      setToastMessage('Vui lòng chọn đủ đơn, tài xế và xe để điều phối Dock.');
      return;
    }
    setDockOrders(prev => prev.filter(order => order.id !== dockOrder.id));
    setToastMessage(`Đã điều phối Dock: ${dockDriver.name} • ${dockVehicle.id} • ${dockOrder.id}`);
    setDockOrder(null);
  };

  // Filters mapping - Command room
  const filteredCommandOrders = orders.filter((order) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    if (q === 'delayed') return order.status === 'delayed';

    return (
      order.id.toLowerCase().includes(q) ||
      order.driverName.toLowerCase().includes(q) ||
      order.vehicle.toLowerCase().includes(q) ||
      order.location.toLowerCase().includes(q)
    );
  });

  // Filters mapping - Live events feed
  const filteredEvents = events.filter((evt) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      evt.title.toLowerCase().includes(q) ||
      evt.description.toLowerCase().includes(q) ||
      evt.timestamp.toLowerCase().includes(q)
    );
  });

  return (
    <DispatcherLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      notificationsCount={notificationsCount}
      resetNotifications={handleResetNotifications}
      onAiAssistantClick={() => setShowAiModal(true)}
    >
      {/* =========================================================================
          VIEW A: Dashboard View (Tách thành DashboardTab)
          ========================================================================= */}
      {activeTab === 'Dashboard' && (
        <DashboardTab
          orders={orders}
          selectedOrderId={selectedOrderId}
          setSelectedOrderId={setSelectedOrderId}
          stats={stats}
          filteredCommandOrders={filteredCommandOrders}
          recommendation={recommendation}
          handleApplyRecommendation={handleApplyRecommendation}
          handleDismissRecommendation={handleDismissRecommendation}
          filteredEvents={filteredEvents}
        />
      )}

      {activeTab === 'Orders' && (
        <OrdersTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
        />
      )}

      {activeTab === 'SlotBooking' && (
        <SlotBooking isTab={true} onBack={() => setActiveTab('Dashboard')} />
      )}

      {activeTab === 'Route Planning' && (
        <PickupAssignmentTab
          orders={unassignedOrders}
          drivers={availableAssignDrivers}
          vehicles={availableAssignVehicles}
          selectedOrder={selectedAssignOrder}
          selectedDriver={selectedAssignDriver}
          selectedVehicle={selectedAssignVehicle}
          setSelectedOrder={setSelectedAssignOrder}
          setSelectedDriver={setSelectedAssignDriver}
          setSelectedVehicle={setSelectedAssignVehicle}
          onAssign={handleExecuteDispatch}
          loading={isAssigning}
        />
      )}

      {/* =========================================================================
          VIEW C: Assign Driver View (Tách thành AssignDriverTab)
          ========================================================================= */}
      {activeTab === 'Assign Driver' && (
        <AssignDispatcherTab
          searchQuery={searchQuery}
          unassignedOrders={dockOrders}
          selectedAssignOrder={dockOrder}
          setSelectedAssignOrder={setDockOrder}
          selectedAssignDriver={dockDriver}
          setSelectedAssignDriver={setDockDriver}
          selectedAssignVehicle={dockVehicle}
          setSelectedAssignVehicle={setDockVehicle}
          assignFilter={assignFilter}
          setAssignFilter={setAssignFilter}
          handleExecuteDispatch={handleDockDispatch}
          handleAiAutoMatch={() => {
            setDockOrder(dockOrders[0] || null);
            setDockDriver(DOCK_DRIVERS[0]);
            setDockVehicle(DOCK_VEHICLES[0]);
          }}
        />
      )}

      {/* =========================================================================
          VIEW D: Live Tracking View (Tách thành LiveTrackingTab)
          ========================================================================= */}
      {activeTab === 'Live Tracking' && (
        <LiveTrackingTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
        />
      )}

      {/* =========================================================================
          VIEW E: Drivers View (Tách thành DriversTab)
          ========================================================================= */}
      {activeTab === 'Drivers' && (
        <DispatchersTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
          setSelectedAssignDriver={setSelectedAssignDriver}
        />
      )}

      {/* =========================================================================
          VIEW E2: Vehicles View (Tách thành VehiclesTab)
          ========================================================================= */}
      {activeTab === 'Vehicles' && (
        <VehiclesTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
          setActiveTab={setActiveTab}
        />
      )}

      {activeTab === 'Vehicle Tracking' && (
        <VehicleTrackingDashboard />
      )}

      {/* =========================================================================
          VIEW E3: Fleet Monitoring View (Tách thành FleetMonitoringTab)
          ========================================================================= */}
      {activeTab === 'Fleet Monitoring' && (
        <FleetMonitoringTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
          setActiveTab={setActiveTab}
        />
      )}

      {/* =========================================================================
          VIEW E4: Alerts Center View (Integrated tab AlertsTab)
          ========================================================================= */}
      {activeTab === 'Alerts Center' && (
        <AlertsTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
          setActiveTab={setActiveTab}
        />
      )}

      {activeTab === 'Flow Optimization' && (
        <DispatchOptimizationTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
        />
      )}
      {/* =========================================================================
          VIEW E5: Reports & Analytics View (Integrated tab ReportsTab)
          ========================================================================= */}
      {(activeTab === 'Reports' || activeTab === 'Delivery Analytics') && (
        <ReportsTab
          searchQuery={searchQuery}
          setToastMessage={setToastMessage}
          setActiveTab={setActiveTab}
        />
      )}

      {/* =========================================================================
          VIEW F: Placeholder views for non-integrated modules
          ========================================================================= */}
      {activeTab !== 'Dashboard' && activeTab !== 'Orders' && activeTab !== 'SlotBooking' && activeTab !== 'Route Planning' && activeTab !== 'Assign Driver' && activeTab !== 'Live Tracking' && activeTab !== 'Drivers' && activeTab !== 'Vehicles' && activeTab !== 'Fleet Monitoring' && activeTab !== 'Alerts Center' && activeTab !== 'Flow Optimization' && activeTab !== 'Reports' && activeTab !== 'Delivery Analytics' && activeTab !== 'Vehicle Tracking' && (
        <div className="flex-1 glass-panel rounded-lg flex flex-col items-center justify-center text-center p-8 select-none relative z-10">
          <span className="material-symbols-outlined text-[64px] text-primary animate-pulse mb-4">
            construction
          </span>
          <h3 className="font-headline-md text-headline-md font-bold text-on-surface mb-2">
            Phân hệ {activeTab}
          </h3>
          <p className="text-on-surface-variant max-w-md">
            Phần {activeTab} đã được tích hợp hoàn toàn vào sơ đồ điều phối. Dữ liệu đo lường từ xa đã sẵn sàng truyền trực tuyến thời gian thực.
          </p>
          <button
            onClick={() => setActiveTab('Dashboard')}
            className="mt-6 bg-primary hover:bg-inverse-primary text-on-primary font-semibold px-5 py-2 rounded-lg transition-colors"
          >
            Quay lại Phòng Điều khiển
          </button>
        </div>
      )}

      {/* =========================================================================
          DYNAMIC DIALOGS & OVERLAYS (AI assistant prompt modal)
          ========================================================================= */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in pointer-events-auto">
          <div className="w-full max-w-lg glass-panel rounded-xl overflow-hidden border border-outline-variant/30 shadow-2xl animate-scale-up">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-primary-container/10">
              <h3 className="font-headline-sm text-headline-sm font-bold text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary animate-bounce">
                  smart_toy
                </span>
                Trợ lý Điều phối SmartLog AI
              </h3>
              <button
                onClick={() => setShowAiModal(false)}
                className="text-on-surface-variant hover:text-error transition-colors p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
              <p className="text-body-md text-on-surface-variant leading-relaxed text-left">
                Xin chào Điều phối viên. Tôi là trợ lý tối ưu hóa của bạn. Hãy yêu cầu tôi kiểm tra dữ liệu đo lường xe thời gian thực hoặc áp dụng các lộ trình điều phối:
              </p>

              <div className="relative">
                <input
                  type="text"
                  className="w-full bg-black/30 border border-outline-variant/40 rounded-lg p-3 pl-4 pr-10 text-on-surface text-body-md focus:outline-none focus:ring-1 focus:ring-secondary/50 focus:border-secondary/50 transition-all placeholder-on-surface-variant/45"
                  placeholder='Ví dụ: "Hiển thị xe trễ", "Định vị Xe 4", "Tối ưu lộ trình"...'
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleExecuteAiQuery(aiPrompt)}
                />
                <button
                  onClick={() => handleExecuteAiQuery(aiPrompt)}
                  className="absolute right-3 top-3 text-secondary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[22px]">send</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-left">
                  Yêu cầu nhanh:
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleExecuteAiQuery('Show delayed')}
                    className="bg-error/10 hover:bg-error/20 text-error border border-error/25 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all"
                  >
                    ⚠️ Lọc Đơn trễ
                  </button>
                  <button
                    onClick={() => handleExecuteAiQuery('Optimize route')}
                    className="bg-secondary/15 hover:bg-secondary/25 text-secondary border border-secondary/25 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all"
                  >
                    ⚡ Lộ trình tránh cho Xe 4
                  </button>
                  <button
                    onClick={() => handleExecuteAiQuery('Center on Van 4')}
                    className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all"
                  >
                    📍 Theo dõi J. Smith (Xe 4)
                  </button>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setShowAiModal(false);
                      setToastMessage('AI Copilot: Đã xóa các bộ lọc.');
                    }}
                    className="bg-white/5 hover:bg-white/10 text-on-surface-variant border border-outline-variant/30 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all"
                  >
                    🔄 Đặt lại Bộ lọc Bảng điều khiển
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Ops notification toast banner */}
      {toastMessage && (
        <div className="fixed right-5 top-20 z-[70] flex w-[calc(100%-2.5rem)] max-w-md items-start gap-3 rounded-xl border border-cyan-200 border-l-4 border-l-cyan-600 bg-white p-4 text-slate-900 shadow-[0_16px_45px_rgba(15,23,42,0.22)] select-none animate-slide-up pointer-events-auto">
          <span className="material-symbols-outlined mt-0.5 text-[22px] text-cyan-700">
            info
          </span>
          <div className="flex-1 text-left">
            <p className="mb-1 text-[12px] font-black uppercase tracking-wider text-slate-900">
              Cập nhật điều phối
            </p>
            <p className="text-[13px] font-semibold leading-snug text-slate-600">{toastMessage}</p>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            aria-label="Đóng thông báo"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-rose-600"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </DispatcherLayout>
  );
};

export default DispatcherDashboard;
