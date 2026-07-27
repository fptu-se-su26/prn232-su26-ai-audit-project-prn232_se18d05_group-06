using System.Security.Claims;
using BACKEND.DTOs;
using BACKEND.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Controllers;

/// <summary>
/// UC012 - Đăng ký & Đồng bộ Mã vạch SKU Mới.
/// CRUD SKU + sinh QR/Barcode cho scan-IN/OUT (UC001, UC004).
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "ADMIN,WAREHOUSE,WF")]
public class SkusController : ControllerBase
{
    private readonly ISkuService _service;
    private readonly ILogger<SkusController> _logger;

    public SkusController(ISkuService service, ILogger<SkusController> logger)
    {
        _service = service;
        _logger = logger;
    }

    /// <summary>Danh sách SKU (filter + phân trang).</summary>
    [HttpGet]
    public async Task<ActionResult<SkuPagedResultDto>> List([FromQuery] SkuListFilterDto filter)
    {
        try
        {
            var userId = GetCurrentUserId();
            var role = GetCurrentRole();
            var result = await _service.ListAsync(filter, userId, role);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error listing SKUs");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Tổng hợp SKU cho dashboard.</summary>
    [HttpGet("summary")]
    public async Task<ActionResult<SkuSummaryDto>> Summary()
    {
        try
        {
            return Ok(await _service.GetSummaryAsync());
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting SKU summary");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Lấy chi tiết SKU theo id.</summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<SkuDto>> GetById(int id)
    {
        try
        {
            var sku = await _service.GetByIdAsync(id);
            if (sku == null) return NotFound($"SKU #{id} không tồn tại.");
            return Ok(sku);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting SKU {Id}", id);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Tra cứu SKU theo SkuCode (dùng cho UC001 scan QR).</summary>
    [HttpGet("by-code/{skucode}")]
    public async Task<ActionResult<SkuDto>> GetByCode(string skucode)
    {
        try
        {
            // ASP.NET có thể URL-encode dấu + thành space → đảm bảo restore
            var code = skucode.Replace(' ', '+');
            var sku = await _service.GetByCodeAsync(code);
            if (sku == null) return NotFound($"SKU với mã '{skucode}' không tồn tại.");
            return Ok(sku);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting SKU by code {Code}", skucode);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Tra cứu SKU theo Barcode (dùng cho UC001 scan Barcode).</summary>
    [HttpGet("by-barcode/{barcode}")]
    public async Task<ActionResult<SkuDto>> GetByBarcode(string barcode)
    {
        try
        {
            var bc = barcode.Replace(' ', '+');
            var sku = await _service.GetByBarcodeAsync(bc);
            if (sku == null) return NotFound($"SKU với barcode '{barcode}' không tồn tại.");
            return Ok(sku);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting SKU by barcode {Barcode}", barcode);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Đăng ký SKU mới.</summary>
    [HttpPost]
    public async Task<ActionResult<SkuRegistrationResultDto>> Create([FromBody] CreateSkuRequestDto req)
    {
        try
        {
            var userId = GetCurrentUserId() ?? 0;
            var result = await _service.CreateAsync(req, userId);
            return CreatedAtAction(nameof(GetById), new { id = result.Sku.Skuid }, result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ex.Message);
        }
        catch (DbUpdateException ex)
        {
            var inner = ex.InnerException;
            var innerMsg = inner?.Message ?? ex.Message;
            _logger.LogError(ex, "DB update error creating SKU: {Inner}", innerMsg);
            return StatusCode(500, $"DB update error: {innerMsg}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating SKU");
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Cập nhật SKU (không cho đổi SkuCode).</summary>
    [HttpPut("{id}")]
    public async Task<ActionResult<SkuDto>> Update(int id, [FromBody] UpdateSkuRequestDto req)
    {
        try
        {
            var userId = GetCurrentUserId() ?? 0;
            var dto = await _service.UpdateAsync(id, req, userId);
            return Ok(dto);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating SKU {Id}", id);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Vô hiệu hóa SKU (soft delete = IsActive=false). Không thể vô hiệu hóa nếu đang có tồn kho.</summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> SoftDelete(int id)
    {
        try
        {
            var userId = GetCurrentUserId() ?? 0;
            var ok = await _service.SoftDeleteAsync(id, userId);
            if (!ok) return NotFound($"SKU #{id} không tồn tại.");
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error soft-deleting SKU {Id}", id);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Sinh QR PNG bytes để in nhãn.</summary>
    [HttpGet("{id}/qr-image")]
    [AllowAnonymous]
    public async Task<IActionResult> GetQrImage(int id, [FromQuery] int size = 300)
    {
        try
        {
            var sku = await _service.GetByIdAsync(id);
            if (sku == null) return NotFound();
            var bytes = await _service.GenerateQrPngAsync(sku.Skucode, size);
            return File(bytes, "image/png");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating QR for SKU {Id}", id);
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    /// <summary>Sinh Barcode PNG bytes để in nhãn.</summary>
    [HttpGet("{id}/barcode-image")]
    [AllowAnonymous]
    public async Task<IActionResult> GetBarcodeImage(int id, [FromQuery] int width = 300, [FromQuery] int height = 80)
    {
        try
        {
            var sku = await _service.GetByIdAsync(id);
            if (sku == null) return NotFound();
            if (string.IsNullOrEmpty(sku.Barcode))
                return BadRequest("SKU chưa có Barcode.");
            var bytes = await _service.GenerateBarcodePngAsync(sku.Barcode, width, height);
            return File(bytes, "image/png");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating Barcode for SKU {Id}", id);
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
