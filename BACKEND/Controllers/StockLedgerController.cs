using System.Security.Claims;
using BACKEND.DTOs;
using BACKEND.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BACKEND.Controllers;

/// <summary>
/// UC011 - Stock Ledger Tracking.
/// Tra cứu lịch sử biến động tồn kho (nhập, xuất, chuyển, kiểm kê, điều chỉnh).
/// Actors: Admin (xem tất cả), Warehouse/WF (xem ledger trong warehouse của mình).
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "ADMIN,WAREHOUSE,WF")]
public class StockLedgerController : ControllerBase
{
    private readonly IStockLedgerService _service;
    private readonly ILogger<StockLedgerController> _logger;

    public StockLedgerController(IStockLedgerService service, ILogger<StockLedgerController> logger)
    {
        _service = service;
        _logger = logger;
    }

    /// <summary>
    /// Lấy danh sách ledger phân trang, hỗ trợ filter.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<StockLedgerPagedResultDto>> GetLedger([FromQuery] StockLedgerFilterDto filter)
    {
        try
        {
            var userId = GetCurrentUserId();
            var role = GetCurrentRole();
            var result = await _service.GetLedgerAsync(filter, userId, role);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock ledger");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Tổng hợp IN/OUT/NET theo filter.
    /// </summary>
    [HttpGet("summary")]
    public async Task<ActionResult<StockLedgerSummaryDto>> GetSummary([FromQuery] StockLedgerFilterDto filter)
    {
        try
        {
            var userId = GetCurrentUserId();
            var role = GetCurrentRole();
            var summary = await _service.GetSummaryAsync(filter, userId, role);
            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock ledger summary");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Lấy chi tiết 1 ledger entry.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<StockLedgerDto>> GetById(long id)
    {
        try
        {
            var userId = GetCurrentUserId();
            var role = GetCurrentRole();
            var item = await _service.GetByIdAsync(id, userId, role);
            if (item == null) return NotFound($"Stock ledger {id} not found.");
            return Ok(item);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock ledger {Id}", id);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Lấy tham chiếu phiếu gốc (OutboundOrder, InboundOrder, StockTransfer, StockWriteOff).
    /// </summary>
    [HttpGet("reference")]
    public async Task<ActionResult<StockLedgerRefDto>> GetReference([FromQuery] string refType, [FromQuery] int refId)
    {
        try
        {
            var ref_ = await _service.GetReferenceAsync(refType, refId);
            if (ref_ == null) return NotFound($"Reference {refType}#{refId} not found.");
            return Ok(ref_);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock ledger reference {RefType}#{RefId}", refType, refId);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>
    /// Lấy toàn bộ ledger của 1 SKU (dùng cho SKU detail page).
    /// </summary>
    [HttpGet("by-sku/{skuid}")]
    public async Task<ActionResult<List<StockLedgerDto>>> GetBySku(int skuid, [FromQuery] int top = 100)
    {
        try
        {
            var items = await _service.GetBySkuAsync(skuid, Math.Min(top, 500));
            return Ok(items);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock ledger for SKU {Skuid}", skuid);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    private int? GetCurrentUserId()
    {
        var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value;
        return int.TryParse(raw, out var id) ? id : null;
    }

    private string? GetCurrentRole()
    {
        return User.FindFirst(ClaimTypes.Role)?.Value;
    }
}
