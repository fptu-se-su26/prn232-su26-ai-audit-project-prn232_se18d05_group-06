# 📦 Business Flow — SmartLog AI (Phiên bản đầy đủ & chính xác)

---

## 🗺️ Các Actor

| Actor | Vai trò |
|-------|---------|
| **Customer** | Tạo đơn, thanh toán |
| **Dispatcher** | Tạo SlotBooking, điều phối xe dock nội bộ |
| **Tài xế / Xe thuê** | Đến nhà customer lấy hàng → về kho |
| **Gate / ALPR** | Kiểm tra biển số + xác nhận thời gian booking |
| **Xe Dock nội bộ** | Xe nâng / pallet mover trong kho chuyển hàng vào vị trí lưu trữ |
| **Warehouse Staff** | Kiểm tra hàng hóa, nhập kho, cập nhật vị trí bin |
| **Finance / System** | Tự động phát hành hóa đơn |

---

## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
## 🅐 LUỒNG 1 — XE ĐẾN LẤY HÀNG TẠI NHÀ CUSTOMER
### (Xe nội bộ hoặc xe thuê ngoài, Dispatcher đặt SlotBooking trước)
## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

### Bước 1 — Customer tạo đơn
```
POST /api/customer/orders
  ServiceOrder {
    PickupAddress = "123 Nguyễn Trãi, Q5, TP.HCM"  ← địa chỉ lấy hàng tại nhà customer
    TotalWeightKg = 500
    TotalPallets  = 3
    ServiceType   = "TRANSPORT"
    Status        = "PENDING_PAYMENT"
  }
```

### Bước 2 — Customer thanh toán
```
→ ServiceOrder.Status = "CONFIRMED"
→ Dispatcher nhìn thấy đơn mới trên dashboard
```

### Bước 3 — Dispatcher tạo SlotBooking cho xe đến lấy hàng

> [!IMPORTANT]
> Đây là điểm khác biệt quan trọng: Dispatcher đặt **SlotBooking trước** (kể cả xe thuê bên ngoài).
> Khi xe về đến cổng kho, cổng chỉ mở nếu đúng thời gian booking.

```
POST /api/bookings/create
  {
    WarehouseId  = 1,
    OrderId      = orderId,          ← gắn với đơn hàng
    LicensePlate = "51F-999.99",     ← có thể là xe thuê bên ngoài
    DriverEmail  = "driver@hire.vn",
    BookingType  = "INBOUND",        ← xe chở hàng VỀ KHO
    DockName     = "DOCK-WH1-01",
    Date         = "2026-07-28",
    StartTime    = "09:00",
    EndTime      = "11:00"
  }

→ Hệ thống xử lý LicensePlate:
    ├─ Xe nội bộ (IsInternal=true)    → Tìm trong DB, lấy thẳng
    ├─ Xe đối tác đã đăng ký          → Tìm trong DB, check đăng kiểm
    └─ Xe thuê ngoài lần đầu          → Tạo Vehicle tạm:
                                         IsTempProfile = true
                                         TempExpiryAt  = Now + 7 ngày
                                         VehicleType   = "TEMP_ALPR"

→ SlotBooking.Status = "CONFIRMED"
→ 📧 Email → DriverEmail:
    "Mã booking: SLOT-WH1-482931
     Kho: Kho Tổng HCM | Dock: DOCK-WH1-01
     Biển số xe: 51F-999.99
     NGÀY: 28/07/2026 | GIỜ: 09:00 - 11:00
     ⚠️ Chỉ được vào cổng trong khung giờ này
     [QR CODE để xuất trình tại cổng]"
```

### Bước 4 — Xe (hoặc tài xế) đến địa chỉ customer lấy hàng
```
Tài xế nhận email → Đến: 123 Nguyễn Trãi, Q5
    → Lấy hàng: 500kg, 3 pallet
    → Xếp hàng lên xe
    → Di chuyển về kho
```

