using System.Collections.Generic;
using System.Threading.Tasks;
using BACKEND.DTOs;

namespace BACKEND.Services
{
    public interface IDriverSelfService
    {
        /// <summary>Lấy profile + xe được gán của Driver hiện tại</summary>
        Task<DriverProfileDto?> GetMyProfileAsync(int userId);

        /// <summary>Danh sách đơn hàng được Dispatcher phân công cho Driver hôm nay</summary>
        Task<List<DriverTaskDto>> GetMyTasksAsync(int userId);

        /// <summary>Cập nhật trạng thái đơn hàng (EN_ROUTE_PICKUP, PICKED_UP, EN_ROUTE_WAREHOUSE)</summary>
        Task<bool> UpdateTaskStatusAsync(int userId, int orderId, string newStatus);

        Task<(bool Success, string Message)> ConfirmPickupAsync(int userId, int orderId, ConfirmPickupDto dto);

        /// <summary>SlotBooking vào kho hôm nay (để lấy BookingCode hiển thị QR)</summary>
        Task<List<DriverBookingDto>> GetTodayBookingsAsync(int userId);

        /// <summary>Thông tin xe được gán cho Driver</summary>
        Task<DriverVehicleDto?> GetMyVehicleAsync(int userId);
    }
}
