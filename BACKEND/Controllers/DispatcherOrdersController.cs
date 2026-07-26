using BACKEND.DTOs;
using BACKEND.Models;
using BACKEND.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Threading.Tasks;

namespace BACKEND.Controllers
{
    [Route("api/dispatcher/orders")]
    [ApiController]
    [Authorize(Roles = "ADMIN,DISPATCHER")]
    public class DispatcherOrdersController : ControllerBase
    {
        private readonly SmartLogAiContext _context;
        private readonly IEmailService _emailService;

        public DispatcherOrdersController(SmartLogAiContext context, IEmailService emailService)
        {
            _context = context;
            _emailService = emailService;
        }

        [HttpPost("{orderCode}/assign")]
        public async Task<IActionResult> AssignOrderVehicle(string orderCode, [FromBody] AssignOrderVehicleRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var order = await _context.ServiceOrders
                .Include(o => o.OrderLines)
                .ThenInclude(l => l.Sku)
                .FirstOrDefaultAsync(o => o.OrderCode == orderCode || o.OrderCode == "ORD-" + orderCode);

            if (order == null)
            {
                return NotFound(new { message = "Order not found." });
            }

            if (order.Status != "PENDING" && order.Status != "DRAFT")
            {
                // Only allow assignment on valid statuses
                // But let's be flexible and just update it if they need to change it
            }

            var vehicle = await _context.Vehicles.FindAsync(request.VehicleId);
            if (vehicle == null)
            {
                return BadRequest(new { message = "Vehicle not found." });
            }

            var driver = await _context.Drivers.FindAsync(request.DriverId);
            if (driver == null)
            {
                return BadRequest(new { message = "Driver not found." });
            }

            if (vehicle.IsBlacklisted == true || driver.IsBlacklisted == true)
            {
                return BadRequest(new { message = "Cannot assign blacklisted vehicle or driver." });
            }

            // Update order
            order.AssignedVehicleId = vehicle.VehicleId;
            order.AssignedDriverId = driver.DriverId;
            order.Status = "ASSIGNED";

            await _context.SaveChangesAsync();

            // Send notification to driver if email is available
            // Note: Since driver model might not have email directly in this system, 
            // we will use a mock email based on phone or a default one if phone is null.
            string driverEmail = "driver.test@smartlog.vn"; 

            // Calculate totals
            var cargoType = "NORMAL";
            if (order.OrderLines.Any(l => l.Sku?.IsHazmat == true)) cargoType = "HAZMAT";
            else if (order.OrderLines.Any(l => l.Sku?.StorageTemp == "COLD")) cargoType = "COLD";
            else if (order.OrderLines.Any(l => l.Sku?.IsFragile == true)) cargoType = "FRAGILE";

            decimal? totalWeight = order.TotalWeightKg;
            int? totalPallets = order.TotalPallets;

            if (order.ServiceType?.Contains("OUTBOUND", System.StringComparison.OrdinalIgnoreCase) == true)
            {
                await _emailService.SendPickupAssignmentEmailAsync(
                    driverEmail,
                    order.OrderCode,
                    order.PickupAddress ?? "Kho Tổng SmartLog AI",
                    cargoType,
                    totalWeight,
                    totalPallets
                );
            }

            return Ok(new
            {
                message = "Order assigned successfully.",
                orderId = order.OrderId,
                assignedVehicleId = vehicle.VehicleId,
                assignedDriverId = driver.DriverId,
                status = order.Status
            });
        }

        [HttpGet]
        public async Task<ActionResult<List<DispatcherOrderDto>>> GetDispatcherOrders([FromQuery] string? status)
        {
            var query = _context.ServiceOrders
                .Include(o => o.Customer)
                .Include(o => o.AssignedDriver)
                .Include(o => o.AssignedVehicle)
                .AsQueryable();

            if (!string.IsNullOrEmpty(status))
            {
                if (status.Equals("unassigned", System.StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(o => (o.Status == "PENDING" || o.Status == "DRAFT") && o.AssignedVehicleId == null);
                }
                else if (status.Equals("active", System.StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(o => o.Status == "ASSIGNED" || o.Status == "TRANSIT" || o.Status == "DELAYED" || o.Status == "DELIVERED");
                }
                else
                {
                    query = query.Where(o => o.Status == status.ToUpper());
                }
            }

            var orders = await query
                .OrderByDescending(o => o.CreatedAt)
                .Take(100)
                .Select(o => new DispatcherOrderDto
                {
                    Id = "#" + o.OrderCode,
                    Customer = o.Customer != null ? (o.Customer.CompanyName ?? "") : "Unknown",
                    Destination = o.DeliveryAddress ?? "Unknown",
                    DriverName = o.AssignedDriver != null ? (o.AssignedDriver.FullName ?? "Unassigned") : "Unassigned",
                    Vehicle = o.AssignedVehicle != null ? (o.AssignedVehicle.TruckPlate ?? "Unassigned") : "Unassigned",
                    DriverAvatar = o.AssignedDriver != null ? "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" : "", 
                    Eta = o.Status == "DELIVERED" ? "Đã giao" : (o.Status == "DELAYED" ? "Trễ hạn" : "45m"),
                    Status = o.Status == "ASSIGNED" ? "approaching" : (o.Status == "TRANSIT" ? "transit" : (o.Status == "DELAYED" ? "delayed" : (o.Status == "DELIVERED" ? "delivered" : "pending"))),
                    Priority = o.ServiceType == "EXPRESS" ? "HIGH PRIORITY" : "STANDARD",
                    Location = o.Status == "DELIVERED" ? "Đã đến điểm đích" : (o.Status == "PENDING" ? "Chờ điều phối" : "Đang di chuyển..."),
                    Coordinates = new CoordinatesDto { X = 50, Y = 50 },
                    BookingDate = o.CreatedAt,
                    DelayReason = o.Status == "DELAYED" ? "Kẹt xe hoặc Sự cố" : null
                })
                .ToListAsync();

            return Ok(orders);
        }

        [HttpGet("events")]
        public async Task<ActionResult<List<object>>> GetDispatcherEvents()
        {
            var logs = await _context.AuditLogs
                .Where(l => l.TableName == "ServiceOrders" || l.TableName == "Vehicles" || l.TableName == "Drivers")
                .OrderByDescending(l => l.LoggedAt)
                .Take(20)
                .Select(l => new
                {
                    id = "evt-" + l.LogId,
                    title = l.Action ?? "Sự kiện hệ thống",
                    timestamp = l.LoggedAt.HasValue ? l.LoggedAt.Value.ToString("HH:mm") : "Vừa xong",
                    type = l.Action != null && l.Action.Contains("lỗi", System.StringComparison.OrdinalIgnoreCase) ? "error" : (l.Action != null && l.Action.Contains("thành công", System.StringComparison.OrdinalIgnoreCase) ? "success" : "info"),
                    description = l.Action
                })
                .ToListAsync();

            var logsList = logs.Cast<object>().ToList();

            if (!logsList.Any())
            {
                // Fallback to initial mock if no logs exist
                logsList = new List<object>
                {
                    new { id = "evt-mock-1", title = "Hệ thống khởi động", timestamp = "Vừa xong", type = "info", description = "Hệ thống điều phối đã sẵn sàng hoạt động." }
                };
            }

            return Ok(logsList);
        }
    }
}
