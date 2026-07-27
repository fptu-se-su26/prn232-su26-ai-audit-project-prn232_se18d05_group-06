namespace BACKEND.DTOs;

/// <summary>
/// UC011 - Stock Ledger Tracking
/// DTO trả về cho API tra cứu lịch sử biến động tồn kho.
/// </summary>
public class StockLedgerDto
{
    public long LedgerId { get; set; }
    public int Skuid { get; set; }
    public string? Skucode { get; set; }
    public string? ProductName { get; set; }
    public string? CustomerName { get; set; }
    public int? BinId { get; set; }
    public string? BinCode { get; set; }
    public string? ZoneName { get; set; }
    public string? WarehouseName { get; set; }
    public string TxnType { get; set; } = null!;
    public int Qty { get; set; }
    public int QtyBefore { get; set; }
    public int QtyAfter { get; set; }
    public string? RefType { get; set; }
    public int? RefId { get; set; }
    public string? RefCode { get; set; }
    public string? Note { get; set; }
    public int? CreatedBy { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime? CreatedAt { get; set; }
}

/// <summary>
/// Bộ lọc khi tra cứu Stock Ledger.
/// </summary>
public class StockLedgerFilterDto
{
    public string? Skucode { get; set; }
    public int? Skuid { get; set; }
    public int? BinId { get; set; }
    public int? WarehouseId { get; set; }
    public string? TxnType { get; set; }
    public string? RefType { get; set; }
    public DateTime? DateFrom { get; set; }
    public DateTime? DateTo { get; set; }
    public int? CreatedBy { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}

/// <summary>
/// Kết quả trang hoá cho StockLedger.
/// </summary>
public class StockLedgerPagedResultDto
{
    public List<StockLedgerDto> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    public bool HasPreviousPage => PageNumber > 1;
    public bool HasNextPage => PageNumber < TotalPages;
}

/// <summary>
/// Tổng hợp biến động: tổng IN, OUT, NET theo filter hiện tại.
/// </summary>
public class StockLedgerSummaryDto
{
    public int TotalIn { get; set; }
    public int TotalOut { get; set; }
    public int NetChange => TotalIn - TotalOut;
    public int TransactionCount { get; set; }
    public Dictionary<string, int> ByTxnType { get; set; } = new();
}

/// <summary>
/// Tham chiếu nhanh tới 1 phiếu gốc (OutboundOrder, InboundOrder, StockTransfer, StockWriteOff).
/// </summary>
public class StockLedgerRefDto
{
    public string RefType { get; set; } = null!;
    public int RefId { get; set; }
    public string? RefCode { get; set; }
    public string? Status { get; set; }
    public DateTime? CreatedAt { get; set; }
}
