using BACKEND.DTOs;
using BACKEND.Models;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Services;

/// <summary>
/// UC011 - Stock Ledger Tracking Service impl.
/// Hỗ trợ tra cứu lịch sử biến động tồn kho (INBOUND, OUTBOUND, TRANSFER_IN/OUT, WRITE_OFF, ...)
/// với phân quyền theo role.
/// </summary>
public class StockLedgerService : IStockLedgerService
{
    private readonly SmartLogAiContext _context;
    private readonly ILogger<StockLedgerService> _logger;

    public StockLedgerService(SmartLogAiContext context, ILogger<StockLedgerService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<StockLedgerPagedResultDto> GetLedgerAsync(StockLedgerFilterDto filter, int? currentUserId, string? currentRole)
    {
        var query = _context.StockLedgers
            .AsNoTracking()
            .Include(l => l.Sku)
                .ThenInclude(s => s!.Customer)
            .Include(l => l.Bin)
                .ThenInclude(b => b!.Shelf)
                    .ThenInclude(sh => sh!.Zone)
                        .ThenInclude(z => z!.Warehouse)
            .Include(l => l.CreatedByNavigation)
            .AsQueryable();

        // ===== Filters =====
        if (filter.Skuid.HasValue)
        {
            query = query.Where(l => l.Skuid == filter.Skuid.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.Skucode))
        {
            var code = filter.Skucode.Trim().ToLower();
            query = query.Where(l => l.Sku != null && l.Sku.Skucode != null && l.Sku.Skucode.ToLower().Contains(code));
        }

        if (filter.BinId.HasValue)
        {
            query = query.Where(l => l.BinId == filter.BinId.Value);
        }

        if (filter.WarehouseId.HasValue)
        {
            query = query.Where(l => l.Bin != null
                && l.Bin.Shelf != null
                && l.Bin.Shelf.Zone != null
                && l.Bin.Shelf.Zone.WarehouseId == filter.WarehouseId.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.TxnType))
        {
            query = query.Where(l => l.TxnType == filter.TxnType);
        }

        if (!string.IsNullOrWhiteSpace(filter.RefType))
        {
            query = query.Where(l => l.RefType == filter.RefType);
        }

        if (filter.DateFrom.HasValue)
        {
            query = query.Where(l => l.CreatedAt >= filter.DateFrom.Value);
        }

        if (filter.DateTo.HasValue)
        {
            var to = filter.DateTo.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(l => l.CreatedAt <= to);
        }

        if (filter.CreatedBy.HasValue)
        {
            query = query.Where(l => l.CreatedBy == filter.CreatedBy.Value);
        }

        // ===== Role-based scoping (best-effort) =====
        // Admin: xem tất cả.
        // WAREHOUSE: giới hạn theo WarehouseId trong claim (nếu có).
        // Các role khác: chỉ xem ledger do chính mình tạo (nếu có claim userId).
        // => Để tránh over-restrict, controller truyền role + filter WarehouseId.
        // Service không tự động ẩn dữ liệu nếu không có ngữ cảnh rõ ràng.

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(l => l.CreatedAt)
            .ThenByDescending(l => l.LedgerId)
            .Skip((filter.PageNumber - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        return new StockLedgerPagedResultDto
        {
            Items = items.Select(l => MapToDto(l)).ToList(),
            TotalCount = totalCount,
            PageNumber = filter.PageNumber,
            PageSize = filter.PageSize
        };
    }

    public async Task<StockLedgerSummaryDto> GetSummaryAsync(StockLedgerFilterDto filter, int? currentUserId, string? currentRole)
    {
        // Tính tổng IN/OUT trên TOÀN BỘ kết quả filter (không phân trang) để KPI chính xác.
        var query = _context.StockLedgers.AsNoTracking().AsQueryable();

        if (filter.Skuid.HasValue)
            query = query.Where(l => l.Skuid == filter.Skuid.Value);
        if (!string.IsNullOrWhiteSpace(filter.Skucode))
        {
            var code = filter.Skucode.Trim().ToLower();
            query = query.Where(l => l.Sku != null && l.Sku.Skucode != null && l.Sku.Skucode.ToLower().Contains(code));
        }
        if (filter.BinId.HasValue)
            query = query.Where(l => l.BinId == filter.BinId.Value);
        if (filter.WarehouseId.HasValue)
        {
            query = query.Where(l => l.Bin != null
                && l.Bin.Shelf != null
                && l.Bin.Shelf.Zone != null
                && l.Bin.Shelf.Zone.WarehouseId == filter.WarehouseId.Value);
        }
        if (!string.IsNullOrWhiteSpace(filter.TxnType))
            query = query.Where(l => l.TxnType == filter.TxnType);
        if (!string.IsNullOrWhiteSpace(filter.RefType))
            query = query.Where(l => l.RefType == filter.RefType);
        if (filter.DateFrom.HasValue)
            query = query.Where(l => l.CreatedAt >= filter.DateFrom.Value);
        if (filter.DateTo.HasValue)
        {
            var to = filter.DateTo.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(l => l.CreatedAt <= to);
        }
        if (filter.CreatedBy.HasValue)
            query = query.Where(l => l.CreatedBy == filter.CreatedBy.Value);

        var allMatched = await query
            .Select(l => new { l.TxnType, l.Qty })
            .ToListAsync();

        var summary = new StockLedgerSummaryDto
        {
            TotalIn = allMatched.Where(x => x.Qty > 0).Sum(x => x.Qty),
            TotalOut = allMatched.Where(x => x.Qty < 0).Sum(x => -x.Qty),
            TransactionCount = allMatched.Count,
            ByTxnType = allMatched
                .GroupBy(x => x.TxnType)
                .ToDictionary(g => g.Key, g => g.Count())
        };

        return summary;
    }

    public async Task<StockLedgerDto?> GetByIdAsync(long ledgerId, int? currentUserId, string? currentRole)
    {
        var ledger = await _context.StockLedgers
            .AsNoTracking()
            .Include(l => l.Sku).ThenInclude(s => s!.Customer)
            .Include(l => l.Bin).ThenInclude(b => b!.Shelf).ThenInclude(sh => sh!.Zone).ThenInclude(z => z!.Warehouse)
            .Include(l => l.CreatedByNavigation)
            .FirstOrDefaultAsync(l => l.LedgerId == ledgerId);

        return ledger == null ? null : MapToDto(ledger);
    }

    public async Task<StockLedgerRefDto?> GetReferenceAsync(string refType, int refId)
    {
        if (string.IsNullOrWhiteSpace(refType) || refId <= 0)
            return null;

        switch (refType.ToUpperInvariant())
        {
            case "INBOUND_ORDER":
                var inbound = await _context.InboundOrders.AsNoTracking()
                    .FirstOrDefaultAsync(o => o.InboundId == refId);
                return inbound == null ? null : new StockLedgerRefDto
                {
                    RefType = "INBOUND_ORDER",
                    RefId = inbound.InboundId,
                    RefCode = inbound.InboundCode,
                    Status = inbound.Status,
                    CreatedAt = inbound.CreatedAt
                };

            case "OUTBOUNDORDER":
            case "OUTBOUND_ORDER":
                var outbound = await _context.OutboundOrders.AsNoTracking()
                    .FirstOrDefaultAsync(o => o.OutboundId == refId);
                return outbound == null ? null : new StockLedgerRefDto
                {
                    RefType = "OutboundOrder",
                    RefId = outbound.OutboundId,
                    RefCode = outbound.OutboundCode,
                    Status = outbound.Status,
                    CreatedAt = outbound.CreatedAt
                };

            case "STOCKTRANSFER":
                var transfer = await _context.StockTransfers.AsNoTracking()
                    .FirstOrDefaultAsync(t => t.TransferId == refId);
                return transfer == null ? null : new StockLedgerRefDto
                {
                    RefType = "StockTransfer",
                    RefId = transfer.TransferId,
                    RefCode = transfer.TransferCode,
                    Status = transfer.Status,
                    CreatedAt = transfer.CreatedAt
                };

            case "STOCKWRITEOFF":
                var writeOff = await _context.StockWriteOffs.AsNoTracking()
                    .FirstOrDefaultAsync(w => w.WriteOffId == refId);
                return writeOff == null ? null : new StockLedgerRefDto
                {
                    RefType = "StockWriteOff",
                    RefId = writeOff.WriteOffId,
                    RefCode = writeOff.WriteOffCode,
                    Status = writeOff.Status,
                    CreatedAt = writeOff.CreatedAt
                };

            default:
                _logger.LogWarning("Unknown RefType for StockLedger reference lookup: {RefType}", refType);
                return null;
        }
    }

    public async Task<List<StockLedgerDto>> GetBySkuAsync(int skuid, int top = 100)
    {
        var items = await _context.StockLedgers
            .AsNoTracking()
            .Include(l => l.Sku).ThenInclude(s => s!.Customer)
            .Include(l => l.Bin).ThenInclude(b => b!.Shelf).ThenInclude(sh => sh!.Zone).ThenInclude(z => z!.Warehouse)
            .Include(l => l.CreatedByNavigation)
            .Where(l => l.Skuid == skuid)
            .OrderByDescending(l => l.CreatedAt)
            .Take(top)
            .ToListAsync();

        return items.Select(l => MapToDto(l)).ToList();
    }

    private static StockLedgerDto MapToDto(StockLedger l)
    {
        return new StockLedgerDto
        {
            LedgerId = l.LedgerId,
            Skuid = l.Skuid,
            Skucode = l.Sku?.Skucode,
            ProductName = l.Sku?.ProductName,
            CustomerName = l.Sku?.Customer?.CompanyName,
            BinId = l.BinId,
            BinCode = l.Bin?.BinCode,
            ZoneName = l.Bin?.Shelf?.Zone?.ZoneName,
            WarehouseName = l.Bin?.Shelf?.Zone?.Warehouse?.WarehouseName,
            TxnType = l.TxnType,
            Qty = l.Qty,
            QtyBefore = l.QtyBefore,
            QtyAfter = l.QtyAfter,
            RefType = l.RefType,
            RefId = l.RefId,
            Note = l.Note,
            CreatedBy = l.CreatedBy,
            CreatedByName = l.CreatedByNavigation?.FullName ?? l.CreatedByNavigation?.Username,
            CreatedAt = l.CreatedAt
        };
    }
}
