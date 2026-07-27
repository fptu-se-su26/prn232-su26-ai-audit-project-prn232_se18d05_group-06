namespace BACKEND.DTOs;

/// <summary>
/// Tổng hợp dữ liệu cho màn hình Warehouse Dashboard (Overview tab).
/// Được load bằng 1 endpoint duy nhất để FE đỡ phải orchestrate nhiều request.
/// </summary>
public class WarehouseOverviewDto
{
    public WarehouseOverviewKpiDto Kpi { get; set; } = new();
    public WarehouseOverviewLayoutDto Layout { get; set; } = new();
    public List<WarehouseOverviewRecentItemDto> RecentInbound { get; set; } = new();
    public List<WarehouseOverviewRecentItemDto> RecentOutbound { get; set; } = new();
    public List<WarehouseOverviewBookingItemDto> RecentBookings { get; set; } = new();
    public List<WarehouseOverviewDockDto> Docks { get; set; } = new();
    public List<WarehouseOverviewAlertDto> ExpiringBatches { get; set; } = new();
    public List<WarehouseOverviewAlertDto> OverstayAlerts { get; set; } = new();
    public DateTime GeneratedAt { get; set; }
}

public class WarehouseOverviewKpiDto
{
    public int TotalProducts { get; set; }
    public int OverstockItems { get; set; }
    public int LowStockItems { get; set; }
    public int OutOfStockItems { get; set; }
    public int ExpiringSoonItems { get; set; }

    /// <summary>Tổng số lô tồn đang còn số lượng.</summary>
    public int ActiveLots { get; set; }

    /// <summary>Số dock đang bận (Status = OCCUPIED/FULL/IN_USE).</summary>
    public int ActiveDocks { get; set; }

    /// <summary>Số booking đang xử lý trong hôm nay (SCHEDULED + CHECKED_IN + IN_PROGRESS).</summary>
    public int TodayActiveBookings { get; set; }
}

public class WarehouseOverviewLayoutDto
{
    public int MapId { get; set; }
    public int CanvasWidth { get; set; }
    public int CanvasHeight { get; set; }
    public string? MapName { get; set; }
    public List<WarehouseLayoutObjectDto> Objects { get; set; } = new();

    /// <summary>Đếm nhanh bin trống / đầy để chú thích ở header.</summary>
    public int TotalBins { get; set; }
    public int OccupiedBins { get; set; }
}

public class WarehouseOverviewRecentItemDto
{
    public int Id { get; set; }
    public string Code { get; set; } = null!;
    public string? Status { get; set; }
    public string? CustomerName { get; set; }
    public DateTime? Timestamp { get; set; }
    public int LineCount { get; set; }
}

public class WarehouseOverviewBookingItemDto
{
    public int BookingId { get; set; }
    public string BookingCode { get; set; } = null!;
    public string BookingType { get; set; } = null!; // INBOUND | OUTBOUND
    public string? TruckPlate { get; set; }
    public string? DriverName { get; set; }
    public string? CustomerName { get; set; }
    public string? DockCode { get; set; }
    public string? Status { get; set; }
    public DateOnly? ScheduledDate { get; set; }
    public TimeOnly? ScheduledStart { get; set; }
    public TimeOnly? ScheduledEnd { get; set; }
    public DateTime? CheckInAt { get; set; }
    public DateTime? CheckOutAt { get; set; }
}

public class WarehouseOverviewDockDto
{
    public int DockId { get; set; }
    public string DockCode { get; set; } = null!;
    public string? DockName { get; set; }
    public string? Status { get; set; }
    public string? CurrentBookingCode { get; set; }
    public string? CurrentTruckPlate { get; set; }
}

public class WarehouseOverviewAlertDto
{
    public int Id { get; set; }
    public string Type { get; set; } = null!; // EXPIRING_SOON | OVERSTAY
    public string Severity { get; set; } = "WARNING"; // CRITICAL | WARNING | INFO
    public string Title { get; set; } = null!;
    public string? Detail { get; set; }
    public DateTime? Timestamp { get; set; }
}