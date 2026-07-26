import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertCircle,
  Check,
  ClipboardList,
  Clock3,
  Loader2,
  Lock,
  MapPin,
  PackageCheck,
  PackageSearch,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import api from '../../lib/api';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const pickupIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const deliveryIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const truckIcon = L.divIcon({
  className: 'leaflet-tracking-truck',
  html: `<div style="background:#2563eb;color:#fff;width:42px;height:42px;border-radius:9999px;display:grid;place-items:center;border:3px solid #fff;box-shadow:0 6px 14px rgba(15,23,42,.35);font-weight:900">T</div>`,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

type TrackingStep = {
  step: number;
  code: string;
  title: string;
  description: string;
  time: string | null;
  isCompleted: boolean;
  isCurrent: boolean;
};

type TrackingResponse = {
  orderId: number;
  orderCode: string;
  serviceType: string;
  currentStatus: string;
  currentDisplayStatus: string;
  isCancelled: boolean;
  timeline: TrackingStep[];
};

type CustomerOrderSummary = {
  orderId: number;
  orderCode: string;
  serviceType: string;
  currentStatus: string;
  currentDisplayStatus: string;
  pickupAddress: string | null;
  deliveryAddress: string | null;
  createdAt: string | null;
  deliveredAt: string | null;
  finalCost: number | null;
};

type MapCheckpoint = {
  title: string;
  percent: number;
  isCompleted: boolean;
  isCurrent: boolean;
};

const statusTone = {
  active: 'border-blue-200 bg-blue-50 text-blue-700',
  done: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  muted: 'border-slate-200 bg-slate-50 text-slate-600',
  danger: 'border-red-200 bg-red-50 text-red-700',
};

const formatDateTime = (value?: string | null) => {
  if (!value) return 'Chưa cập nhật';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Chưa cập nhật';

  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsed);
};

const formatMoney = (value?: number | null) => {
  if (value == null) return '--';

  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
};

const getStepIcon = (step: TrackingStep) => {
  if (step.isCompleted) return Check;
  if (step.isCurrent) return Truck;
  return Clock3;
};

const getStepTone = (step: TrackingStep, isCancelled: boolean) => {
  if (isCancelled && step.isCurrent) return statusTone.danger;
  if (step.isCurrent) return statusTone.active;
  if (step.isCompleted) return statusTone.done;
  return statusTone.muted;
};

const isCustomerSession = () => {
  const rawUser = localStorage.getItem('user');
  if (!rawUser) return false;

  try {
    const user = JSON.parse(rawUser);
    return String(user?.role ?? '').trim().toUpperCase() === 'CUSTOMER';
  } catch {
    return false;
  }
};

const OrderTracking: React.FC = () => {
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [tracking, setTracking] = useState<TrackingResponse | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const completedCount = useMemo(
    () => tracking?.timeline.filter((item) => item.isCompleted).length ?? 0,
    [tracking],
  );

  const progressPercent = useMemo(() => {
    if (!tracking?.timeline.length) return 0;
    return Math.round((completedCount / tracking.timeline.length) * 100);
  }, [completedCount, tracking]);

  const currentStep = useMemo(
    () => tracking?.timeline.find((item) => item.isCurrent) ?? tracking?.timeline.find((item) => item.isCompleted),
    [tracking],
  );

  const nextStep = useMemo(
    () => tracking?.timeline.find((item) => !item.isCompleted) ?? null,
    [tracking],
  );

  const lastUpdatedAt = useMemo(() => {
    const completed = tracking?.timeline
      .filter((item) => item.isCompleted && item.time)
      .sort((a, b) => new Date(b.time ?? '').getTime() - new Date(a.time ?? '').getTime());

    return completed?.[0]?.time ?? currentStep?.time ?? null;
  }, [currentStep, tracking]);

  const routeProgressPercent = useMemo(() => {
    if (!tracking?.timeline.length) return 0;
    if (tracking.currentStatus === 'DELIVERED') return 100;
    if (tracking.currentStatus === 'CANCELLED') return progressPercent;

    const currentIndex = tracking.timeline.findIndex((item) => item.isCurrent);
    const lastCompletedIndex = tracking.timeline.reduce((latest, item, index) => item.isCompleted ? index : latest, -1);
    const activeIndex = currentIndex >= 0 ? currentIndex : Math.max(0, lastCompletedIndex);
    const denominator = Math.max(1, tracking.timeline.length - 1);

    return Math.round((activeIndex / denominator) * 100);
  }, [progressPercent, tracking]);

  const mapCheckpoints = useMemo<MapCheckpoint[]>(() => {
    if (!tracking?.timeline.length) return [];

    const denominator = Math.max(1, tracking.timeline.length - 1);
    return tracking.timeline.map((step, index) => ({
      title: step.title,
      percent: Math.min(100, Math.max(0, Math.round((index / denominator) * 100))),
      isCompleted: step.isCompleted,
      isCurrent: step.isCurrent,
    }));
  }, [tracking]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.orderId === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const filteredOrders = useMemo(() => {
    const keyword = filter.trim().toLowerCase();
    if (!keyword) return orders;

    return orders.filter((order) =>
      [order.orderCode, order.serviceType, order.currentDisplayStatus, order.pickupAddress, order.deliveryAddress]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword)),
    );
  }, [filter, orders]);

  const loadTracking = async (orderId: number) => {
    setTrackingLoading(true);
    setError(null);
    setSelectedOrderId(orderId);

    try {
      const response = await api.get<TrackingResponse>(`/customer/orders/${orderId}/tracking`);
      setTracking(response.data);
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 401) {
        setError('Bạn cần đăng nhập tài khoản khách hàng để xem danh sách đơn.');
      } else if (status === 403) {
        setError('Đơn hàng này không thuộc tài khoản khách hàng đang đăng nhập.');
      } else if (status === 404) {
        setError('Không tìm thấy đơn hàng. Vui lòng chọn đơn khác.');
      } else {
        setError(err.response?.data?.message || 'Không thể tải dữ liệu theo dõi đơn hàng.');
      }
      setTracking(null);
    } finally {
      setTrackingLoading(false);
    }
  };

  const loadOrders = async () => {
    if (!isCustomerSession()) {
      setOrders([]);
      setTracking(null);
      setSelectedOrderId(null);
      setError('Trang theo dõi đơn hàng chỉ dùng cho tài khoản CUSTOMER. Vui lòng đăng xuất và đăng nhập bằng cust.abcfood / Customer@123 để test.');
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    setError(null);

    try {
      const response = await api.get<CustomerOrderSummary[]>('/customer/orders', { params: { paidOnly: true } });
      setOrders(response.data);

      if (response.data.length > 0) {
        await loadTracking(response.data[0].orderId);
      } else {
        setSelectedOrderId(null);
        setTracking(null);
      }
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 401) {
        setError('Bạn cần đăng nhập tài khoản khách hàng để xem danh sách đơn.');
      } else if (status === 403) {
        setError('Tài khoản hiện tại chưa được liên kết với hồ sơ khách hàng.');
      } else {
        setError(err.response?.data?.message || 'Không thể tải danh sách đơn hàng.');
      }
      setOrders([]);
      setTracking(null);
      setSelectedOrderId(null);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <div className="light-surface min-h-screen bg-[#f6f8fb] font-sans text-slate-950">
      <Header scrollY={100} />

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold uppercase text-blue-700">
                <PackageSearch size={16} />
                Theo dõi đơn hàng
              </span>
              <button
                onClick={loadOrders}
                disabled={ordersLoading || trackingLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw size={15} className={ordersLoading ? 'animate-spin' : ''} />
                Làm mới
              </button>
            </div>

            <h1 className="max-w-3xl text-3xl font-black leading-tight text-slate-950 sm:text-4xl">
              Chọn đơn hàng để theo dõi hành trình
            </h1>
            <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-slate-600">
              Chỉ hiển thị các đơn đã hoàn tất thanh toán qua PayOS và đang trong quá trình xử lý logistics. Bấm vào một đơn để xem timeline xử lý chi tiết trên bản đồ.
            </p>

            <label className="relative mt-8 flex min-h-[52px] items-center">
              <Search className="absolute left-4 text-slate-500" size={20} />
              <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="h-[52px] w-full rounded-lg border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm font-bold text-slate-950 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                placeholder="Lọc theo mã đơn, dịch vụ, trạng thái..."
              />
            </label>

            {error && (
              <div className="mt-5 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                {error.includes('đăng nhập') ? <Lock size={20} /> : <AlertCircle size={20} />}
                <span>{error}</span>
              </div>
            )}

            <div className="mt-6 max-h-[520px] space-y-3 overflow-y-auto pr-1">
              {ordersLoading ? (
                <div className="grid min-h-[260px] place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <Loader2 className="mx-auto animate-spin text-blue-700" size={36} />
                  <p className="mt-4 text-sm font-bold text-slate-700">Đang tải danh sách đơn hàng...</p>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="grid min-h-[260px] place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <PackageSearch className="mx-auto text-slate-400" size={42} />
                  <h4 className="mt-4 text-lg font-black text-slate-800">Chưa có đơn đã thanh toán</h4>
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    Hoàn tất thanh toán đơn hàng để bắt đầu theo dõi hành trình trên bản đồ.
                  </p>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const active = order.orderId === selectedOrderId;

                  return (
                    <button
                      key={order.orderId}
                      onClick={() => loadTracking(order.orderId)}
                      className={`w-full rounded-lg border p-4 text-left transition ${
                        active
                          ? 'border-blue-300 bg-blue-50 shadow-sm ring-2 ring-blue-100'
                          : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-base font-black text-slate-950">{order.orderCode}</p>
                          <p className="mt-1 text-xs font-bold uppercase text-slate-500">{order.serviceType}</p>
                        </div>
                        <span className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                          order.currentStatus === 'DELIVERED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.currentStatus === 'CANCELLED'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-blue-50 text-blue-700'
                        }`}>
                          {order.currentDisplayStatus}
                        </span>
                      </div>
                      <div className="mt-4 grid gap-2 text-xs font-semibold text-slate-600">
                        <span className="line-clamp-1">Từ: {order.pickupAddress || 'Chưa cập nhật'}</span>
                        <span className="line-clamp-1">Đến: {order.deliveryAddress || 'Chưa cập nhật'}</span>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-500">
                        <span>Tạo: {formatDateTime(order.createdAt)}</span>
                        <span>{formatMoney(order.finalCost)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-lg border border-blue-200 bg-gradient-to-br from-white via-blue-50 to-cyan-50 p-6 text-slate-950 shadow-sm sm:p-8">
            <div className="absolute right-0 top-0 h-40 w-40 bg-blue-200/60 blur-3xl" />
            <div className="relative">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase text-blue-700">Bản đồ theo dõi</p>
                  <h2 className="mt-2 text-2xl font-black text-slate-950">
                    {trackingLoading ? 'Đang tải...' : currentStep?.title ?? tracking?.currentDisplayStatus ?? 'Chưa chọn đơn'}
                  </h2>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-lg border border-blue-200 bg-white text-blue-700 shadow-sm">
                  {trackingLoading ? <Loader2 className="animate-spin" size={24} /> : <Truck size={24} />}
                </div>
              </div>

              <div className="relative mb-6 h-80 overflow-hidden rounded-lg border border-blue-100 bg-[linear-gradient(90deg,#dbeafe_1px,transparent_1px),linear-gradient(#dbeafe_1px,transparent_1px)] bg-[size:28px_28px] shadow-inner">
                <LeafletTrackingMap
                  checkpoints={mapCheckpoints}
                  currentStepTitle={currentStep?.title ?? tracking?.currentDisplayStatus ?? 'Chưa có dữ liệu tracking'}
                  deliveryAddress={selectedOrder?.deliveryAddress}
                  pickupAddress={selectedOrder?.pickupAddress}
                  progressPercent={routeProgressPercent}
                  trackingLoading={trackingLoading}
                />

                <div className="absolute bottom-4 left-4 right-4 rounded-lg border border-white/70 bg-white/90 p-3 shadow-sm backdrop-blur">
                  <p className="text-xs font-black uppercase text-slate-500">Vị trí ước tính</p>
                  <p className="mt-1 line-clamp-1 text-sm font-black text-slate-950">
                    {currentStep?.title ?? tracking?.currentDisplayStatus ?? 'Chưa có dữ liệu tracking'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Metric label="Mã đơn" value={tracking?.orderCode ?? selectedOrder?.orderCode ?? '--'} />
                <Metric label="Tiến độ" value={`${progressPercent}%`} />
                <Metric label="Số bước" value={tracking ? `${completedCount}/${tracking.timeline.length}` : '--'} />
              </div>

              <div className="mt-8">
                <div className="mb-2 flex items-center justify-between text-xs font-black uppercase text-slate-700">
                  <span>Hoàn tất quy trình</span>
                  <span>{progressPercent}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-lg bg-slate-200">
                  <div className="h-full rounded-lg bg-blue-700 transition-all" style={{ width: `${progressPercent}%` }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[0.74fr_0.26fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Hành trình đơn hàng</p>
                <h3 className="mt-1 text-2xl font-black text-slate-950">
                  {tracking?.orderCode ?? selectedOrder?.orderCode ?? 'Chưa chọn đơn'}
                </h3>
              </div>
              <button
                onClick={() => selectedOrderId && loadTracking(selectedOrderId)}
                disabled={trackingLoading || !selectedOrderId}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw size={16} className={trackingLoading ? 'animate-spin' : ''} />
                Làm mới timeline
              </button>
            </div>

            {trackingLoading ? (
              <div className="grid min-h-[360px] place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <Loader2 className="mx-auto animate-spin text-blue-700" size={42} />
                <p className="mt-4 text-sm font-bold text-slate-700">Đang tải timeline...</p>
              </div>
            ) : !tracking ? (
              <div className="grid min-h-[360px] place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <PackageSearch className="mx-auto text-slate-400" size={46} />
                <h4 className="mt-4 text-lg font-black text-slate-800">Chưa chọn đơn hàng</h4>
                <p className="mt-2 max-w-md text-sm font-medium text-slate-600">
                  Chọn một đơn ở danh sách phía trên để xem hành trình.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-black uppercase text-blue-700">Đang ở bước</p>
                      <h4 className="mt-1 text-xl font-black text-slate-950">
                        {currentStep?.title ?? tracking.currentDisplayStatus}
                      </h4>
                      <p className="mt-2 max-w-2xl text-sm font-semibold leading-relaxed text-slate-700">
                        {currentStep?.description ?? 'Đơn hàng đang được cập nhật trạng thái từ hệ thống.'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-blue-200 bg-white px-4 py-3 text-right shadow-sm">
                      <p className="text-xs font-black uppercase text-slate-500">Tiến độ</p>
                      <p className="mt-1 text-2xl font-black text-blue-700">{completedCount}/{tracking.timeline.length}</p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    <Metric label="Bước tiếp theo" value={nextStep?.title ?? 'Đã hoàn tất'} />
                    <Metric label="Cập nhật gần nhất" value={formatDateTime(lastUpdatedAt)} />
                    <Metric label="Tổng tiến độ" value={`${progressPercent}%`} />
                  </div>
                  <div className="mt-5 h-3 overflow-hidden rounded-lg bg-white">
                    <div className="h-full rounded-lg bg-blue-700 transition-all" style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>
                {tracking.timeline.map((step, index) => {
                  const Icon = getStepIcon(step);
                  const tone = getStepTone(step, tracking.isCancelled);

                  return (
                    <article key={step.code} className="relative grid gap-4 rounded-lg border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/30 sm:grid-cols-[56px_1fr_auto]">
                      {index < tracking.timeline.length - 1 && (
                        <div className="absolute left-[43px] top-[76px] hidden h-[calc(100%-28px)] w-px bg-slate-200 sm:block" />
                      )}
                      <div className={`grid h-12 w-12 place-items-center rounded-lg border ${tone}`}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-black text-slate-950">{step.title}</h4>
                          {step.isCurrent && (
                            <span className="rounded-lg bg-blue-100 px-2 py-1 text-[11px] font-bold uppercase text-blue-700">
                              Đang hiện tại
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-slate-600">{step.description}</p>
                      </div>
                      <time className="text-left text-sm font-bold text-slate-700 sm:text-right">
                        {formatDateTime(step.time)}
                      </time>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-blue-700">
                  <ClipboardList size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Thông tin đơn</p>
                  <h3 className="font-black text-slate-950">{tracking?.orderCode ?? selectedOrder?.orderCode ?? 'Đang chờ'}</h3>
                </div>
              </div>
              <InfoRow label="Order ID" value={tracking ? String(tracking.orderId) : selectedOrder ? String(selectedOrder.orderId) : '--'} />
              <InfoRow label="Dịch vụ" value={tracking?.serviceType ?? selectedOrder?.serviceType ?? '--'} />
              <InfoRow label="Trạng thái hệ thống" value={tracking?.currentStatus ?? selectedOrder?.currentStatus ?? '--'} />
              <InfoRow label="Mốc hiện tại" value={currentStep?.title ?? tracking?.currentDisplayStatus ?? selectedOrder?.currentDisplayStatus ?? '--'} />
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                  <MapPin size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Tuyến giao</p>
                  <h3 className="font-black text-slate-950">Điểm gửi - điểm nhận</h3>
                </div>
              </div>
              <InfoRow label="Điểm gửi" value={selectedOrder?.pickupAddress ?? '--'} />
              <InfoRow label="Điểm nhận" value={selectedOrder?.deliveryAddress ?? '--'} />
              <InfoRow label="Vị trí ước tính" value={currentStep?.title ?? '--'} />
            </div>
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
};

type LngLat = [number, number];

const DEFAULT_PICKUP_POINT: LngLat = [106.7009, 10.7769];
const DEFAULT_DELIVERY_POINT: LngLat = [106.7555, 10.8021];

const buildSyntheticRoute = (origin: LngLat, destination: LngLat): LngLat[] => {
  const steps = 18;
  const route: LngLat[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const ratio = index / steps;
    const lng = origin[0] + (destination[0] - origin[0]) * ratio;
    const lat = origin[1] + (destination[1] - origin[1]) * ratio;
    route.push([lng, lat]);
  }
  return route;
};

const getRoutePoint = (route: LngLat[], progressPercent: number): LngLat => {
  if (route.length === 0) return [106.7009, 10.7769];
  if (route.length === 1) return route[0];

  const targetRatio = Math.min(1, Math.max(0, progressPercent / 100));
  const segmentLengths = route.slice(1).map((point, index) => getLngLatDistance(route[index], point));
  const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);

  if (totalLength === 0) return route[0];

  const targetLength = totalLength * targetRatio;
  let walked = 0;

  for (let index = 0; index < segmentLengths.length; index += 1) {
    const segmentLength = segmentLengths[index];
    if (walked + segmentLength >= targetLength) {
      const start = route[index];
      const end = route[index + 1];
      const segmentRatio = segmentLength === 0 ? 0 : (targetLength - walked) / segmentLength;

      return [
        start[0] + (end[0] - start[0]) * segmentRatio,
        start[1] + (end[1] - start[1]) * segmentRatio,
      ];
    }

    walked += segmentLength;
  }

  return route[route.length - 1];
};

const getLngLatDistance = (from: LngLat, to: LngLat) => {
  const lngDiff = to[0] - from[0];
  const latDiff = to[1] - from[1];
  return Math.sqrt((lngDiff * lngDiff) + (latDiff * latDiff));
};

const getRouteSlice = (route: LngLat[], progressPercent: number): LngLat[] => {
  if (route.length <= 1) return route;

  const targetRatio = Math.min(1, Math.max(0, progressPercent / 100));
  const segmentLengths = route.slice(1).map((point, index) => getLngLatDistance(route[index], point));
  const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);

  if (totalLength === 0) return [route[0], route[0]];

  const targetLength = totalLength * targetRatio;
  const sliced: LngLat[] = [route[0]];
  let walked = 0;

  for (let index = 0; index < segmentLengths.length; index += 1) {
    const segmentLength = segmentLengths[index];
    const nextPoint = route[index + 1];

    if (walked + segmentLength >= targetLength) {
      sliced.push(getRoutePoint(route, progressPercent));
      return sliced;
    }

    sliced.push(nextPoint);
    walked += segmentLength;
  }

  return route;
};

const TrackingMapBounds: React.FC<{
  origin: LngLat;
  destination: LngLat;
  packagePosition: LngLat;
}> = ({ origin, destination, packagePosition }) => {
  const map = useMap();
  const hasFitRef = useRef(false);

  useEffect(() => {
    if (hasFitRef.current) return;
    const bounds = L.latLngBounds(
      L.latLng(origin[1], origin[0]),
      L.latLng(destination[1], destination[0]),
    );
    bounds.extend(L.latLng(packagePosition[1], packagePosition[0]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 14, animate: false });
      hasFitRef.current = true;
    }
  }, [map, origin, destination, packagePosition]);

  return null;
};

const LeafletTrackingMap = ({
  checkpoints,
  currentStepTitle,
  deliveryAddress,
  pickupAddress,
  progressPercent,
  trackingLoading,
}: {
  checkpoints: MapCheckpoint[];
  currentStepTitle: string;
  deliveryAddress?: string | null;
  pickupAddress?: string | null;
  progressPercent: number;
  trackingLoading: boolean;
}) => {
  const [mapReady, setMapReady] = useState(false);

  const origin = DEFAULT_PICKUP_POINT;
  const destination = DEFAULT_DELIVERY_POINT;
  const route = useMemo(() => buildSyntheticRoute(origin, destination), [origin, destination]);
  const packagePosition = useMemo(() => getRoutePoint(route, progressPercent), [route, progressPercent]);
  const completedRoute = useMemo(() => getRouteSlice(route, progressPercent), [route, progressPercent]);

  useEffect(() => {
    const timer = window.setTimeout(() => setMapReady(true), 80);
    return () => window.clearTimeout(timer);
  }, [origin, destination]);

  return (
    <div className="absolute inset-0 z-20 bg-white">
      <MapContainer
        center={[origin[1], origin[0]]}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />

        <TrackingMapBounds origin={origin} destination={destination} packagePosition={packagePosition} />

        <Polyline
          positions={route.map(([lng, lat]) => [lat, lng] as [number, number])}
          pathOptions={{ color: '#94a3b8', weight: 6, opacity: 0.7, dashArray: '6 8' }}
        />

        <Polyline
          positions={completedRoute.map(([lng, lat]) => [lat, lng] as [number, number])}
          pathOptions={{ color: '#2563eb', weight: 6, opacity: 1 }}
        />

        <Marker position={[origin[1], origin[0]]} icon={pickupIcon} />

        <Marker position={[destination[1], destination[0]]} icon={deliveryIcon} />

        {checkpoints
          .filter((checkpoint) => checkpoint.percent > 0 && checkpoint.percent < 100)
          .map((checkpoint, index) => {
            const point = getRoutePoint(route, checkpoint.percent);
            const color = checkpoint.isCurrent
              ? '#0f766e'
              : checkpoint.isCompleted
                ? '#2563eb'
                : '#94a3b8';
            const isCurrent = checkpoint.isCurrent;
            const icon = L.divIcon({
              className: 'leaflet-tracking-checkpoint',
              html: `<div style="background:${color};color:#fff;width:${
                isCurrent ? 22 : 14
              }px;height:${isCurrent ? 22 : 14}px;border-radius:9999px;border:${
                isCurrent ? 4 : 3
              }px solid #fff;box-shadow:0 4px 10px rgba(15,23,42,.35);display:grid;place-items:center;font-size:10px;font-weight:800">${
                isCurrent ? checkpoint.title.charAt(0).toUpperCase() : ''
              }</div>`,
              iconSize: [isCurrent ? 22 : 14, isCurrent ? 22 : 14],
              iconAnchor: [isCurrent ? 11 : 7, isCurrent ? 11 : 7],
            });
            return <Marker key={`${checkpoint.title}-${index}`} position={[point[1], point[0]]} icon={icon} />;
          })}

        <Marker position={[packagePosition[1], packagePosition[0]]} icon={truckIcon} />
      </MapContainer>

      {!mapReady && (
        <div className="absolute inset-0 grid place-items-center bg-white/90 backdrop-blur-sm">
          <div className="rounded-lg border border-blue-100 bg-white px-4 py-3 text-center shadow-sm">
            <Loader2 className="mx-auto animate-spin text-blue-700" size={24} />
            <p className="mt-2 text-xs font-black uppercase text-slate-600">Đang tải bản đồ</p>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2 rounded-lg border border-white/80 bg-white/95 p-2 shadow-sm backdrop-blur">
        <span className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-black text-slate-700">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
          Gửi
        </span>
        <span className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-black text-slate-700">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
          Hàng
        </span>
        <span className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-black text-slate-700">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Nhận
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 rounded-lg border border-white/80 bg-white/95 p-3 shadow-sm backdrop-blur">
        <p className="text-xs font-black uppercase text-slate-500">Vị trí trên bản đồ</p>
        <p className="mt-1 line-clamp-1 text-sm font-black text-slate-950">
          {trackingLoading ? 'Đang tải bản đồ...' : currentStepTitle}
        </p>
        <p className="mt-1 text-[11px] font-semibold text-slate-500">
          Từ: {pickupAddress ?? 'Đang cập nhật'} → Đến: {deliveryAddress ?? 'Đang cập nhật'}
        </p>
      </div>
    </div>
  );
};

const Metric = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-lg border border-blue-100 bg-white/80 p-4 shadow-sm">
    <p className="text-[11px] font-black uppercase text-slate-600">{label}</p>
    <p className="mt-2 truncate text-lg font-black text-slate-950">{value}</p>
  </div>
);

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between border-t border-slate-100 py-3 text-sm">
    <span className="font-bold text-slate-500">{label}</span>
    <span className="max-w-[150px] truncate text-right font-black text-slate-900">{value}</span>
  </div>
);

export default OrderTracking;
