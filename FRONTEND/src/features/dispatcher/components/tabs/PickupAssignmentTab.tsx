import React from 'react';

interface Order {
  orderId: number;
  id: string;
  priority: 'HIGH PRIORITY' | 'STANDARD';
  weight: string;
  route: string;
  pickupAddress: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  orderItems: {
    lineId: number;
    skuCode: string;
    productName: string;
    quantity: number;
    unit?: string;
    weightKg?: number;
    note?: string;
  }[];
}

interface Driver {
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

interface Vehicle {
  vehicleId: number;
  defaultDriverId?: number | null;
  id: string;
  type: string;
  capacity: string;
  fuel: string;
  fuelValue: number;
  status: 'READY' | 'MAINTENANCE';
}

interface Props {
  orders: Order[];
  drivers: Driver[];
  vehicles: Vehicle[];
  selectedOrder: Order | null;
  selectedDriver: Driver | null;
  selectedVehicle: Vehicle | null;
  setSelectedOrder: (value: Order | null) => void;
  setSelectedDriver: (value: Driver | null) => void;
  setSelectedVehicle: (value: Vehicle | null) => void;
  onAssign: () => void;
  loading: boolean;
}

const distanceKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const radius = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const value =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
};

const addressAreas = (address: string) =>
  address
    .toLocaleLowerCase('vi-VN')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 3 && !['hồ chí minh', 'tp.hcm', 'việt nam'].includes(part));

