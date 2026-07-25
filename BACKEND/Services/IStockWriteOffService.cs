using BACKEND.DTOs;

namespace BACKEND.Services;

public interface IStockWriteOffService
{
    /// <summary>Lấy danh sách SKU + Bin có tồn kho phục vụ form tạo phiếu.</summary>
    Task<StockWriteOffOptionsDto> GetOptionsAsync();

    /// <summary>Lấy danh sách phiếu phân trang (lọc theo status).</summary>
    Task<StockWriteOffPagedResultDto> GetListAsync(string? status, int page, int pageSize);

    /// <summary>Lấy chi tiết một phiếu kèm thông tin liên quan.</summary>
    Task<StockWriteOffResponseDto?> GetByIdAsync(int id);

    /// <summary>Tạo phiếu xử lý hàng hỏng (W&F). Status = PENDING.</summary>
    Task<StockWriteOffResponseDto> CreateAsync(CreateStockWriteOffRequestDto request, int? userId);

    /// <summary>Admin duyệt phiếu: giảm Inventory (FIFO) + ghi StockLedger + AuditLog.</summary>
    Task<StockWriteOffResponseDto> ApproveAsync(int id, ApproveWriteOffRequestDto request, int? userId);

    /// <summary>Admin từ chối phiếu. Không thay đổi tồn kho.</summary>
    Task<StockWriteOffResponseDto> RejectAsync(int id, RejectWriteOffRequestDto request, int? userId);
}
