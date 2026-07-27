using BACKEND.DTOs;
using BACKEND.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Controllers;

/// <summary>
/// Endpoint tổng hợp dữ liệu cho màn hình Warehouse Dashboard (tab Overview).
/// Một request duy nhất trả về: KPI + layout 2D + đơn gần đây + booking gần đây
/// + danh sách dock + cảnh báo sắp hết hạn + cảnh báo overstay.
/// Actor: ADMIN, WAREHOUSE, WF (giống các dashboard khác).
/// </summary>
[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = "ADMIN,WAREHOUSE,WF")]
public class WarehouseDashboardController : ControllerBase
{
    private const int DefaultExpiryWarningDays = 30;
    private const int RecentListSize = 5;

    private readonly SmartLogAiContext _context;
    private readonly ILogger<WarehouseDashboardController> _logger;

    public WarehouseDashboardController(SmartLogAiContext context, ILogger<WarehouseDashboardController> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Trả về toàn bộ dữ liệu cho tab "Tổng quan" của Warehouse Dashboard.
    /// Nếu warehouseId không truyền, mặc định lấy kho đầu tiên đang active.
    /// </summary>
    [HttpGet("warehouse-overview")]
    public async Task<ActionResult<WarehouseOverviewDto>> GetWarehouseOverview([FromQuery] int? warehouseId = null)
    {
        try
        {
            var selectedWarehouseId = warehouseId;
            if (selectedWarehouseId == null)
            {
                selectedWarehouseId = await _context.Warehouses
                    .Where(w => w.IsActive == true)
                    .OrderBy(w => w.WarehouseId)
                    .Select(w => (int?)w.WarehouseId)
                    .FirstOrDefaultAsync();
            }
            if (selectedWarehouseId == null)
            {
                return NotFound("Không tìm thấy kho nào đang hoạt động.");
            }

            var expiryDays = await GetExpiryWarningDaysAsync();
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var now = DateTime.UtcNow;

            var overview = new WarehouseOverviewDto
            {
                GeneratedAt = now,
            };

            // === 1) KPI ===
            overview.Kpi = await BuildKpiAsync(selectedWarehouseId.Value, today, expiryDays);

            // === 2) Layout 2D (chỉ lấy map đầu tiên của warehouse) ===
            overview.Layout = await BuildLayoutAsync(selectedWarehouseId.Value);

            // === 3) Recent Inbound + Outbound ===
            overview.RecentInbound = await _context.InboundOrders
                .AsNoTracking()
                .Where(o => o.WarehouseId == selectedWarehouseId.Value)
                .OrderByDescending(o => o.CreatedAt)
                .Take(RecentListSize)
                .Select(o => new WarehouseOverviewRecentItemDto
                {
                    Id = o.InboundId,
                    Code = o.InboundCode,
                    Status = o.Status,
                    CustomerName = o.Customer.CompanyName,
                    Timestamp = o.ActualDate.HasValue
                        ? (DateTime?)o.ActualDate.Value.ToDateTime(TimeOnly.MinValue)
                        : (o.ExpectedDate.HasValue
                            ? (DateTime?)o.ExpectedDate.Value.ToDateTime(TimeOnly.MinValue)
                            : o.CreatedAt),
                    LineCount = o.InboundOrderLines.Count,
                }).ToListAsync();

            overview.RecentOutbound = await _context.OutboundOrders
                .AsNoTracking()
                .Where(o => o.WarehouseId == selectedWarehouseId.Value)
                .OrderByDescending(o => o.CompletedAt ?? o.CreatedAt)
                .Take(RecentListSize)
                .Select(o => new WarehouseOverviewRecentItemDto
                {
                    Id = o.OutboundId,
                    Code = o.OutboundCode,
                    Status = o.Status,
                    CustomerName = o.Order.Customer.CompanyName,
                    Timestamp = (DateTime?)(o.CompletedAt ?? o.CreatedAt),
                    LineCount = o.OutboundLines.Count,
                }).ToListAsync();

            // === 4) Recent bookings (hôm nay + hôm qua) ===
            var fromDate = today.AddDays(-1);
            overview.RecentBookings = await _context.SlotBookings
                .AsNoTracking()
                .Where(b => b.WarehouseId == selectedWarehouseId.Value && b.ScheduledDate >= fromDate)
                .OrderByDescending(b => b.CheckInAt ?? b.CreatedAt)
                .Take(RecentListSize)
                .Select(b => new WarehouseOverviewBookingItemDto
                {
                    BookingId = b.BookingId,
                    BookingCode = b.BookingCode,
                    BookingType = b.BookingType,
                    TruckPlate = b.Vehicle != null ? b.Vehicle.TruckPlate : null,
                    DriverName = b.Driver != null ? b.Driver.FullName : null,
                    CustomerName = b.Customer != null ? b.Customer.CompanyName : null,
                    DockCode = b.Dock != null ? b.Dock.DockCode : null,
                    Status = b.Status,
                    ScheduledDate = (DateOnly?)b.ScheduledDate,
                    ScheduledStart = (TimeOnly?)b.ScheduledStart,
                    ScheduledEnd = (TimeOnly?)b.ScheduledEnd,
                    CheckInAt = b.CheckInAt,
                    CheckOutAt = b.CheckOutAt,
                }).ToListAsync();

            // === 5) Docks ===
            overview.Docks = await _context.Docks
                .AsNoTracking()
                .Where(d => d.WarehouseId == selectedWarehouseId.Value && d.IsActive == true)
                .OrderBy(d => d.DockCode)
                .Select(d => new WarehouseOverviewDockDto
                {
                    DockId = d.DockId,
                    DockCode = d.DockCode,
                    DockName = d.DockName,
                    Status = d.Status,
                    CurrentBookingCode = d.SlotBookings
                        .Where(b => b.Status == "IN_PROGRESS" || b.Status == "CHECKED_IN")
                        .OrderByDescending(b => b.CheckInAt)
                        .Select(b => b.BookingCode)
                        .FirstOrDefault(),
                    CurrentTruckPlate = d.SlotBookings
                        .Where(b => b.Status == "IN_PROGRESS" || b.Status == "CHECKED_IN")
                        .OrderByDescending(b => b.CheckInAt)
                        .Select(b => b.Vehicle != null ? b.Vehicle.TruckPlate : null)
                        .FirstOrDefault(),
                }).ToListAsync();

            // Cập nhật Kpi.ActiveDocks sau khi đã có docks list.
            overview.Kpi.ActiveDocks = overview.Docks.Count(d =>
                string.Equals(d.Status, "OCCUPIED", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(d.Status, "FULL", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(d.Status, "IN_USE", StringComparison.OrdinalIgnoreCase));

            // === 6) Top expiring batches (gần đến expiry) ===
            // Project scalar fields trước (tránh string-interpolation trong SQL).
            var expiringRaw = await _context.Inventories
                .AsNoTracking()
                .Where(i => i.Quantity > 0
                    && i.ExpiryDate.HasValue
                    && i.Bin.Shelf.Zone.WarehouseId == selectedWarehouseId.Value)
                .OrderBy(i => i.ExpiryDate)
                .Take(20)
                .Select(i => new
                {
                    i.InventoryId,
                    Skucode = i.Sku.Skucode,
                    i.Sku.ProductName,
                    BinCode = i.Bin.BinCode,
                    i.ExpiryDate,
                    i.Quantity,
                })
                .ToListAsync();

            overview.ExpiringBatches = expiringRaw
                .Where(x => x.ExpiryDate.HasValue
                    && x.ExpiryDate.Value.DayNumber - today.DayNumber <= expiryDays
                    && x.ExpiryDate.Value.DayNumber - today.DayNumber >= 0)
                .Take(5)
                .Select(x => new WarehouseOverviewAlertDto
                {
                    Id = x.InventoryId,
                    Type = "EXPIRING_SOON",
                    Severity = x.ExpiryDate!.Value.DayNumber - today.DayNumber <= 7 ? "CRITICAL" : "WARNING",
                    Title = $"{x.Skucode} — {x.ProductName}",
                    Detail = $"Bin {x.BinCode} · {x.ExpiryDate:yyyy-MM-dd} · SL {x.Quantity}",
                    Timestamp = (DateTime?)x.ExpiryDate!.Value.ToDateTime(TimeOnly.MinValue),
                })
                .ToList();

            // === 7) Overstay alerts chưa xử lý ===
            var overstayRaw = await _context.OverstayAlerts
                .AsNoTracking()
                .Where(a => a.AlertStatus != "RESOLVED" && a.Dock.WarehouseId == selectedWarehouseId.Value)
                .OrderByDescending(a => a.OverstayMinutes)
                .Take(5)
                .Select(a => new
                {
                    a.AlertId,
                    DockCode = a.Dock.DockCode,
                    a.OverstayMinutes,
                    a.AlertLevel,
                    a.Reason,
                    a.AlertMessage,
                    a.LastCheckedAt,
                    a.CreatedAt,
                })
                .ToListAsync();

            overview.OverstayAlerts = overstayRaw
                .Select(a => new WarehouseOverviewAlertDto
                {
                    Id = a.AlertId,
                    Type = "OVERSTAY",
                    Severity = a.AlertLevel,
                    Title = $"{a.DockCode} quá giờ {a.OverstayMinutes} phút",
                    Detail = string.IsNullOrEmpty(a.Reason) ? a.AlertMessage : a.Reason,
                    Timestamp = (DateTime?)(a.LastCheckedAt ?? a.CreatedAt),
                })
                .ToList();

            return Ok(overview);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error building warehouse overview");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    // ---------------------------------------------------------------------

    private async Task<WarehouseOverviewKpiDto> BuildKpiAsync(int warehouseId, DateOnly today, int expiryDays)
    {
        var invQuery = _context.Inventories
            .AsNoTracking()
            .Include(i => i.Sku)
            .Include(i => i.Bin).ThenInclude(b => b!.Shelf).ThenInclude(sh => sh!.Zone)
            .Where(i => i.Sku != null && i.Sku.IsActive != false && i.Bin!.Shelf!.Zone!.WarehouseId == warehouseId);

        // ToList trước để có DateOnly arithmetic và group trong memory (giống InventoryController).
        var lots = await invQuery
            .Select(i => new
            {
                i.Skuid,
                i.Quantity,
                i.ExpiryDate,
                SafetyMin = i.Sku!.SafetyMinQty ?? 0,
            })
            .ToListAsync();

        var grouped = lots
            .GroupBy(x => x.Skuid)
            .Select(g => new
            {
                g.Key,
                TotalQty = g.Sum(x => x.Quantity),
                SafetyMin = g.First().SafetyMin,
                HasExpirySoon = g.Any(x =>
                    x.ExpiryDate.HasValue
                    && x.ExpiryDate.Value.DayNumber - today.DayNumber <= expiryDays
                    && x.ExpiryDate.Value.DayNumber - today.DayNumber >= 0),
            })
            .ToList();

        var activeLots = grouped.Count(g => g.TotalQty > 0);

        var todayBookings = await _context.SlotBookings
            .AsNoTracking()
            .Where(b => b.WarehouseId == warehouseId
                && b.ScheduledDate == today
                && (b.Status == "SCHEDULED" || b.Status == "CHECKED_IN" || b.Status == "IN_PROGRESS"))
            .CountAsync();

        return new WarehouseOverviewKpiDto
        {
            TotalProducts = grouped.Count,
            OutOfStockItems = grouped.Count(g => g.TotalQty == 0),
            LowStockItems = grouped.Count(g => g.TotalQty > 0 && g.SafetyMin > 0 && g.TotalQty < g.SafetyMin),
            OverstockItems = grouped.Count(g => g.SafetyMin > 0 && g.TotalQty >= (int)(g.SafetyMin * 1.5m)),
            ExpiringSoonItems = grouped.Count(g => g.HasExpirySoon),
            ActiveLots = activeLots,
            TodayActiveBookings = todayBookings,
        };
    }

    private async Task<WarehouseOverviewLayoutDto> BuildLayoutAsync(int warehouseId)
    {
        // Map đầu tiên active của warehouse
        var map = await _context.WarehouseLayoutMaps
            .AsNoTracking()
            .Where(m => m.WarehouseId == warehouseId && m.IsActive == true)
            .OrderBy(m => m.MapId)
            .FirstOrDefaultAsync();

        var result = new WarehouseOverviewLayoutDto
        {
            CanvasWidth = map?.CanvasWidth ?? 1200,
            CanvasHeight = map?.CanvasHeight ?? 800,
            MapName = map?.MapName,
        };

        if (map == null)
        {
            return result;
        }

        result.MapId = map.MapId;

        var objects = await _context.WarehouseLayoutObjects
            .AsNoTracking()
            .Where(o => o.MapId == map.MapId && o.IsActive == true)
            .OrderBy(o => o.ZIndex)
            .ToListAsync();

        result.Objects = objects.Select(o => new WarehouseLayoutObjectDto
        {
            ObjectId = o.ObjectId,
            MapId = o.MapId,
            ObjectType = o.ObjectType,
            RefType = o.RefType,
            RefId = o.RefId,
            Label = o.Label,
            X = o.X,
            Y = o.Y,
            Width = o.Width,
            Height = o.Height,
            RotationDeg = o.RotationDeg ?? 0m,
            FillColor = o.FillColor,
            StrokeColor = o.StrokeColor,
            ZIndex = o.ZIndex ?? 0,
            IsLocked = o.IsLocked ?? false,
            IsActive = o.IsActive ?? true,
            RuntimeStatus = null, // runtime status không có sẵn; để FE tự tính từ stock
        }).ToList();

        result.TotalBins = result.Objects.Count(o =>
            o.ObjectType.Equals("BIN", StringComparison.OrdinalIgnoreCase));
        result.OccupiedBins = 0; // sẽ tính bổ sung từ WarehouseTree nếu cần — giữ 0 ở đây cho nhẹ

        // Tính lại OccupiedBins từ tree (join CurrentStock).
        var binsByRefId = await _context.WarehouseBins
            .AsNoTracking()
            .Where(b => b.Shelf.Zone.WarehouseId == warehouseId)
            .Include(b => b.Inventories)
            .Select(b => new
            {
                b.BinId,
                HasStock = b.Inventories.Any(i => i.Quantity > 0),
            })
            .ToListAsync();

        var occupiedSet = new HashSet<int>(binsByRefId.Where(b => b.HasStock).Select(b => b.BinId));
        result.OccupiedBins = result.Objects.Count(o =>
            o.ObjectType.Equals("BIN", StringComparison.OrdinalIgnoreCase)
            && o.RefId.HasValue
            && occupiedSet.Contains(o.RefId.Value));

        return result;
    }

    private async Task<int> GetExpiryWarningDaysAsync()
    {
        var param = await _context.Aiparameters
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.ParamKey == "EXPIRY_WARNING_DAYS");
        if (param != null && int.TryParse(param.ParamValue, out var days) && days > 0)
            return days;
        return DefaultExpiryWarningDays;
    }
}