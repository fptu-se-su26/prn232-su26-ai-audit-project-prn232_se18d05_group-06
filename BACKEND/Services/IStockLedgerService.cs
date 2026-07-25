using BACKEND.DTOs;

namespace BACKEND.Services;

/// <summary>
/// UC011 - Stock Ledger Tracking Service.
/// Tra cứu lịch sử biến động tồn kho: nhập kho, xuất kho, chuyển vị trí, kiểm kê, điều chỉnh.
/// </summary>
public interface IStockLedgerService
{
    /// <summary>Lấy danh sách ledger phân trang, hỗ trợ filter nhiều chiều.</summary>
    Task<StockLedgerPagedResultDto> GetLedgerAsync(StockLedgerFilterDto filter, int? currentUserId, string? currentRole);

    /// <summary>Tổng hợp IN/OUT/NET theo filter hiện tại.</summary>
    Task<StockLedgerSummaryDto> GetSummaryAsync(StockLedgerFilterDto filter, int? currentUserId, string? currentRole);

    /// <summary>Tra cứu 1 dòng ledger theo Id.</summary>
    Task<StockLedgerDto?> GetByIdAsync(long ledgerId, int? currentUserId, string? currentRole);

    /// <summary>Tra cứu tham chiếu gốc (OutboundOrder, InboundOrder, StockTransfer, StockWriteOff).</summary>
    Task<StockLedgerRefDto?> GetReferenceAsync(string refType, int refId);

    /// <summary>Lấy toàn bộ ledger của 1 SKU (để dùng cho SKU detail page).</summary>
    Task<List<StockLedgerDto>> GetBySkuAsync(int skuid, int top = 100);
}
