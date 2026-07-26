using System.Text.Json;
using BACKEND.DTOs;
using BACKEND.Models;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Services;

public class StockWriteOffService : IStockWriteOffService
{
    private readonly SmartLogAiContext _context;
    private readonly IAuditLogService _auditLogService;
    private readonly ILogger<StockWriteOffService> _logger;

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = false
    };

    public StockWriteOffService(
        SmartLogAiContext context,
        IAuditLogService auditLogService,
        ILogger<StockWriteOffService> logger)
    {
        _context = context;
        _auditLogService = auditLogService;
        _logger = logger;
    }

    // ============================================================
    // GET OPTIONS (SKU + Bin có tồn)
    // ============================================================
    public async Task<StockWriteOffOptionsDto> GetOptionsAsync()
    {
        // SKU đang có tồn kho (>0) — dùng cho dropdown thanh lý.
        var skusWithStock = await _context.Inventories
            .Where(i => i.Quantity > 0 && i.Sku != null)
            .Select(i => i.Sku!)
            .Distinct()
            .Select(s => new WriteOffSkuOptionDto
            {
                Skuid = s.Skuid,
                Skucode = s.Skucode ?? string.Empty,
                ProductName = s.ProductName ?? string.Empty
            })
            .OrderBy(s => s.Skucode)
            .ToListAsync();

        // Toàn bộ SKU đang active — kể cả SKU mới đăng ký ở UC012 chưa nhập kho.
        // FE dùng để tra cứu + hiển thị hướng dẫn nhập kho.
        var allActiveSkus = await _context.Skus
            .Where(s => s.IsActive == true)
            .Select(s => new WriteOffSkuOptionDto
            {
                Skuid = s.Skuid,
                Skucode = s.Skucode ?? string.Empty,
                ProductName = s.ProductName ?? string.Empty
            })
            .OrderBy(s => s.Skucode)
            .ToListAsync();

        var skusWithStockIds = new HashSet<int>(skusWithStock.Select(s => s.Skuid));
        var availableSkusWithoutStock = allActiveSkus.Count(s => !skusWithStockIds.Contains(s.Skuid));

        var bins = await _context.Inventories
            .Include(i => i.Bin)
            .ThenInclude(b => b.Shelf)
            .ThenInclude(s => s!.Zone)
            .Where(i => i.Quantity > 0)
            .GroupBy(i => new
            {
                i.BinId,
                BinCode = i.Bin.BinCode ?? string.Empty,
                ZoneName = i.Bin.Shelf != null && i.Bin.Shelf.Zone != null
                    ? i.Bin.Shelf.Zone.ZoneName ?? string.Empty
                    : string.Empty,
                i.Skuid
            })
            .Select(g => new WriteOffBinOptionDto
            {
                BinId = g.Key.BinId,
                BinCode = g.Key.BinCode,
                ZoneName = g.Key.ZoneName,
                Skuid = g.Key.Skuid,
                Quantity = g.Sum(i => i.Quantity)
            })
            .OrderBy(b => b.BinCode)
            .ToListAsync();

        return new StockWriteOffOptionsDto
        {
            Skus = skusWithStock,
            Bins = bins,
            AvailableSkus = allActiveSkus,
            AvailableSkusWithoutStock = availableSkusWithoutStock,
        };
    }

    // ============================================================
    // GET LIST (phân trang + filter status)
    // ============================================================
    public async Task<StockWriteOffPagedResultDto> GetListAsync(string? status, int page, int pageSize)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _context.StockWriteOffs
            .Include(w => w.Sku)
            .Include(w => w.Bin)
                .ThenInclude(b => b!.Shelf)
                .ThenInclude(s => s!.Zone)
            .Include(w => w.CreatedByNavigation)
            .Include(w => w.ApprovedByNavigation)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && status != "ALL")
        {
            query = query.Where(w => w.Status == status);
        }

        var totalCount = await query.CountAsync();
        var items = await query
            .OrderByDescending(w => w.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var result = new StockWriteOffPagedResultDto
        {
            TotalCount = totalCount,
            TotalPending = await _context.StockWriteOffs.CountAsync(w => w.Status == "PENDING"),
            TotalApproved = await _context.StockWriteOffs.CountAsync(w => w.Status == "APPROVED"),
            TotalRejected = await _context.StockWriteOffs.CountAsync(w => w.Status == "REJECTED"),
            Items = items.Select(MapToResponse).ToList()
        };

        return result;
    }

    // ============================================================
    // GET BY ID
    // ============================================================
    public async Task<StockWriteOffResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _context.StockWriteOffs
            .Include(w => w.Sku)
            .Include(w => w.Bin)
                .ThenInclude(b => b!.Shelf)
                .ThenInclude(s => s!.Zone)
            .Include(w => w.CreatedByNavigation)
            .Include(w => w.ApprovedByNavigation)
            .FirstOrDefaultAsync(w => w.WriteOffId == id);

        if (entity == null) return null;

        var dto = MapToResponse(entity);

        // Tính tồn kho hiện tại tại Bin
        dto.AvailableInBin = await _context.Inventories
            .Where(i => i.Skuid == entity.Skuid && i.BinId == entity.BinId)
            .SumAsync(i => i.Quantity);

        return dto;
    }

    // ============================================================
    // CREATE (W&F tạo phiếu - Status = PENDING)
    // ============================================================
    public async Task<StockWriteOffResponseDto> CreateAsync(CreateStockWriteOffRequestDto request, int? userId)
    {
        if (request.Quantity <= 0)
            throw new InvalidOperationException("Số lượng thanh lý phải lớn hơn 0.");

        if (request.PhotoUrls == null || request.PhotoUrls.Count < 2)
            throw new InvalidOperationException("Cần ít nhất 2 ảnh bằng chứng (theo UC002).");

        var strategy = _context.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var sku = await _context.Skus.FindAsync(request.Skuid)
                    ?? throw new InvalidOperationException("SKU không tồn tại.");

                var bin = await _context.WarehouseBins
                    .Include(b => b.Shelf)
                    .ThenInclude(s => s!.Zone)
                    .FirstOrDefaultAsync(b => b.BinId == request.BinId)
                    ?? throw new InvalidOperationException("Bin không tồn tại.");

                // Kiểm tra tồn kho hiện tại
                var available = await _context.Inventories
                    .Where(i => i.Skuid == request.Skuid && i.BinId == request.BinId)
                    .SumAsync(i => i.Quantity);

                if (available < request.Quantity)
                    throw new InvalidOperationException(
                        $"Tồn kho không đủ. Hiện có: {available}, yêu cầu: {request.Quantity}.");

                // Serialize Reason payload
                var payload = new WriteOffReasonPayload
                {
                    Reason = request.Reason,
                    PhotoUrls = request.PhotoUrls
                };
                var reasonJson = JsonSerializer.Serialize(payload, JsonOpts);

                var writeOff = new StockWriteOff
                {
                    WriteOffCode = "WO-" + DateTime.Now.ToString("yyyyMMddHHmmss") + "-" + new Random().Next(100, 999),
                    Skuid = request.Skuid,
                    BinId = request.BinId,
                    Quantity = request.Quantity,
                    Reason = reasonJson,
                    Status = "PENDING",
                    CreatedBy = userId,
                    CreatedAt = DateTime.Now
                };

                _context.StockWriteOffs.Add(writeOff);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                // Audit Log
                await _auditLogService.LogActionAsync(
                    userId, "internal",
                    "CREATE_WRITEOFF",
                    "StockWriteOffs",
                    writeOff.WriteOffId.ToString(),
                    null,
                    $"Created write-off {writeOff.WriteOffCode} for SKU={sku.Skucode}, Qty={request.Quantity}, Photos={request.PhotoUrls.Count}"
                );

                _logger.LogInformation("Write-off {Code} created by user {UserId}",
                    writeOff.WriteOffCode, userId);

                return (await GetByIdAsync(writeOff.WriteOffId))!;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        });
    }

    // ============================================================
    // APPROVE (Admin duyệt - giảm kho + ghi Ledger)
    // ============================================================
    public async Task<StockWriteOffResponseDto> ApproveAsync(int id, ApproveWriteOffRequestDto request, int? userId)
    {
        var strategy = _context.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var writeOff = await _context.StockWriteOffs
                    .Include(w => w.Sku)
                    .FirstOrDefaultAsync(w => w.WriteOffId == id)
                    ?? throw new InvalidOperationException($"Phiếu #{id} không tồn tại.");

                if (writeOff.Status != "PENDING")
                    throw new InvalidOperationException(
                        $"Phiếu #{id} đã ở trạng thái '{writeOff.Status}', không thể duyệt.");

                // Lấy inventory FIFO
                var inventories = await _context.Inventories
                    .Where(i => i.Skuid == writeOff.Skuid && i.BinId == writeOff.BinId && i.Quantity > 0)
                    .OrderBy(i => i.InboundDate)
                    .ToListAsync();

                var totalAvailable = inventories.Sum(i => i.Quantity);
                if (totalAvailable < writeOff.Quantity)
                    throw new InvalidOperationException(
                        $"Tồn kho không đủ để duyệt (hiện {totalAvailable}, yêu cầu {writeOff.Quantity}).");

                int remaining = writeOff.Quantity;
                foreach (var inv in inventories)
                {
                    if (remaining <= 0) break;
                    var deduct = Math.Min(inv.Quantity, remaining);
                    inv.Quantity -= deduct;
                    remaining -= deduct;
                }

                // Ghi StockLedger
                var ledgerEntry = new StockLedger
                {
                    Skuid = writeOff.Skuid,
                    BinId = writeOff.BinId,
                    TxnType = "WRITE_OFF",
                    Qty = -writeOff.Quantity,
                    QtyBefore = totalAvailable,
                    QtyAfter = totalAvailable - writeOff.Quantity,
                    RefType = "StockWriteOff",
                    RefId = writeOff.WriteOffId,
                    Note = $"Thanh lý {writeOff.Quantity} theo phiếu {writeOff.WriteOffCode}" +
                           (string.IsNullOrWhiteSpace(request.Note) ? string.Empty : $" - {request.Note}"),
                    CreatedBy = userId,
                    CreatedAt = DateTime.Now
                };
                _context.StockLedgers.Add(ledgerEntry);

                // Cập nhật trạng thái
                writeOff.Status = "APPROVED";
                writeOff.ApprovedBy = userId;
                writeOff.ApprovedAt = DateTime.Now;
                if (!string.IsNullOrWhiteSpace(request.Note))
                {
                    // Ghép note vào JSON Reason (giữ nguyên lý do + thêm approvalNote)
                    var payload = ParseReasonPayload(writeOff.Reason);
                    payload.Reason = (payload.Reason ?? string.Empty)
                        + $"\n[Admin approved: {request.Note}]";
                    writeOff.Reason = JsonSerializer.Serialize(payload, JsonOpts);
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                await _auditLogService.LogActionAsync(
                    userId, "internal",
                    "APPROVE_WRITEOFF",
                    "StockWriteOffs",
                    writeOff.WriteOffId.ToString(),
                    "PENDING",
                    $"APPROVED by user {userId}, qty={writeOff.Quantity}, ledger={ledgerEntry.LedgerId}"
                );

                _logger.LogInformation("Write-off {Code} approved by user {UserId}",
                    writeOff.WriteOffCode, userId);

                return (await GetByIdAsync(id))!;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        });
    }

    // ============================================================
    // REJECT (Admin từ chối - KHÔNG thay đổi tồn kho)
    // ============================================================
    public async Task<StockWriteOffResponseDto> RejectAsync(int id, RejectWriteOffRequestDto request, int? userId)
    {
        var strategy = _context.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var writeOff = await _context.StockWriteOffs
                    .FirstOrDefaultAsync(w => w.WriteOffId == id)
                    ?? throw new InvalidOperationException($"Phiếu #{id} không tồn tại.");

                if (writeOff.Status != "PENDING")
                    throw new InvalidOperationException(
                        $"Phiếu #{id} đã ở trạng thái '{writeOff.Status}', không thể từ chối.");

                writeOff.Status = "REJECTED";
                writeOff.ApprovedBy = userId;
                writeOff.ApprovedAt = DateTime.Now;

                var payload = ParseReasonPayload(writeOff.Reason);
                payload.Reason = (payload.Reason ?? string.Empty)
                    + $"\n[Admin rejected: {request.Note}]";
                writeOff.Reason = JsonSerializer.Serialize(payload, JsonOpts);

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                await _auditLogService.LogActionAsync(
                    userId, "internal",
                    "REJECT_WRITEOFF",
                    "StockWriteOffs",
                    writeOff.WriteOffId.ToString(),
                    "PENDING",
                    $"REJECTED by user {userId}. Reason: {request.Note}"
                );

                _logger.LogInformation("Write-off #{Id} rejected by user {UserId}: {Note}",
                    id, userId, request.Note);

                return (await GetByIdAsync(id))!;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        });
    }

    // ============================================================
    // Helpers
    // ============================================================
    private static StockWriteOffResponseDto MapToResponse(StockWriteOff w)
    {
        var payload = ParseReasonPayload(w.Reason);
        return new StockWriteOffResponseDto
        {
            WriteOffId = w.WriteOffId,
            WriteOffCode = w.WriteOffCode,
            Skuid = w.Skuid,
            Skucode = w.Sku?.Skucode ?? string.Empty,
            ProductName = w.Sku?.ProductName ?? string.Empty,
            BinId = w.BinId ?? 0,
            BinCode = w.Bin?.BinCode ?? string.Empty,
            ZoneName = w.Bin?.Shelf?.Zone?.ZoneName ?? string.Empty,
            Quantity = w.Quantity,
            Status = w.Status ?? "PENDING",
            Reason = payload.Reason,
            PhotoUrls = payload.PhotoUrls,
            ApprovedBy = w.ApprovedBy,
            ApprovedByName = w.ApprovedByNavigation?.FullName,
            ApprovedAt = w.ApprovedAt,
            CreatedBy = w.CreatedBy,
            CreatedByName = w.CreatedByNavigation?.FullName,
            CreatedAt = w.CreatedAt
        };
    }

    private static WriteOffReasonPayload ParseReasonPayload(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return new WriteOffReasonPayload();

        try
        {
            // Nếu là JSON object mới -> deserialize
            if (json.TrimStart().StartsWith("{"))
            {
                var parsed = JsonSerializer.Deserialize<WriteOffReasonPayload>(json, JsonOpts);
                if (parsed != null) return parsed;
            }
        }
        catch
        {
            // Fallback: xem như legacy text
        }

        // Legacy: chỉ là plain text
        return new WriteOffReasonPayload { Reason = json, PhotoUrls = new() };
    }
}
