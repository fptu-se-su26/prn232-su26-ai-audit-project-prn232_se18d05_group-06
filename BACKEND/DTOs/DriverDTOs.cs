using System;
using System.Collections.Generic;

namespace BACKEND.DTOs
{
    // Profile của Driver khi đăng nhập
    public class DriverProfileDto
    {
        public int DriverId { get; set; }
        public string DriverCode { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string LicenseNo { get; set; } = string.Empty;
        public DateOnly? LicenseExpiry { get; set; }
        public bool LicenseExpired { get; set; }
        public bool? IsActive { get; set; }
        public DriverVehicleDto? AssignedVehicle { get; set; }
        public int TasksToday { get; set; }
        public int CompletedToday { get; set; }
    }

    // Thông tin xe được gán cho Driver
    public class DriverVehicleDto
    {
        public int VehicleId { get; set; }
        public string TruckPlate { get; set; } = string.Empty;
        public string? VehicleType { get; set; }
        public string? Brand { get; set; }
        public string? Model { get; set; }
        public decimal? MaxLoadKg { get; set; }
        public DateOnly? InspectionExpiry { get; set; }
        public bool InspectionExpired { get; set; }
        public string? Status { get; set; }
    }

    // Nhiệm vụ (đơn hàng được phân công cho Driver hôm nay)
    public class DriverTaskDto
    {
        public int OrderId { get; set; }
        public string OrderCode { get; set; } = string.Empty;
        public string? PickupAddress { get; set; }
        public decimal? PickupLat { get; set; }
        public decimal? PickupLng { get; set; }
        public string? DeliveryAddress { get; set; }
        public decimal? TotalWeightKg { get; set; }
        public decimal? TotalCbm { get; set; }
        public int? TotalPallets { get; set; }
        public string? Status { get; set; }
        public string? Priority { get; set; }
        public DateTime? PickupScheduledAt { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string? CustomerPhone { get; set; }
        public List<string> CargoNotes { get; set; } = new();
        public List<DriverOrderItemDto> OrderItems { get; set; } = new();
        public bool PickupConfirmed { get; set; }
        public DateTime? PickupConfirmedAt { get; set; }
    }

    public class DriverOrderItemDto
    {
        public int LineId { get; set; }
        public string SkuCode { get; set; } = string.Empty;
        public string ProductName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public string? Unit { get; set; }
        public decimal? WeightKg { get; set; }
        public string? Note { get; set; }
    }

    // Cập nhật trạng thái nhiệm vụ
    public class UpdateTaskStatusDto
    {
        public string Status { get; set; } = string.Empty; // EN_ROUTE_PICKUP, PICKED_UP, EN_ROUTE_WAREHOUSE
    }

    public class ConfirmPickupDto
    {
        public string SignatureDataUrl { get; set; } = string.Empty;
        public string CargoPhotoDataUrl { get; set; } = string.Empty;
    }

    // Booking vào kho hôm nay (để Driver lấy QR Code)
    public class DriverBookingDto
    {
        public int BookingId { get; set; }
        public string BookingCode { get; set; } = string.Empty;
        public string? WarehouseName { get; set; }
        public string? DockCode { get; set; }
        public string? DockName { get; set; }
        public DateOnly ScheduledDate { get; set; }
        public TimeOnly ScheduledStart { get; set; }
        public TimeOnly ScheduledEnd { get; set; }
        public string? Status { get; set; }
        public string? BookingType { get; set; }
        public string? OrderCode { get; set; }
        public string VehiclePlate { get; set; } = string.Empty;
        // BookingCode được dùng để frontend tự render QR
    }

    // Dispatcher gán xe + tài xế cho đơn lấy hàng
    public class AssignOrderToDriverDto
    {
        public int VehicleId { get; set; }
        public int DriverId { get; set; }
        public DateTime? PickupScheduledAt { get; set; }
    }

    // Response sau khi assign
    public class AssignOrderResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public int OrderId { get; set; }
        public string OrderCode { get; set; } = string.Empty;
        public string DriverName { get; set; } = string.Empty;
        public string VehiclePlate { get; set; } = string.Empty;
        public string NewStatus { get; set; } = string.Empty;
    }
}
