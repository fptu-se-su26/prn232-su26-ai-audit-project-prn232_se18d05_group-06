import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

export interface DriverBooking {
  bookingId: number;
  bookingCode: string;
  warehouseName?: string;
  dockCode?: string;
  dockName?: string;
  scheduledDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
  bookingType: string;
  orderCode?: string;
  vehiclePlate: string;
}

interface BookingsTabProps {
  bookings: DriverBooking[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

export const BookingsTab: React.FC<BookingsTabProps> = ({
  bookings,
  isLoading = false,
  onRefresh
}) => {
  const [selectedBooking, setSelectedBooking] = useState<DriverBooking | null>(null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-[#c3c6d7] shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-[#191c1e] flex items-center gap-2 font-headline-md">
            <span className="material-symbols-outlined text-[#004ac6]">qr_code</span>
            Lịch đăng ký cổng kho hôm nay
          </h2>
          <p className="text-xs text-gray-500 font-semibold mt-0.5">
            Xuất trình mã QR dưới đây cho bảo vệ cổng kho để thực hiện ALPR Check-in
          </p>
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold"
          >
            <span className={`material-symbols-outlined text-[18px] ${isLoading ? 'animate-spin' : ''}`}>
              refresh
            </span>
            Làm mới
          </button>
        )}
      </div>

      {/* Bookings List */}
      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#c3c6d7]">
          <span className="material-symbols-outlined text-[48px] text-[#004ac6] animate-spin mb-2">
            progress_activity
          </span>
          <p className="text-sm text-gray-500 font-bold">Đang tải lịch đặt cổng kho...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#c3c6d7] shadow-sm">
          <span className="material-symbols-outlined text-[56px] text-gray-300 mb-2">
            calendar_today
          </span>
          <h3 className="text-lg font-bold text-gray-700 mb-1">Chưa có lịch đặt cổng hôm nay</h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Khi Dispatcher lên lịch xuất/nhập kho cho đơn hàng của bạn, mã QR và lịch hẹn cửa kho (Dock) sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {bookings.map((b) => (
            <div
              key={b.bookingId}
              className="bg-white rounded-2xl border border-[#c3c6d7] shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between relative overflow-hidden"
            >
              {/* Status Badge Accent */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#004ac6] to-[#2563eb]" />

              <div>
                <div className="flex justify-between items-start mb-3 pt-1">
                  <span className="bg-[#d3e4fe] text-[#004ac6] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                    {b.bookingType || 'INBOUND'}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200">
                    {b.status}
                  </span>
                </div>

                <div className="mb-4">
                  <span className="text-xs font-bold text-gray-400 block uppercase tracking-wider mb-0.5">
                    Mã đặt lịch (Booking Code)
                  </span>
                  <h3 className="text-2xl font-extrabold text-[#004ac6] font-mono tracking-wide">
                    {b.bookingCode}
                  </h3>
                  {b.orderCode && (
                    <span className="text-xs text-gray-500 font-semibold block mt-0.5">
                      Đơn hàng: <strong className="text-gray-800">{b.orderCode}</strong>
                    </span>
                  )}
                </div>

                <div className="space-y-2 border-t border-b border-gray-100 py-3 mb-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Kho hàng:</span>
                    <span className="font-bold text-gray-900">{b.warehouseName || 'Kho Tổng SmartLog'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Cửa kho (Dock):</span>
                    <span className="font-bold text-[#004ac6]">{b.dockCode ? `${b.dockCode} (${b.dockName || ''})` : 'Chờ phân bổ'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Biển số xe:</span>
                    <span className="font-bold text-gray-900">{b.vehiclePlate || 'Xe của bạn'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Khung giờ hẹn:</span>
                    <span className="font-bold text-gray-900">
                      {b.scheduledStart} - {b.scheduledEnd} ({b.scheduledDate})
                    </span>
                  </div>
                </div>
              </div>

              {/* QR Preview & Expand button */}
              <div className="flex items-center gap-4 bg-gray-50 p-3 rounded-xl border border-gray-200">
                <div className="bg-white p-1.5 rounded-lg border border-gray-300 shadow-sm shrink-0">
                  <QRCodeCanvas value={b.bookingCode} size={64} level="H" />
                </div>
                <div className="flex-1">
                  <span className="text-xs font-bold text-gray-700 block mb-1">Mã QR Check-in</span>
                  <button
                    onClick={() => setSelectedBooking(b)}
                    className="w-full bg-[#004ac6] hover:bg-[#2563eb] text-white text-xs font-bold py-2 rounded-lg transition-all active:scale-95 flex items-center justify-center gap-1 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[16px]">fullscreen</span>
                    Mở QR toàn màn hình
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen QR Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 text-center shadow-2xl relative">
            <button
              onClick={() => setSelectedBooking(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition-colors p-1"
            >
              <span className="material-symbols-outlined text-[24px]">close</span>
            </button>

            <span className="text-xs font-bold text-[#004ac6] uppercase tracking-wider block mb-1">
              Xuất trình mã này tại bảo vệ cổng
            </span>
            <h3 className="text-2xl font-extrabold text-gray-900 mb-4 font-mono">
              {selectedBooking.bookingCode}
            </h3>

            {/* Render large QR canvas */}
            <div className="bg-white p-4 rounded-2xl border-2 border-[#004ac6] inline-block shadow-inner mb-4">
              <QRCodeCanvas value={selectedBooking.bookingCode} size={220} level="H" includeMargin />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-left text-xs space-y-1 text-blue-900 mb-6">
              <div className="flex justify-between">
                <span className="text-blue-700">Kho:</span>
                <span className="font-bold">{selectedBooking.warehouseName || 'Kho Tổng SmartLog'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700">Dock:</span>
                <span className="font-bold">{selectedBooking.dockCode || 'Tự động phân bố'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700">Biển số:</span>
                <span className="font-bold">{selectedBooking.vehiclePlate}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedBooking(null)}
              className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3 rounded-xl transition-all active:scale-95"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
