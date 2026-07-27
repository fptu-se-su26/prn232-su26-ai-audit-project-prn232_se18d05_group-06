namespace BACKEND.DTOs;

/// <summary>
/// Một dòng tồn kho — dùng cho bảng "Inventory Management" của role Warehouse.
/// Mỗi dòng đại diện cho 1 lô (SKU + bin + batch) chứ không phải summary toàn SKU.
/// </summary>
public class InventoryRowDto
{
    public long InventoryId { get; set; }
    public int Skuid { get; set; }
    public string Skucode { get; set; } = null!;
    public string ProductName { get; set; } = null!;
    public string? CategoryName { get; set; }
    public string? CustomerName { get; set; }

    public int BinId { get; set; }
    public string BinCode { get; set; } = null!;
    public string? ShelfCode { get; set; }
    public string? ZoneName { get; set; }
    public int? ZoneId { get; set; }
    public int WarehouseId { get; set; }
    public string WarehouseName { get; set; } = null!;

    public int Quantity { get; set; }
    public string? BatchNo { get; set; }
    public DateOnly? InboundDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public DateOnly? LastCountDate { get; set; }
    public int? SafetyMinQty { get; set; }

    /// <summary>IN_STOCK | LOW_STOCK | OUT_OF_STOCK | OVERSTOCK | EXPIRING_SOON.</summary>
    public string Status { get; set; } = "IN_STOCK";

    /// <summary>Số ngày kể từ ngày nhập (proxy cho "Last Updated").</summary>
    public int? DaysInStock { get; set; }
}

/// <summary>
/// Bộ lọc + phân trang cho danh sách tồn kho.
/// Status là danh sách cho phép filter nhiều giá trị cùng lúc (vd: ["LOW_STOCK","EXPIRING_SOON"]).
/// </summary>
public class InventoryFilterDto
{
    public string? Skucode { get; set; }
    public string? ProductName { get; set; }
    public int? CategoryId { get; set; }
    public int? CustomerId { get; set; }
    public int? WarehouseId { get; set; }
    public int? ZoneId { get; set; }
    public int? BinId { get; set; }

    /// <summary>Cho phép nhận mảng các status: IN_STOCK | LOW_STOCK | OUT_OF_STOCK | OVERSTOCK | EXPIRING_SOON.</summary>
    public string[]? Statuses { get; set; }

    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}

public class InventoryPagedResultDto
{
    public List<InventoryRowDto> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling((double)TotalCount / PageSize);
    public bool HasPreviousPage => PageNumber > 1;
    public bool HasNextPage => PageNumber < TotalPages;
}

/// <summary>
/// KPI cho trang Inventory:
/// - TotalProducts: tổng số SKU active đang có tồn.
/// - OverstockItems: SKU có qty > safetyMinQty * 1.5 (config được).
/// - LowStockItems: SKU có qty > 0 nhưng qty < safetyMinQty.
/// - OutOfStockItems: SKU có qty == 0.
/// - ExpiringSoonItems: SKU có lô sắp hết hạn trong vòng 30 ngày.
/// </summary>
public class InventoryKpiSummaryDto
{
    public int TotalProducts { get; set; }
    public int OverstockItems { get; set; }
    public int LowStockItems { get; set; }
    public int OutOfStockItems { get; set; }
    public int ExpiringSoonItems { get; set; }
}

/// <summary>
/// Tổng hợp tồn kho của 1 SKU — dùng cho drawer chi tiết.
/// Gồm tổng qty, số bin đang chứa, giá trị tồn (nếu tính được).
/// </summary>
public class SkuStockSummaryDto
{
    public int Skuid { get; set; }
    public string Skucode { get; set; } = null!;
    public string ProductName { get; set; } = null!;
    public int TotalQuantity { get; set; }
    public int BinsOccupied { get; set; }
    public List<SkuBinBreakdownDto> BinBreakdown { get; set; } = new();

    /// <summary>Trong khoảng [ExpiryWarningDays] tới có lô nào hết hạn không?</summary>
    public int ExpiringBatches { get; set; }
}

public class SkuBinBreakdownDto
{
    public int BinId { get; set; }
    public string BinCode { get; set; } = null!;
    public string? ZoneName { get; set; }
    public string WarehouseName { get; set; } = null!;
    public int Quantity { get; set; }
    public string? BatchNo { get; set; }
    public DateOnly? InboundDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
}