### Bước 5 — Xe về đến CỔNG KHO: Xác nhận THỜI GIAN BOOKING

> [!IMPORTANT]
> Cổng không chỉ check biển số — phải xác nhận đúng khung giờ SlotBooking.
> Ngoài giờ booking → KHÔNG mở cổng dù biển số đúng.

```
Gate / ALPR quét biển số: "51F-999.99"
    → GateService.CheckVehiclePlateAsync(plate, warehouseId)

Kiểm tra tuần tự:
  ① Xe có trong DB không?                     → REJECTED_UNKNOWN_VEHICLE
  ② Xe bị INACTIVE?                           → REJECTED_INACTIVE_VEHICLE
  ③ Xe bị BLACKLISTED?                        → REJECTED_BLACKLISTED
  ④ Đăng kiểm hết hạn?                        → REJECTED_INSPECTION_EXPIRED
  ⑤ Xe chưa ACTIVE (PENDING approval)?        → REJECTED_PENDING_APPROVAL
  ⑥ Có SlotBooking CONFIRMED hôm nay?         → REJECTED_NO_BOOKING
  ⑦ Thời gian hiện tại trong khung booking?   → REJECTED_OUTSIDE_TIME_SLOT ⚠️
  ✅ Tất cả pass                              → CHECKIN_APPROVED → mở barrier

Ghi nhận:
  SlotBooking.Status   = "CHECKED_IN"
  SlotBooking.AlprPlate = "51F99999" (normalized)
  GateLog: { EventType="CHECKIN", AlprPlate, Alprconfidence, EventAt }
  VehicleEvent: { EventType="CheckIn" }
```

### Bước 6 — Dispatcher điều phối xe dock nội bộ vào đón hàng
```
Xe đã check-in → Dispatcher thấy trong queue
→ DispatchOptimizationService.AssignDockAsync(bookingId, dockId)
→ AI tính điểm ưu tiên:
    WaitingTime + CargoType + SLA deadline + CustomerTier
→ Gán dock phù hợp

VehicleDockSession {
  CurrentStatus = "UNLOADING"  ← đang dỡ hàng từ xe xuống
  ServiceType   = "INBOUND"
  CargoType     = "NORMAL" / "COLD" / "HAZMAT" / "FRAGILE"
}
```

### Bước 7 — Warehouse Staff kiểm tra & nhập kho
```
→ Đối chiếu hàng hóa với ServiceOrder (OrderLine)
→ Scan / OCR hóa đơn → tự động điền InboundOrderLine
→ Nhập hàng vào đúng vị trí: Zone → Shelf → WarehouseBin
→ Cập nhật Inventory (số lượng, vị trí)
→ InboundOrder.Status = "COMPLETED"
```

### Bước 8 — Xe ra cổng (Check-out)
```
POST /api/gate/checkout { BookingCode hoặc AlprPlate }
→ Transaction:
    SlotBooking.Status   = "COMPLETED"
    SlotBooking.CheckOutAt = Now
    ServiceOrder.Status  = "DELIVERED"
    Dock.Status          = "AVAILABLE"
    GateLog: { EventType="CHECKOUT" }
    VehicleEvent: { EventType="CheckOut" }
→ BarrierCommand = "OPEN_EXIT"

→ Tự động: InvoiceService.GenerateInvoiceFromOrderAsync(orderId)
→ Invoice.Status = "UNPAID"
→ 📧 Email hóa đơn PDF → Customer
```

---

## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
## 🅑 LUỒNG 2 — XE GIAO HÀNG ĐẾN CỔNG KHO
### (Xe đối tác/nhà cung cấp giao hàng. Xe dock nội bộ vào lấy hàng cất)
## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

### Bước 1 — Dispatcher đặt SlotBooking cho xe giao hàng đến
```
POST /api/bookings/create
  {
    OrderId      = orderId,
    LicensePlate = "29H-888.88",     ← xe của đối tác/nhà cung cấp
    DriverEmail  = "supplier@abc.vn",
    BookingType  = "INBOUND",
    DockName     = "DOCK-WH1-02",
    Date         = "2026-07-28",
    StartTime    = "14:00",
    EndTime      = "16:00"
  }

→ 📧 Email xác nhận + QR Code → nhà cung cấp/tài xế
```

