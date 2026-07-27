using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using BACKEND.DTOs;
using BACKEND.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BACKEND.Controllers
{
    [ApiController]
    [Route("api/driver")]
    public class DriverSelfController : ControllerBase
    {
        private readonly IDriverSelfService _driverSelfService;

        public DriverSelfController(IDriverSelfService driverSelfService)
        {
            _driverSelfService = driverSelfService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst("sub")?.Value;

            if (int.TryParse(userIdClaim, out int userId))
            {
                return userId;
            }
            return 0;
        }

        /// <summary>Lấy thông tin profile + xe của tài xế đang đăng nhập</summary>
        [HttpGet("me")]
        public async Task<ActionResult<DriverProfileDto>> GetMyProfile()
        {
            var userId = GetCurrentUserId();
            if (userId == 0)
            {
                return Unauthorized(new { Message = "User identity missing" });
            }

            var profile = await _driverSelfService.GetMyProfileAsync(userId);
            if (profile == null)
            {
                return NotFound(new { Message = "Driver profile not found" });
            }

            return Ok(profile);
        }

        /// <summary>Danh sách đơn hàng được phân công cho Driver hôm nay</summary>
        [HttpGet("tasks")]
        public async Task<ActionResult<List<DriverTaskDto>>> GetMyTasks()
        {
            var userId = GetCurrentUserId();
            if (userId == 0)
            {
                return Unauthorized(new { Message = "User identity missing" });
            }

            var tasks = await _driverSelfService.GetMyTasksAsync(userId);
            return Ok(tasks);
        }

        /// <summary>Cập nhật trạng thái nhiệm vụ (EN_ROUTE_PICKUP, PICKED_UP, EN_ROUTE_WAREHOUSE)</summary>
        [HttpPatch("tasks/{orderId}/status")]
        public async Task<IActionResult> UpdateTaskStatus(int orderId, [FromBody] UpdateTaskStatusDto dto)
        {
            var userId = GetCurrentUserId();
            if (userId == 0)
            {
                return Unauthorized(new { Message = "User identity missing" });
            }

            if (dto == null || string.IsNullOrWhiteSpace(dto.Status))
            {
                return BadRequest(new { Message = "Status is required" });
            }

            var success = await _driverSelfService.UpdateTaskStatusAsync(userId, orderId, dto.Status);
            if (!success)
            {
                return BadRequest(new { Message = "Failed to update status. Either order not found, not assigned to you, or status invalid." });
            }

            return Ok(new { Message = $"Order status updated to {dto.Status.ToUpper()}" });
        }

        [HttpPost("tasks/{orderId:int}/confirm-pickup")]
        [RequestSizeLimit(10_000_000)]
        public async Task<IActionResult> ConfirmPickup(int orderId, [FromBody] ConfirmPickupDto dto)
        {
            var userId = GetCurrentUserId();
            if (userId == 0) return Unauthorized(new { Message = "User identity missing" });
            if (dto == null) return BadRequest(new { Message = "Confirmation data is required" });

            var result = await _driverSelfService.ConfirmPickupAsync(userId, orderId, dto);
            if (!result.Success) return BadRequest(new { result.Message });
            return Ok(new { result.Message, Status = "PICKED_UP" });
        }

        /// <summary>Danh sách SlotBooking vào kho hôm nay để lấy BookingCode xuất trình QR Code</summary>
        [HttpGet("bookings/today")]
        public async Task<ActionResult<List<DriverBookingDto>>> GetTodayBookings()
        {
            var userId = GetCurrentUserId();
            if (userId == 0)
            {
                return Unauthorized(new { Message = "User identity missing" });
            }

            var bookings = await _driverSelfService.GetTodayBookingsAsync(userId);
            return Ok(bookings);
        }

        /// <summary>Thông tin chi tiết xe được gán cho Driver</summary>
        [HttpGet("vehicle")]
        public async Task<ActionResult<DriverVehicleDto>> GetMyVehicle()
        {
            var userId = GetCurrentUserId();
            if (userId == 0)
            {
                return Unauthorized(new { Message = "User identity missing" });
            }

            var vehicle = await _driverSelfService.GetMyVehicleAsync(userId);
            if (vehicle == null)
            {
                return NotFound(new { Message = "No vehicle assigned to this driver" });
            }

            return Ok(vehicle);
        }
    }
}
