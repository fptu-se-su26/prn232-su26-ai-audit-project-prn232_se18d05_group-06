using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BACKEND.DTOs;
using BACKEND.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace BACKEND.Services
{
    public class DriverSelfService : IDriverSelfService
    {
        private readonly SmartLogAiContext _context;
        private readonly ILogger<DriverSelfService> _logger;

        // Trạng thái hợp lệ Driver được phép cập nhật
        private static readonly HashSet<string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
        {
            "EN_ROUTE_PICKUP",
            "EN_ROUTE_WAREHOUSE"
        };

        public DriverSelfService(SmartLogAiContext context, ILogger<DriverSelfService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<DriverProfileDto?> GetMyProfileAsync(int userId)
        {
            var driver = await _context.Drivers
                .Include(d => d.Vehicles)
                .FirstOrDefaultAsync(d => d.UserId == userId);

            if (driver == null) return null;

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var tasksToday = await _context.ServiceOrders
                .CountAsync(o => o.AssignedDriverId == driver.DriverId
                              && o.CreatedAt.HasValue
                              && DateOnly.FromDateTime(o.CreatedAt.Value) == today);

            var completedToday = await _context.ServiceOrders
                .CountAsync(o => o.AssignedDriverId == driver.DriverId
                              && o.Status == "DELIVERED"
                              && o.DeliveredAt.HasValue
                              && DateOnly.FromDateTime(o.DeliveredAt.Value) == today);

            // Xe mặc định được gán (lấy xe đầu tiên có DefaultDriverId = driverId)
            var assignedVehicle = await _context.Vehicles
                .FirstOrDefaultAsync(v => v.DefaultDriverId == driver.DriverId && v.Status == "ACTIVE");

            return new DriverProfileDto
            {
                DriverId = driver.DriverId,
                DriverCode = driver.DriverCode,
                FullName = driver.FullName,
                Phone = driver.Phone,
                Email = driver.Email,
                LicenseNo = driver.LicenseNo,
                LicenseExpiry = driver.LicenseExpiry,
                LicenseExpired = driver.LicenseExpiry.HasValue && driver.LicenseExpiry.Value < today,
                IsActive = driver.IsActive,
                TasksToday = tasksToday,
                CompletedToday = completedToday,
                AssignedVehicle = assignedVehicle != null ? MapVehicle(assignedVehicle) : null
            };
        }

        public async Task<List<DriverTaskDto>> GetMyTasksAsync(int userId)
        {
            var driver = await _context.Drivers.FirstOrDefaultAsync(d => d.UserId == userId);
            if (driver == null) return new List<DriverTaskDto>();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            var orders = await _context.ServiceOrders
                .Include(o => o.Customer)
                .Include(o => o.OrderLines).ThenInclude(l => l.Sku)
                .Include(o => o.PickupConfirmation)
                .Where(o => o.AssignedDriverId == driver.DriverId
                         && o.Status != "DELIVERED"
                         && o.Status != "CANCELLED"
                         && (o.PickupScheduledAt == null
                             || DateOnly.FromDateTime(o.PickupScheduledAt.Value) == today
                             || o.Status == "EN_ROUTE_PICKUP"
                             || o.Status == "PICKED_UP"
                             || o.Status == "EN_ROUTE_WAREHOUSE"))
                .OrderByDescending(o => o.Priority)
                .ThenBy(o => o.PickupScheduledAt)
                .ToListAsync();

            return orders.Select(o => new DriverTaskDto
            {
                OrderId = o.OrderId,
                OrderCode = o.OrderCode,
                PickupAddress = o.PickupAddress,
                PickupLat = o.PickupLat,
                PickupLng = o.PickupLng,
                DeliveryAddress = o.DeliveryAddress,
                TotalWeightKg = o.TotalWeightKg,
                TotalCbm = o.TotalCbm,
                TotalPallets = o.TotalPallets,
                Status = o.Status,
                Priority = o.Priority,
                PickupScheduledAt = o.PickupScheduledAt,
                CustomerName = o.Customer?.CompanyName ?? o.Customer?.ContactName ?? "Khách hàng",
                CustomerPhone = o.Customer?.Phone,
                CargoNotes = BuildCargoNotes(o.OrderLines.ToList()),
                PickupConfirmed = o.PickupConfirmation != null,
                PickupConfirmedAt = o.PickupConfirmation != null ? o.PickupConfirmation.ConfirmedAt : null,
                OrderItems = o.OrderLines.Select(l => new DriverOrderItemDto
                {
                    LineId = l.LineId,
                    SkuCode = l.Sku?.Skucode ?? $"SKU-{l.Skuid}",
                    ProductName = l.Sku?.ProductName ?? l.ProductDesc ?? "Hàng hoá khai báo",
                    Quantity = l.Quantity,
                    Unit = "Cái",
                    WeightKg = l.WeightKg,
                    Note = l.ProductDesc
                }).ToList()
            }).ToList();
        }

        public async Task<bool> UpdateTaskStatusAsync(int userId, int orderId, string newStatus)
        {
            if (!AllowedStatuses.Contains(newStatus))
            {
                _logger.LogWarning("Driver {UserId} tried to set invalid status '{Status}' on order {OrderId}", userId, newStatus, orderId);
                return false;
            }

            var driver = await _context.Drivers.FirstOrDefaultAsync(d => d.UserId == userId);
            if (driver == null) return false;

            var order = await _context.ServiceOrders
                .Include(o => o.PickupConfirmation)
                .Include(o => o.SlotBookings)
                .FirstOrDefaultAsync(o => o.OrderId == orderId && o.AssignedDriverId == driver.DriverId);

            if (order == null) return false;
            if (newStatus.Equals("EN_ROUTE_WAREHOUSE", StringComparison.OrdinalIgnoreCase) &&
                (order.PickupConfirmation == null || !order.SlotBookings.Any(b => b.Status != "CANCELLED")))
            {
                _logger.LogWarning("Driver {UserId} tried to depart for warehouse before pickup confirmation/slot booking on order {OrderId}", userId, orderId);
                return false;
            }

            order.Status = newStatus.ToUpper();
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<(bool Success, string Message)> ConfirmPickupAsync(int userId, int orderId, ConfirmPickupDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.SignatureDataUrl) ||
                !dto.SignatureDataUrl.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase))
                return (false, "Chữ ký điện tử là bắt buộc.");

            if (string.IsNullOrWhiteSpace(dto.CargoPhotoDataUrl) ||
                !dto.CargoPhotoDataUrl.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase))
                return (false, "Ảnh hàng hóa là bắt buộc.");

            // Keep request/database size bounded (roughly 5 MB per image after base64 encoding).
            if (dto.SignatureDataUrl.Length > 1_500_000 || dto.CargoPhotoDataUrl.Length > 7_000_000)
                return (false, "Ảnh hoặc chữ ký vượt quá dung lượng cho phép.");

            var driver = await _context.Drivers.FirstOrDefaultAsync(d => d.UserId == userId);
            if (driver == null) return (false, "Không tìm thấy hồ sơ tài xế.");

            var order = await _context.ServiceOrders
                .Include(o => o.PickupConfirmation)
                .FirstOrDefaultAsync(o => o.OrderId == orderId && o.AssignedDriverId == driver.DriverId);
            if (order == null) return (false, "Đơn hàng không tồn tại hoặc không được giao cho tài xế này.");
            if (order.PickupConfirmation != null) return (false, "Đơn hàng đã được xác nhận lấy hàng.");
            if (order.Status != "DISPATCHED" && order.Status != "EN_ROUTE_PICKUP")
                return (false, "Chỉ có thể xác nhận khi đang thực hiện nhiệm vụ lấy hàng.");

            var now = DateTime.UtcNow;
            _context.PickupConfirmations.Add(new PickupConfirmation
            {
                OrderId = order.OrderId,
                DriverId = driver.DriverId,
                SignatureDataUrl = dto.SignatureDataUrl,
                CargoPhotoDataUrl = dto.CargoPhotoDataUrl,
                ConfirmedAt = now
            });
            order.Status = "PICKED_UP";
            await _context.SaveChangesAsync();
            return (true, "Đã xác nhận lấy hàng. Dispatcher có thể đặt lịch xe vào kho.");
        }

        public async Task<List<DriverBookingDto>> GetTodayBookingsAsync(int userId)
        {
            var driver = await _context.Drivers.FirstOrDefaultAsync(d => d.UserId == userId);
            if (driver == null) return new List<DriverBookingDto>();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);

            var bookings = await _context.SlotBookings
                .Include(b => b.Dock)
                .Include(b => b.Vehicle)
                .Include(b => b.Order)
                .Where(b => b.DriverId == driver.DriverId
                         && b.ScheduledDate == today
                         && b.Status != "CANCELLED"
                         && b.Status != "COMPLETED")
                .OrderBy(b => b.ScheduledStart)
                .ToListAsync();

            // Lấy tên kho
            var warehouseIds = bookings.Select(b => b.WarehouseId).Distinct().ToList();
            var warehouses = await _context.Warehouses
                .Where(w => warehouseIds.Contains(w.WarehouseId))
                .ToDictionaryAsync(w => w.WarehouseId, w => w.WarehouseName);

            return bookings.Select(b => new DriverBookingDto
            {
                BookingId = b.BookingId,
                BookingCode = b.BookingCode,
                WarehouseName = warehouses.TryGetValue(b.WarehouseId, out var wn) ? wn : null,
                DockCode = b.Dock?.DockCode,
                DockName = b.Dock?.DockName,
                ScheduledDate = b.ScheduledDate,
                ScheduledStart = b.ScheduledStart,
                ScheduledEnd = b.ScheduledEnd,
                Status = b.Status,
                BookingType = b.BookingType,
                OrderCode = b.Order?.OrderCode,
                VehiclePlate = b.Vehicle?.TruckPlate ?? b.AlprPlate ?? string.Empty
            }).ToList();
        }

        public async Task<DriverVehicleDto?> GetMyVehicleAsync(int userId)
        {
            var driver = await _context.Drivers.FirstOrDefaultAsync(d => d.UserId == userId);
            if (driver == null) return null;

            var vehicle = await _context.Vehicles
                .FirstOrDefaultAsync(v => v.DefaultDriverId == driver.DriverId && v.Status == "ACTIVE");

            return vehicle != null ? MapVehicle(vehicle) : null;
        }

        // ─── Helpers ────────────────────────────────────────────────────────────

        private static DriverVehicleDto MapVehicle(Vehicle v)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            return new DriverVehicleDto
            {
                VehicleId = v.VehicleId,
                TruckPlate = v.TruckPlate ?? string.Empty,
                VehicleType = v.VehicleType,
                Brand = v.OwnerName,
                Model = v.TrailerPlate,
                MaxLoadKg = v.MaxWeightTon.HasValue ? v.MaxWeightTon.Value * 1000 : null,
                InspectionExpiry = v.InspectionExpiry,
                InspectionExpired = v.InspectionExpiry.HasValue && v.InspectionExpiry.Value < today,
                Status = v.Status
            };
        }

        private static List<string> BuildCargoNotes(List<OrderLine> lines)
        {
            var notes = new List<string>();
            if (lines.Any(l => l.Sku?.IsHazmat == true)) notes.Add("⚠️ Hàng nguy hiểm (HAZMAT)");
            if (lines.Any(l => l.Sku?.IsFragile == true)) notes.Add("⚠️ Hàng dễ vỡ — giữ cẩn thận");
            if (lines.Any(l => l.Sku?.IsHeavy == true)) notes.Add("⚠️ Hàng nặng — cần thiết bị nâng");
            if (lines.Any(l => l.Sku?.StorageTemp == "COLD" || l.Sku?.StorageTemp == "CHILLED"))
                notes.Add("❄️ Hàng lạnh — giữ nhiệt độ");
            return notes;
        }
    }
}