### Bước 2 — Xe giao hàng đến CỔNG KHO
```
Gate / ALPR quét biển số: "29H-888.88"
→ Kiểm tra: biển số + thời gian booking + blacklist + đăng kiểm
→ CHECKIN_APPROVED → mở barrier vào sân chờ (không vào thẳng dock)
→ SlotBooking.Status = "CHECKED_IN"
```

### Bước 3 — Kiểm tra hàng hóa tại sân tiếp nhận

> [!IMPORTANT]
> Gate/Warehouse Staff phải xác nhận hàng hóa ĐÚNG và ĐỦ trước khi điều phối xe dock.

```
Warehouse Staff kiểm tra:
  ✅ Số lượng đúng với InboundOrder / OrderLine?
  ✅ Loại hàng đúng không? (COLD/HAZMAT cần dock chuyên biệt)
  ✅ Tình trạng hàng: nguyên vẹn, không bị vỡ/ẩm ướt?
  ✅ Giấy tờ: phiếu xuất kho, hóa đơn đầu vào hợp lệ?

Nếu ĐẠT → Xác nhận "Hàng hóa đầy đủ đúng thông tin"
Nếu KHÔNG ĐẠT → Ghi chú, từ chối nhận, báo Dispatcher
```

### Bước 4 — Dispatcher điều phối xe dock nội bộ ra chở hàng vào

> [!NOTE]
> "Xe dock" ở đây là xe nâng (forklift) / pallet mover / xe điện nội bộ kho
> — KHÔNG phải xe tải đường bộ.

```
Dispatcher thấy "Hàng đã xác nhận" → Điều phối:
  DispatchOptimizationService.AssignDockAsync(bookingId, dockId)

AI chọn dock phù hợp:
  ├─ Hàng COLD  → chỉ dùng COLD DOCK (có tên chứa "COLD"/"LANH"/"REF")
  ├─ Hàng HAZMAT → chỉ dùng HAZMAT DOCK (có "HAZ"/"DG"/"NGUY")
  └─ Hàng thường → dock INBOUND bất kỳ

Xe dock nội bộ (forklift/xe nâng) di chuyển ra khu vực sân chờ
    → Chuyển hàng từ xe giao vào dock
    → Đưa vào đúng Zone → Shelf → WarehouseBin

VehicleDockSession {
  CurrentStatus = "UNLOADING"
  CargoType     = "NORMAL" / "COLD" / ...
}
```

### Bước 5 — Warehouse Staff nhập hàng vào kho
```
→ Scan barcode / QR từng kiện hàng
→ Gán vào WarehouseBin (vị trí lưu trữ)
→ Cập nhật Inventory.Quantity tăng
→ InboundOrder.Status = "COMPLETED"
```

### Bước 6 — Xe giao hàng ra cổng (Check-out)
```
POST /api/gate/checkout
→ SlotBooking.Status   = "COMPLETED"
→ Dock.Status          = "AVAILABLE"
→ BarrierCommand       = "OPEN_EXIT"
→ GateLog: EventType   = "CHECKOUT"
```

---

## 📊 So sánh 2 luồng

| | 🅐 Xe lấy hàng tại customer | 🅑 Xe giao hàng đến kho |
|--|----------------------------|------------------------|
| **Xuất phát** | Từ kho đi ra nhà customer | Từ nhà cung cấp/đối tác đến kho |
| **Loại xe** | Xe nội bộ hoặc xe **thuê bên ngoài** | Xe của đối tác/nhà cung cấp |
| **Dispatcher làm gì** | Tạo SlotBooking + email cho tài xế địa chỉ lấy hàng | Tạo SlotBooking + điều phối xe dock nội bộ sau khi kiểm hàng |
| **Điều kiện mở cổng** | Biển số + **đúng khung giờ booking** | Biển số + khung giờ booking + **hàng hóa đã xác nhận** |
| **Xe dock nội bộ** | Xe nâng/forklift chuyển hàng từ dock → bin | Xe nâng/forklift chuyển hàng từ sân vào dock → bin |
| **BookingType** | `INBOUND` (xe chở hàng VỀ kho) | `INBOUND` (hàng được ĐƯAW VÀO kho) |

