using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BACKEND.DTOs;
using BACKEND.Models;
using BACKEND.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace BACKEND.Controllers
{
    [ApiController]
    [Route("api/dispatcher/orders")]
    public class DispatcherOrdersController : ControllerBase
    {
        private readonly SmartLogAiContext _context;
        private readonly IEmailService _emailService;
        private readonly ILogger<DispatcherOrdersController> _logger;

        public DispatcherOrdersController(
            SmartLogAiContext context,
            IEmailService emailService,
            ILogger<DispatcherOrdersController> logger)
        {
            _context = context;
            _emailService = emailService;
            _logger = logger;
        }

        /// <summary>Lấy danh sách đơn hàng đã thanh toán (CONFIRMED/SCHEDULED/DISPATCHED) để Dispatcher quản lý</summary>
        [HttpGet]
        public async Task<IActionResult> GetOrdersForDispatcher([FromQuery] string? status)
        {
            var query = _context.ServiceOrders
                .Include(o => o.Customer)
                .Include(o => o.AssignedVehicle)
                .Include(o => o.AssignedDriver)
                    .ThenInclude(d => d.User)
                .Include(o => o.OrderLines).ThenInclude(l => l.Sku)
                .Include(o => o.PickupConfirmation)
                .AsNoTracking();

            if (!string.IsNullOrWhiteSpace(status))
            {
                query = query.Where(o => o.Status == status.Trim().ToUpper());
            }

            var orders = await query
                .OrderByDescending(o => o.CreatedAt)
                .Select(o => new
                {
                    o.OrderId,
                    o.OrderCode,
                    CustomerName = o.Customer.CompanyName ?? o.Customer.ContactName,
                    o.ServiceType,
                    o.PickupAddress,
                    o.PickupLat,
                    o.PickupLng,
                    o.DeliveryAddress,
                    o.TotalWeightKg,
                    o.TotalCbm,
                    o.TotalPallets,
                    o.Status,
                    o.Priority,
                    o.PickupScheduledAt,
                    AssignedVehiclePlate = o.AssignedVehicle != null ? o.AssignedVehicle.TruckPlate : null,
                    AssignedDriverName = o.AssignedDriver != null ? o.AssignedDriver.FullName : null,
                    AssignedDriverEmail = o.AssignedDriver != null
                        ? (o.AssignedDriver.Email ?? o.AssignedDriver.User!.Email)
                        : null,
                    AssignedDriverId = o.AssignedDriverId,
                    AssignedVehicleId = o.AssignedVehicleId,
                    PickupConfirmed = o.PickupConfirmation != null,
                    PickupConfirmedAt = o.PickupConfirmation != null ? o.PickupConfirmation.ConfirmedAt : (DateTime?)null,
                    OrderItems = o.OrderLines.Select(line => new
                    {
                        line.LineId,
                        SkuCode = line.Sku != null ? line.Sku.Skucode : $"SKU-{line.Skuid}",
                        ProductName = line.Sku != null
                            ? line.Sku.ProductName
                            : (line.ProductDesc ?? "Hàng hóa khai báo"),
                        line.Quantity,
                        Unit = "Cái",
                        line.WeightKg,
                        Note = line.ProductDesc
                    }).ToList(),
                    o.CreatedAt
                })
                .ToListAsync();

            return Ok(orders);
        }

        /// <summary>Dispatcher phân công xe và tài xế đi lấy hàng tại nhà customer</summary>
        [HttpPost("{orderId:int}/assign")]
        public async Task<ActionResult<AssignOrderResponseDto>> AssignOrder(int orderId, [FromBody] AssignOrderToDriverDto dto)
        {
            var order = await _context.ServiceOrders
                .Include(o => o.Customer)
                .FirstOrDefaultAsync(o => o.OrderId == orderId);

            if (order == null)
            {
                return NotFound(new AssignOrderResponseDto
                {
                    Success = false,
                    Message = $"ServiceOrder with ID {orderId} not found."
                });
            }

            var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.VehicleId == dto.VehicleId);
            if (vehicle == null)
            {
                return BadRequest(new AssignOrderResponseDto
                {
                    Success = false,
                    Message = $"Vehicle with ID {dto.VehicleId} not found."
                });
            }

            var driver = await _context.Drivers.FirstOrDefaultAsync(d => d.DriverId == dto.DriverId);
            if (driver == null)
            {
                return BadRequest(new AssignOrderResponseDto
                {
                    Success = false,
                    Message = $"Driver with ID {dto.DriverId} not found."
                });
            }

            if (vehicle.DefaultDriverId != driver.DriverId)
            {
                return BadRequest(new AssignOrderResponseDto
                {
                    Success = false,
                    Message = $"Xe {vehicle.TruckPlate} không được gắn với tài xế {driver.FullName}."
                });
            }

            order.AssignedVehicleId = dto.VehicleId;
            order.AssignedDriverId = dto.DriverId;
            order.PickupScheduledAt = dto.PickupScheduledAt ?? DateTime.UtcNow.AddHours(2);
            order.Status = "DISPATCHED";

            await _context.SaveChangesAsync();

            // Gửi email thông báo cho tài xế nếu có email
            var driverEmail = driver.Email ?? driver.User?.Email;
            if (!string.IsNullOrWhiteSpace(driverEmail))
            {
                try
                {
                    var pickupTimeStr = order.PickupScheduledAt.Value.ToString("HH:mm dd/MM/yyyy");
                    var emailBody = $@"
                    <h2>Nhiệm vụ đi lấy hàng mới — SmartLog AI</h2>
                    <p>Chào <b>{driver.FullName}</b>,</p>
                    <p>Bạn đã được phân công thực hiện chuyến lấy hàng với thông tin sau:</p>
                    <ul>
                        <li><b>Mã đơn hàng:</b> {order.OrderCode}</li>
                        <li><b>Khách hàng:</b> {order.Customer?.CompanyName ?? order.Customer?.ContactName}</li>
                        <li><b>Địa chỉ lấy hàng:</b> {order.PickupAddress}</li>
                        <li><b>Số lượng / Trọng lượng:</b> {order.TotalWeightKg} kg ({order.TotalPallets} pallet)</li>
                        <li><b>Biển số xe:</b> {vehicle.TruckPlate}</li>
                        <li><b>Thời gian dự kiến:</b> {pickupTimeStr}</li>
                    </ul>
                    <p>Vui lòng đăng nhập ứng dụng Driver để cập nhật trạng thái chuyến đi.</p>
                    <br/><p>SmartLog AI Logistics Team</p>";

                    await _emailService.SendEmailAsync(driverEmail, $"[SmartLog AI] Nhiệm vụ đi lấy hàng - Mã: {order.OrderCode}", emailBody);
                    _logger.LogInformation("Sent assignment email for order {OrderCode} to driver {Email}", order.OrderCode, driverEmail);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to send assignment email to driver {DriverId}", driver.DriverId);
                }
            }

            return Ok(new AssignOrderResponseDto
            {
                Success = true,
                Message = $"Order {order.OrderCode} successfully assigned to driver {driver.FullName} (Vehicle {vehicle.TruckPlate}).",
                OrderId = order.OrderId,
                OrderCode = order.OrderCode,
                DriverName = driver.FullName,
                VehiclePlate = vehicle.TruckPlate ?? "N/A",
                NewStatus = "DISPATCHED"
            });
        }
    }
}
