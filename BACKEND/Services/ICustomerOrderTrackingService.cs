using BACKEND.DTOs;

namespace BACKEND.Services
{
    public interface ICustomerOrderTrackingService
    {
        Task<List<CustomerOrderSummaryDto>> GetCustomerOrdersAsync(int currentUserId, bool paidOnly = false);
        Task<CustomerOrderTrackingResponse> GetOrderTrackingAsync(int orderId, int currentUserId);
    }
}