---

## 🔒 Điều kiện mở cổng đầy đủ (cho cả 2 luồng)

```
ALPR quét biển số → Kiểm tra:

  ① Xe tồn tại trong DB?              Không → REJECTED_UNKNOWN_VEHICLE
  ② Xe bị INACTIVE?                   Có    → REJECTED_INACTIVE_VEHICLE
  ③ Xe bị BLACKLISTED?                Có    → REJECTED_BLACKLISTED
  ④ Đăng kiểm hết hạn?                Có    → REJECTED_INSPECTION_EXPIRED
  ⑤ Status là PENDING (chưa duyệt)?   Có    → REJECTED_PENDING_APPROVAL
  ⑥ Có SlotBooking CONFIRMED hôm nay? Không → REJECTED_NO_BOOKING
                (ScheduledDate == Today — không cần đúng khung giờ)

  ✅ Tất cả pass → CHECKIN_APPROVED → mở barrier
```

---

## ⚠️ Hiện trạng & Những gì cần thêm

### ✅ Đã implement
| Tính năng | Service |
|-----------|---------|
| ALPR nhận diện biển số | `GateService.CheckVehiclePlateAsync()` |
| Check blacklist xe + tài xế | `BlacklistValidationService` |
| Check đăng kiểm hết hạn | `IsInspectionExpired()` |
| Tạo Vehicle tạm cho xe ngoài | `BookingService` (IsTempProfile=true) |
| Email xác nhận + QR Code cho tài xế | `EmailService.SendBookingConfirmationEmailAsync()` |
| AI dispatch dock (điểm ưu tiên) | `DispatchOptimizationService` |
| Dock tương thích hàng COLD/HAZMAT | `IsDockCompatible()` |
| Check-in / Check-out gate | `GateService` |
| Overstay alert (xe quá giờ) | `OverstayAlertWorker` |
| Tự động Invoice sau checkout | `InvoiceService` |

### ❌ Cần thêm
| Cần thêm | Lý do |
|----------|-------|
| `ServiceOrder.AssignedVehicleId` + `AssignedDriverId` | Biết xe/tài xế nào được phân công đi lấy hàng |
| `POST /api/dispatcher/orders/{id}/assign` | API dispatcher phân công xe cho đơn |
| Email thông báo tài xế: địa chỉ lấy hàng + loại hàng | `SendPickupAssignmentEmailAsync()` |
| Bước "Xác nhận hàng đủ" tại sân tiếp nhận | Trước khi điều phối xe dock vào lấy hàng |
| `🐛 Fix:` Check `IsBlacklisted` trong `BookingService.CreateBookingAsync()` | Hiện chỉ check trong GateService, xe blacklist vẫn tạo được booking |

---

## 🔗 Sơ đồ Entity

```
ServiceOrder ────── OrderLine (hàng hóa)
     │                   └── Sku
     │   [Luồng 1]
     ├── AssignedVehicleId → Vehicle (xe lấy hàng) ⚠️ cần thêm
     ├── AssignedDriverId  → Driver                ⚠️ cần thêm
     │
     └── SlotBooking ───── Vehicle (biển số xe)
              │               └── Driver
              │
              ├── GateLog         (CHECKIN / CHECKOUT)
              ├── VehicleDockSession (UNLOADING / LOADING)
              │       └── OverstayAlert
              └── Dock
                      └── Warehouse

ServiceOrder → Invoice → Payment → BankReconciliation
           └── ServiceFeedback (customer đánh giá)
```