export const PickupAssignmentTab: React.FC<Props> = ({
  orders,
  drivers,
  vehicles,
  selectedOrder,
  selectedDriver,
  selectedVehicle,
  setSelectedOrder,
  setSelectedDriver,
  setSelectedVehicle,
  onAssign,
  loading,
}) => {
  const completedSteps = [selectedOrder, selectedDriver].filter(Boolean).length;
  const rankedDrivers = drivers
    .map((driver) => {
      let score = driver.activePickups.length === 0 ? 60 : Math.max(20, 45 - driver.activePickups.length * 5);
      let matchLabel = driver.activePickups.length === 0
        ? 'Sẵn sàng nhận đơn'
        : `Đang lấy ${driver.activePickups.length} đơn`;

      if (selectedOrder) {
        const routeDistances = driver.activePickups
          .filter((pickup) =>
            selectedOrder.pickupLat != null &&
            selectedOrder.pickupLng != null &&
            pickup.pickupLat != null &&
            pickup.pickupLng != null
          )
          .map((pickup) =>
            distanceKm(
              Number(selectedOrder.pickupLat),
              Number(selectedOrder.pickupLng),
              Number(pickup.pickupLat),
              Number(pickup.pickupLng)
            )
          );
        const nearestRoute = routeDistances.length > 0 ? Math.min(...routeDistances) : null;
        const selectedAreas = addressAreas(selectedOrder.pickupAddress);
        const sameArea = driver.activePickups.some((pickup) => {
          const pickupAreas = addressAreas(pickup.pickupAddress);
          return selectedAreas.some((area) => pickupAreas.includes(area));
        });

        if (nearestRoute != null && nearestRoute <= 8) {
          score = 110 - nearestRoute;
          matchLabel = `Cùng tuyến • lệch ${nearestRoute.toFixed(1)} km`;
        } else if (nearestRoute != null && nearestRoute <= 15) {
          score = 90 - nearestRoute;
          matchLabel = `Gần tuyến • lệch ${nearestRoute.toFixed(1)} km`;
        } else if (sameArea) {
          score = 82;
          matchLabel = 'Cùng khu vực lấy hàng';
        }
      }

      if (!vehicles.some((vehicle) => vehicle.defaultDriverId === driver.driverId)) score -= 1000;
      return { driver, score, matchLabel };
    })
    .sort((left, right) => right.score - left.score || left.driver.activePickups.length - right.driver.activePickups.length);

  const handleDriverSelection = (driver: Driver) => {
    const active = selectedDriver?.driverId === driver.driverId;
    setSelectedDriver(active ? null : driver);
    setSelectedVehicle(active ? null : vehicles.find(vehicle => vehicle.defaultDriverId === driver.driverId) ?? null);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5">
      <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-cyan-100/60 blur-3xl" />
        <div className="absolute right-32 top-10 h-28 w-28 rounded-full bg-blue-100/70 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-800">
              <span className="material-symbols-outlined text-[15px]">route</span>
              Điều phối lấy hàng
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-950 md:text-3xl">Phân công chuyến lấy hàng</h2>
            <p className="mt-1.5 max-w-2xl text-sm font-medium text-slate-500">
              Ghép đơn đã thanh toán với tài xế và phương tiện phù hợp để bắt đầu hành trình đến customer.
            </p>
          </div>

          <div className="flex min-w-[250px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/90 p-3">
            <ProgressStep number={1} label="Đơn hàng" done={Boolean(selectedOrder)} active={!selectedOrder} />
            <ProgressLine done={completedSteps >= 1} />
            <ProgressStep number={2} label="Tài xế & xe" done={Boolean(selectedDriver && selectedVehicle)} active={Boolean(selectedOrder && !selectedDriver)} />
          </div>
        </div>
      </header>

      <div className="grid min-h-[490px] gap-4 xl:grid-cols-2">
        <SelectionPanel
          step="01"
          icon="inventory_2"
          title="Đơn đã thanh toán"
          subtitle="Chờ phân công lấy hàng"
          count={orders.length}
          tone="blue"
        >
          {orders.length === 0 ? (
            <EmptyState icon="task_alt" title="Chưa có đơn chờ phân công" text="Đơn CONFIRMED mới sẽ tự động xuất hiện tại đây." />
          ) : (
            orders.map((order) => {
              const active = selectedOrder?.orderId === order.orderId;
              return (
                <button
                  key={order.orderId}
                  onClick={() => setSelectedOrder(active ? null : order)}
                  className={`group relative flex min-h-[250px] w-full flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'border-blue-500 bg-blue-50 shadow-[0_8px_24px_rgba(37,99,235,0.12)] ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md'
                  }`}
                >
                  <div className={`absolute inset-y-0 left-0 w-1 ${order.priority === 'HIGH PRIORITY' ? 'bg-rose-500' : 'bg-blue-500'}`} />
                  <div className="flex items-start justify-between gap-3 pl-1">
                    <div>
                      <p className="font-mono text-[15px] font-black text-slate-950">{order.id}</p>
                      <span className={`mt-1.5 inline-flex rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
                        order.priority === 'HIGH PRIORITY' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {order.priority === 'HIGH PRIORITY' ? 'Ưu tiên cao' : 'Tiêu chuẩn'}
                      </span>
                    </div>
                    <SelectionMark active={active} />
                  </div>
                  <div className="mt-4 space-y-3 pl-1">
                    <div className="space-y-2 text-xs font-semibold text-slate-600">
                      <Info icon="scale" text={order.weight} />
                      <Info icon="conversion_path" text={order.route} />
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white/80 p-3">
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-slate-700">
                        <span className="material-symbols-outlined text-[16px] text-blue-600">inventory_2</span>
                        Thông tin hàng hóa
                      </div>
                      {order.orderItems.length === 0 ? (
                        <p className="text-xs font-semibold text-slate-500">Chưa có chi tiết mặt hàng.</p>
                      ) : (
                        <div className="space-y-2">
                          {order.orderItems.slice(0, 3).map((item) => (
                            <div key={item.lineId} className="flex items-start justify-between gap-3 border-t border-slate-100 pt-2 first:border-0 first:pt-0">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-800">{item.productName}</p>
                                <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
                                  SKU: {item.skuCode}{item.note ? ` • ${item.note}` : ''}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="text-xs font-black text-blue-700">
                                  {item.quantity} {item.unit || 'cái'}
                                </p>
                                {item.weightKg != null && (
                                  <p className="text-[10px] font-semibold text-slate-500">{item.weightKg} kg</p>
                                )}
                              </div>
                            </div>
                          ))}
                          {order.orderItems.length > 3 && (
                            <p className="text-[10px] font-bold text-blue-600">
                              +{order.orderItems.length - 3} mặt hàng khác
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </SelectionPanel>

        <SelectionPanel
          step="02"
          icon="person_pin_circle"
          title="Tài xế khả dụng"
          subtitle="Đang trực tuyến"
          count={drivers.length}
          tone="cyan"
        >
          {selectedOrder && rankedDrivers.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] text-emerald-600">route</span>
                <div>
                  <p className="font-black">Đề xuất: {rankedDrivers[0].driver.name}</p>
                  <p className="mt-0.5 font-semibold text-emerald-700">
                    {rankedDrivers[0].matchLabel}. Danh sách đã được ưu tiên theo tuyến lấy hàng của đơn {selectedOrder.id}.
                  </p>
                </div>
              </div>
            </div>
          )}
          {drivers.length === 0 ? (
            <EmptyState icon="person_off" title="Không có tài xế khả dụng" text="Kiểm tra trạng thái hoạt động hoặc blacklist của tài xế." />
          ) : (
            rankedDrivers.map(({ driver, matchLabel }, index) => {
              const active = selectedDriver?.driverId === driver.driverId;
              const isSuggested = Boolean(selectedOrder) && index === 0;
              return (
                <button
                  key={driver.driverId}
                  onClick={() => handleDriverSelection(driver)}
                  className={`group flex min-h-[250px] w-full flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'border-cyan-500 bg-cyan-50 shadow-[0_8px_24px_rgba(6,182,212,0.12)] ring-1 ring-cyan-500'
                      : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img src={driver.avatar} alt={driver.name} className="h-12 w-12 rounded-xl border border-slate-200 object-cover" />
                      <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-black text-slate-950">{driver.name}</p>
                        {isSuggested && (
                          <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-700">
                            Đề xuất
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] font-bold">
                        <span className="flex items-center gap-1 text-amber-500">
                          <span className="material-symbols-outlined text-[14px]">star</span>{driver.rating}
                        </span>
                        <span className={isSuggested ? 'text-emerald-700' : 'text-slate-500'}>
                          {selectedOrder ? matchLabel : driver.distance}
                        </span>
                      </div>
                    </div>
                    <SelectionMark active={active} />
                  </div>
                  <div className="my-3 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-slate-600">
                        <span className="material-symbols-outlined text-[15px] text-cyan-700">route</span>
                        Đơn đang đi lấy
                      </p>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                        driver.activePickups.length > 0
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {driver.activePickups.length}
                      </span>
                    </div>
                    {driver.activePickups.length === 0 ? (
                      <p className="text-[11px] font-semibold text-slate-500">Chưa có đơn đang lấy, có thể nhận chuyến mới.</p>
                    ) : (
                      <div className="space-y-2">
                        {driver.activePickups.slice(0, 3).map((pickup) => (
                          <div key={pickup.orderCode} className="rounded-md border border-slate-200 bg-white px-2.5 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-black text-slate-800">{pickup.orderCode}</span>
                              <span className="text-[9px] font-bold text-amber-700">
                                {pickup.status === 'EN_ROUTE_PICKUP' ? 'Đang đến lấy' : 'Đã phân công'}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[10px] font-semibold leading-relaxed text-slate-500">
                              {pickup.pickupAddress}
                            </p>
                          </div>
                        ))}
                        {driver.activePickups.length > 3 && (
                          <p className="text-[10px] font-bold text-cyan-700">
                            +{driver.activePickups.length - 3} đơn đang lấy khác
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-500">
                    <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[15px]">badge</span> ID #{driver.driverId}</span>
                    {vehicles.find(vehicle => vehicle.defaultDriverId === driver.driverId) ? (
                      <span className="flex items-center gap-1 text-emerald-600">
                        <span className="material-symbols-outlined text-[15px]">local_shipping</span>
                        {vehicles.find(vehicle => vehicle.defaultDriverId === driver.driverId)?.id}
                      </span>
                    ) : (
                      <span className="text-rose-600">Chưa gắn xe</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </SelectionPanel>

      </div>

      <div className="sticky bottom-0 z-20 -mx-1 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-10px_35px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${completedSteps === 2 && selectedVehicle ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
              <span className="material-symbols-outlined">{completedSteps === 2 && selectedVehicle ? 'check_circle' : 'assignment'}</span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Tóm tắt phân công</p>
              <p className="truncate text-sm font-bold text-slate-800">
                {selectedOrder?.id || 'Chưa chọn đơn'} <span className="mx-1 text-slate-300">•</span>
                {selectedDriver?.name || 'Chưa chọn tài xế'} <span className="mx-1 text-slate-300">•</span>
                {selectedVehicle?.id || (selectedDriver ? 'Tài xế chưa được gắn xe' : 'Xe tự động theo tài xế')}
              </p>
            </div>
          </div>
          <button
            onClick={onAssign}
            disabled={loading || completedSteps !== 2 || !selectedVehicle}
            className="inline-flex h-12 min-w-[235px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0f3554] to-[#0f6b7d] px-6 text-sm font-black text-white shadow-lg shadow-cyan-900/15 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
          >
            {loading ? (
              <><span className="material-symbols-outlined animate-spin text-[19px]">progress_activity</span>Đang phân công...</>
            ) : (
              <><span className="material-symbols-outlined text-[19px]">send</span>Xác nhận phân công</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const SelectionPanel = ({
  step, icon, title, subtitle, count, tone, children,
}: React.PropsWithChildren<{
  step: string; icon: string; title: string; subtitle: string; count: number; tone: 'blue' | 'cyan' | 'teal';
}>) => {
  const tones = {
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    cyan: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
  };
  return (
    <section className="flex min-h-[490px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4">
        <div className={`grid h-11 w-11 place-items-center rounded-xl border ${tones[tone]}`}>
          <span className="material-symbols-outlined text-[23px]">{icon}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black tracking-widest text-slate-400">BƯỚC {step}</span>
            <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-black text-white">{count}</span>
          </div>
          <h3 className="text-[15px] font-black text-slate-950">{title}</h3>
          <p className="text-[11px] font-semibold text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">{children}</div>
    </section>
  );
};

const ProgressStep = ({ number, label, done, active }: { number: number; label: string; done: boolean; active: boolean }) => (
  <div className="flex flex-col items-center gap-1">
    <span className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-black ${
      done ? 'bg-emerald-500 text-white' : active ? 'bg-[#0f3554] text-white ring-4 ring-cyan-100' : 'bg-slate-200 text-slate-500'
    }`}>{done ? <span className="material-symbols-outlined text-[16px]">check</span> : number}</span>
    <span className="whitespace-nowrap text-[9px] font-bold text-slate-500">{label}</span>
  </div>
);

const ProgressLine = ({ done }: { done: boolean }) => (
  <div className={`mb-4 h-0.5 min-w-8 flex-1 rounded-full ${done ? 'bg-emerald-400' : 'bg-slate-200'}`} />
);

const SelectionMark = ({ active }: { active: boolean }) => (
  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
    active ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white text-transparent'
  }`}><span className="material-symbols-outlined text-[15px]">check</span></span>
);

const Info = ({ icon, text }: { icon: string; text: string }) => (
  <span className="flex items-start gap-2"><span className="material-symbols-outlined mt-[-1px] text-[16px] text-slate-400">{icon}</span><span className="line-clamp-2">{text}</span></span>
);

const Metric = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
    <p className="flex items-center gap-1 text-[9px] font-bold uppercase text-slate-400"><span className="material-symbols-outlined text-[13px]">{icon}</span>{label}</p>
    <p className="mt-1 truncate text-[11px] font-black text-slate-700">{value}</p>
  </div>
);

const EmptyState = ({ icon, title, text }: { icon: string; title: string; text: string }) => (
  <div className="flex min-h-[340px] flex-col items-center justify-center px-6 text-center">
    <div className="grid h-16 w-16 place-items-center rounded-2xl border border-dashed border-slate-300 bg-white text-slate-300">
      <span className="material-symbols-outlined text-[32px]">{icon}</span>
    </div>
    <p className="mt-4 text-sm font-black text-slate-700">{title}</p>
    <p className="mt-1 max-w-[240px] text-xs font-medium leading-relaxed text-slate-400">{text}</p>
  </div>
);
