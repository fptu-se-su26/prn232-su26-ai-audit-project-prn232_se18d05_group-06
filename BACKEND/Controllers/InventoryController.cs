using System.Security.Claims;
using BACKEND.DTOs;
using BACKEND.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Controllers;

/// <summary>
/// UC006 - Inventory Management (màn hình /warehouse/inventory).
/// Cung cấp danh sách tồn theo lô, KPI tổng hợp và stock summary theo SKU.
/// Dùng cho cả Admin (xem tất cả) và Warehouse/WF (mặc định xem tất cả — controller chưa giới hạn theo warehouse vì
/// model User chưa có WarehouseId rõ ràng; thắt chặt sau nếu cần).
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "ADMIN,WAREHOUSE,WF")]
public class InventoryController : ControllerBase
{
    private const int DefaultExpiryWarningDays = 30;
    private const decimal OverstockMultiplier = 1.5m;

    private readonly SmartLogAiContext _context;
    private readonly ILogger<InventoryController> _logger;

    public InventoryController(SmartLogAiContext context, ILogger<InventoryController> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Danh sách tồn kho theo lô, có filter + phân trang.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<InventoryPagedResultDto>> List([FromQuery] InventoryFilterDto filter)
    {
        try
        {
            var page = filter.PageNumber < 1 ? 1 : filter.PageNumber;
            var size = filter.PageSize <= 0 ? 50 : Math.Min(filter.PageSize, 200);

            var query = _context.Inventories
                .AsNoTracking()
                .Where(i => i.Sku != null && i.Sku.IsActive != false)
                .Include(i => i.Sku).ThenInclude(s => s!.Category)
                .Include(i => i.Sku).ThenInclude(s => s!.Customer)
                .Include(i => i.Bin).ThenInclude(b => b!.Shelf).ThenInclude(sh => sh!.Zone).ThenInclude(z => z!.Warehouse)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(filter.Skucode))
                query = query.Where(i => i.Sku!.Skucode.Contains(filter.Skucode));
            if (!string.IsNullOrWhiteSpace(filter.ProductName))
                query = query.Where(i => i.Sku!.ProductName.Contains(filter.ProductName));
            if (filter.CategoryId.HasValue)
                query = query.Where(i => i.Sku!.CategoryId == filter.CategoryId.Value);
            if (filter.CustomerId.HasValue)
                query = query.Where(i => i.Sku!.CustomerId == filter.CustomerId.Value);
            if (filter.BinId.HasValue)
                query = query.Where(i => i.BinId == filter.BinId.Value);
            if (filter.ZoneId.HasValue)
                query = query.Where(i => i.Bin!.Shelf!.ZoneId == filter.ZoneId.Value);
            if (filter.WarehouseId.HasValue)
                query = query.Where(i => i.Bin!.Shelf!.Zone!.WarehouseId == filter.WarehouseId.Value);

            // Materialize rồi map sang DTO trong memory để ComputeStatus có thể dùng logic phụ thuộc today.
            var materialized = await query
                .OrderByDescending(i => i.LastCountDate ?? i.InboundDate)
                .ThenBy(i => i.Sku!.Skucode)
                .ToListAsync();

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var expiryDays = await GetExpiryWarningDaysAsync();

            var mapped = materialized.Select(inv =>
            {
                var safetyMin = inv.Sku!.SafetyMinQty ?? 0;
                var status = ComputeStatus(safetyMin, inv.Quantity, inv.ExpiryDate, today, expiryDays);
                var daysInStock = inv.InboundDate.HasValue
                    ? (int)(today.DayNumber - inv.InboundDate.Value.DayNumber)
                    : (int?)null;

                return new InventoryRowDto
                {
                    InventoryId = inv.InventoryId,
                    Skuid = inv.Skuid,
                    Skucode = inv.Sku!.Skucode,
                    ProductName = inv.Sku.ProductName,
                    CategoryName = inv.Sku.Category?.CategoryName,
                    CustomerName = inv.Sku.Customer?.CompanyName,
                    BinId = inv.BinId,
                    BinCode = inv.Bin!.BinCode,
                    ShelfCode = inv.Bin.Shelf?.ShelfCode,
                    ZoneName = inv.Bin.Shelf?.Zone?.ZoneName,
                    ZoneId = inv.Bin.Shelf?.ZoneId,
                    WarehouseId = inv.Bin.Shelf!.Zone!.WarehouseId,
                    WarehouseName = inv.Bin.Shelf.Zone.Warehouse!.WarehouseName,
                    Quantity = inv.Quantity,
                    BatchNo = inv.BatchNo,
                    InboundDate = inv.InboundDate,
                    ExpiryDate = inv.ExpiryDate,
                    LastCountDate = inv.LastCountDate,
                    SafetyMinQty = inv.Sku.SafetyMinQty,
                    Status = status,
                    DaysInStock = daysInStock,
                };
            }).ToList();

            if (filter.Statuses != null && filter.Statuses.Length > 0)
            {
                var set = new HashSet<string>(filter.Statuses, StringComparer.OrdinalIgnoreCase);
                mapped = mapped.Where(m => set.Contains(m.Status)).ToList();
            }

            var total = mapped.Count;

            var items = mapped
                .Skip((page - 1) * size)
                .Take(size)
                .ToList();

            return Ok(new InventoryPagedResultDto
            {
                Items = items,
                TotalCount = total,
                PageNumber = page,
                PageSize = size,
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error listing inventory");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// KPI tổng hợp cho trang Inventory.
    /// </summary>
    [HttpGet("kpi-summary")]
    public async Task<ActionResult<InventoryKpiSummaryDto>> KpiSummary([FromQuery] int? warehouseId = null)
    {
        try
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var expiryDays = await GetExpiryWarningDaysAsync();

            var query = _context.Inventories
                .AsNoTracking()
                .Include(i => i.Sku)
                .Include(i => i.Bin).ThenInclude(b => b!.Shelf).ThenInclude(sh => sh!.Zone)
                .Where(i => i.Sku != null && i.Sku.IsActive != false);

            if (warehouseId.HasValue)
                query = query.Where(i => i.Bin!.Shelf!.Zone!.WarehouseId == warehouseId.Value);

            // Group trong memory (giống pattern InventoryReportService) để tránh lỗi translate sang SQL.
            var lots = await query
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

            var summary = new InventoryKpiSummaryDto
            {
                TotalProducts = grouped.Count,
                OutOfStockItems = grouped.Count(l => l.TotalQty == 0),
                LowStockItems = grouped.Count(l => l.TotalQty > 0 && l.SafetyMin > 0 && l.TotalQty < l.SafetyMin),
                OverstockItems = grouped.Count(l => l.SafetyMin > 0 && l.TotalQty >= (int)(l.SafetyMin * OverstockMultiplier)),
                ExpiringSoonItems = grouped.Count(l => l.HasExpirySoon),
            };

            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error computing inventory KPI summary");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Tổng hợp tồn theo SKU để hiển thị drawer chi tiết.
    /// </summary>
    [HttpGet("by-sku/{skuid}/stock-summary")]
    public async Task<ActionResult<SkuStockSummaryDto>> GetSkuStockSummary(int skuid)
    {
        try
        {
            var sku = await _context.Skus
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Skuid == skuid);
            if (sku == null) return NotFound($"SKU #{skuid} không tồn tại.");

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var expiryDays = await GetExpiryWarningDaysAsync();

            var inventories = await _context.Inventories
                .AsNoTracking()
                .Where(i => i.Skuid == skuid)
                .Include(i => i.Bin).ThenInclude(b => b!.Shelf).ThenInclude(sh => sh!.Zone).ThenInclude(z => z!.Warehouse)
                .OrderBy(i => i.Bin!.BinCode)
                .ToListAsync();

            var breakdown = inventories.Select(i => new SkuBinBreakdownDto
            {
                BinId = i.BinId,
                BinCode = i.Bin!.BinCode,
                ZoneName = i.Bin.Shelf?.Zone?.ZoneName,
                WarehouseName = i.Bin.Shelf?.Zone?.Warehouse?.WarehouseName ?? string.Empty,
                Quantity = i.Quantity,
                BatchNo = i.BatchNo,
                InboundDate = i.InboundDate,
                ExpiryDate = i.ExpiryDate,
            }).ToList();

            var total = inventories.Sum(i => i.Quantity);
            var expirySoon = inventories.Count(i =>
                i.ExpiryDate.HasValue
                && i.ExpiryDate.Value.DayNumber - today.DayNumber <= expiryDays
                && i.ExpiryDate.Value.DayNumber - today.DayNumber >= 0);

            return Ok(new SkuStockSummaryDto
            {
                Skuid = skuid,
                Skucode = sku.Skucode,
                ProductName = sku.ProductName,
                TotalQuantity = total,
                BinsOccupied = breakdown.Count,
                BinBreakdown = breakdown,
                ExpiringBatches = expirySoon,
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting SKU stock summary {Skuid}", skuid);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    // ---------- helpers ----------

    private static string ComputeStatus(int safetyMin, int qty, DateOnly? expiry, DateOnly today, int expiryWarningDays)
    {
        if (qty == 0) return "OUT_OF_STOCK";
        if (safetyMin > 0)
        {
            if (qty < safetyMin) return "LOW_STOCK";
            if (qty >= (int)(safetyMin * OverstockMultiplier)) return "OVERSTOCK";
        }
        if (expiry.HasValue)
        {
            var days = expiry.Value.DayNumber - today.DayNumber;
            if (days >= 0 && days <= expiryWarningDays) return "EXPIRING_SOON";
        }
        return "IN_STOCK";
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
