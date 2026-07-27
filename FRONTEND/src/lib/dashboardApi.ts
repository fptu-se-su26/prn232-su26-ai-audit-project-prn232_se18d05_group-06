import api from './api';

// Types for /api/dashboard/warehouse-overview
export type WarehouseOverviewKpi = {
  totalProducts: number;
  overstockItems: number;
  lowStockItems: number;
  outOfStockItems: number;
  expiringSoonItems: number;
  activeLots: number;
  activeDocks: number;
  todayActiveBookings: number;
};

export type WarehouseOverviewLayoutObject = {
  objectId: number;
  mapId: number;
  objectType: string; // ZONE | SHELF | BIN | DOCK | AISLE | WALL | GATE | LABEL
  refType: string | null;
  refId: number | null;
  label: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  rotationDeg: number;
  fillColor: string | null;
  strokeColor: string | null;
  zIndex: number;
  isLocked: boolean;
  isActive: boolean;
  runtimeStatus: string | null;
};

export type WarehouseOverviewLayout = {
  mapId: number;
  canvasWidth: number;
  canvasHeight: number;
  mapName: string | null;
  objects: WarehouseOverviewLayoutObject[];
  totalBins: number;
  occupiedBins: number;
};

export type WarehouseOverviewRecentItem = {
  id: number;
  code: string;
  status: string | null;
  customerName: string | null;
  timestamp: string | null;
  lineCount: number;
};

export type WarehouseOverviewBookingItem = {
  bookingId: number;
  bookingCode: string;
  bookingType: string;
  truckPlate: string | null;
  driverName: string | null;
  customerName: string | null;
  dockCode: string | null;
  status: string | null;
  scheduledDate: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  checkInAt: string | null;
  checkOutAt: string | null;
};

export type WarehouseOverviewDock = {
  dockId: number;
  dockCode: string;
  dockName: string | null;
  status: string | null;
  currentBookingCode: string | null;
  currentTruckPlate: string | null;
};

export type WarehouseOverviewAlert = {
  id: number;
  type: string; // EXPIRING_SOON | OVERSTAY
  severity: string; // CRITICAL | WARNING | INFO
  title: string;
  detail: string | null;
  timestamp: string | null;
};

export type WarehouseOverview = {
  kpi: WarehouseOverviewKpi;
  layout: WarehouseOverviewLayout;
  recentInbound: WarehouseOverviewRecentItem[];
  recentOutbound: WarehouseOverviewRecentItem[];
  recentBookings: WarehouseOverviewBookingItem[];
  docks: WarehouseOverviewDock[];
  expiringBatches: WarehouseOverviewAlert[];
  overstayAlerts: WarehouseOverviewAlert[];
  generatedAt: string;
};

export const getWarehouseOverview = async (
  warehouseId?: number,
): Promise<WarehouseOverview> => {
  const qs = warehouseId ? `?warehouseId=${warehouseId}` : '';
  const res = await api.get<WarehouseOverview>(`/dashboard/warehouse-overview${qs}`);
  return res.data;
};