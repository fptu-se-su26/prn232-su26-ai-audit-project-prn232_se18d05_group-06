using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using BACKEND.DTOs;
using BACKEND.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BACKEND.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StockWriteOffsController : ControllerBase
{
    private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB
    private static readonly string[] AllowedContentTypes =
        { "image/jpeg", "image/png", "image/webp", "image/gif" };

    private readonly IStockWriteOffService _service;
    private readonly IS3StorageService _storage;
    private readonly ILogger<StockWriteOffsController> _logger;

    public StockWriteOffsController(
        IStockWriteOffService service,
        IS3StorageService storage,
        ILogger<StockWriteOffsController> logger)
    {
        _service = service;
        _storage = storage;
        _logger = logger;
    }

    public class WriteOffPhotoUploadDto
    {
        public IFormFile File { get; set; }
    }

    // POST /api/stockwriteoffs/photos/upload-public - Upload ảnh trước khi tạo phiếu
    [HttpPost("photos/upload-public")]
    [RequestSizeLimit(20_000_000)]
    public async Task<ActionResult> UploadPhotoPublic([FromForm] WriteOffPhotoUploadDto request)
    {
        var file = request.File;
        try
        {
            if (file == null || file.Length == 0)
                return BadRequest("File is required.");
            if (file.Length > MaxFileSizeBytes)
                return BadRequest("File exceeds the 10 MB size limit.");
            if (!AllowedContentTypes.Contains(file.ContentType))
                return BadRequest("Only image files (jpeg, png, webp, gif) are allowed.");

            string photoUrl;
            await using (var stream = file.OpenReadStream())
            {
                photoUrl = await _storage.UploadAsync(stream, file.FileName, file.ContentType, "writeoff-photos");
            }
            return Ok(new { photoUrl });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error uploading write-off photo.");
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    // GET /api/stockwriteoffs/options
    [HttpGet("options")]
    public async Task<ActionResult<StockWriteOffOptionsDto>> GetOptions()
    {
        try
        {
            var options = await _service.GetOptionsAsync();
            return Ok(options);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting stock write-off options.");
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    // GET /api/stockwriteoffs?status=PENDING&page=1&pageSize=10
    [HttpGet]
    public async Task<ActionResult<StockWriteOffPagedResultDto>> GetList(
        [FromQuery] string? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        try
        {
            var result = await _service.GetListAsync(status, page, pageSize);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting write-off list.");
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    // GET /api/stockwriteoffs/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<StockWriteOffResponseDto>> GetById(int id)
    {
        try
        {
            var item = await _service.GetByIdAsync(id);
            if (item == null) return NotFound(new { message = $"Write-off #{id} không tồn tại." });
            return Ok(item);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting write-off {Id}.", id);
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    // POST /api/stockwriteoffs - W&F tạo phiếu
    [HttpPost]
    [Authorize(Roles = "ADMIN,WAREHOUSE,WF")]
    public async Task<ActionResult<StockWriteOffResponseDto>> Create(
        [FromBody] CreateStockWriteOffRequestDto request)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _service.CreateAsync(request, userId);
            return CreatedAtAction(nameof(GetById), new { id = result.WriteOffId }, result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating write-off.");
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    // POST /api/stockwriteoffs/{id}/approve - Admin duyệt
    [HttpPost("{id:int}/approve")]
    [Authorize(Roles = "ADMIN")]
    public async Task<ActionResult<StockWriteOffResponseDto>> Approve(
        int id,
        [FromBody] ApproveWriteOffRequestDto? request = null)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _service.ApproveAsync(id, request ?? new ApproveWriteOffRequestDto(), userId);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error approving write-off {Id}.", id);
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    // POST /api/stockwriteoffs/{id}/reject - Admin từ chối
    [HttpPost("{id:int}/reject")]
    [Authorize(Roles = "ADMIN")]
    public async Task<ActionResult<StockWriteOffResponseDto>> Reject(
        int id,
        [FromBody] RejectWriteOffRequestDto request)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _service.RejectAsync(id, request, userId);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error rejecting write-off {Id}.", id);
            return StatusCode(500, new { message = "Internal server error", detail = ex.Message });
        }
    }

    private int? GetCurrentUserId()
    {
        var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst("sub")?.Value;

        if (int.TryParse(raw, out var id))
        {
            // Admin built-in có UserID=0, fallback về null
            return id > 0 ? id : (int?)null;
        }
        return null;
    }
}
