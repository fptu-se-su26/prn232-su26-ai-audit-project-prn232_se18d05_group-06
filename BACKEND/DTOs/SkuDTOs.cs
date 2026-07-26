using System.ComponentModel.DataAnnotations;

namespace BACKEND.DTOs;

/// <summary>
/// UC012 - Đăng ký & Đồng bộ Mã vạch SKU Mới
/// DTO đầy đủ trả về cho client (lưu cả QR base64 để preview ngay).
/// </summary>
public class SkuDto
{
    public int Skuid { get; set; }
    public string Skucode { get; set; } = null!;
    public string? Barcode { get; set; }

    /// <summary>QR Code dạng base64 PNG (cho UI preview).</summary>
    public string? Qrcode { get; set; }

    /// <summary>Payload text được encode trong QR (thường = SkuCode).</summary>
    public string? QrPayload { get; set; }

    public string ProductName { get; set; } = null!;
    public int? CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public int? CustomerId { get; set; }
    public string? CustomerName { get; set; }

    public decimal? WeightKg { get; set; }
    public decimal? LengthCm { get; set; }
    public decimal? WidthCm { get; set; }
    public decimal? HeightCm { get; set; }
    public decimal? VolumeCbm { get; set; }

    public string? StorageTemp { get; set; }
    public bool? IsFragile { get; set; }
    public bool? IsHazmat { get; set; }
    public bool? IsHeavy { get; set; }

    public int? SafetyMinQty { get; set; }
    public int? SafetyDebounceH { get; set; }
    public int? ExpiryDays { get; set; }

    public bool? IsActive { get; set; }
    public DateTime? CreatedAt { get; set; }
    public int? CreatedBy { get; set; }
    public string? CreatedByName { get; set; }
}

/// <summary>
/// Request tạo SKU mới.
/// </summary>
public class CreateSkuRequestDto
{
    [Required(ErrorMessage = "Mã SKU là bắt buộc")]
    [StringLength(50, MinimumLength = 2, ErrorMessage = "Mã SKU từ 2–50 ký tự")]
    [RegularExpression(@"^[A-Za-z0-9\-_.]+$", ErrorMessage = "Mã SKU chỉ chứa chữ, số, dấu - _ .")]
    public string Skucode { get; set; } = null!;

    [Required(ErrorMessage = "Tên sản phẩm là bắt buộc")]
    [StringLength(200, MinimumLength = 2, ErrorMessage = "Tên sản phẩm từ 2–200 ký tự")]
    public string ProductName { get; set; } = null!;

    /// <summary>Barcode (EAN-13, Code-128, v.v.). Nếu để trống sẽ auto-fill = SkuCode.</summary>
    [StringLength(50, ErrorMessage = "Barcode tối đa 50 ký tự")]
    public string? Barcode { get; set; }

    public int? CategoryId { get; set; }
    public int? CustomerId { get; set; }

    [Range(0, 999999.99, ErrorMessage = "Trọng lượng không hợp lệ")]
    public decimal? WeightKg { get; set; }

    [Range(0, 999999.99)] public decimal? LengthCm { get; set; }
    [Range(0, 999999.99)] public decimal? WidthCm { get; set; }
    [Range(0, 999999.99)] public decimal? HeightCm { get; set; }
    [Range(0, 999999.99)] public decimal? VolumeCbm { get; set; }

    /// <summary>AMBIENT | CHILLED | FROZEN</summary>
    [StringLength(20)]
    public string? StorageTemp { get; set; }

    public bool? IsFragile { get; set; }
    public bool? IsHazmat { get; set; }
    public bool? IsHeavy { get; set; }

    [Range(0, int.MaxValue)] public int? SafetyMinQty { get; set; }
    [Range(0, 8760)] public int? SafetyDebounceH { get; set; }
    [Range(0, 36500)] public int? ExpiryDays { get; set; }

    /// <summary>Tự sinh QR base64 chứa SkuCode.</summary>
    public bool AutoGenerateQrcode { get; set; } = true;

    /// <summary>Tự fill Barcode = SkuCode nếu để trống.</summary>
    public bool AutoGenerateBarcode { get; set; } = true;
}

/// <summary>
/// Request cập nhật SKU (không cho đổi SkuCode để không vỡ ledger).
/// </summary>
public class UpdateSkuRequestDto
{
    [Required(ErrorMessage = "Tên sản phẩm là bắt buộc")]
    [StringLength(200, MinimumLength = 2)]
    public string ProductName { get; set; } = null!;

    [StringLength(50)]
    public string? Barcode { get; set; }

    public int? CategoryId { get; set; }
    public int? CustomerId { get; set; }

    [Range(0, 999999.99)] public decimal? WeightKg { get; set; }
    [Range(0, 999999.99)] public decimal? LengthCm { get; set; }
    [Range(0, 999999.99)] public decimal? WidthCm { get; set; }
    [Range(0, 999999.99)] public decimal? HeightCm { get; set; }
    [Range(0, 999999.99)] public decimal? VolumeCbm { get; set; }

    [StringLength(20)] public string? StorageTemp { get; set; }
    public bool? IsFragile { get; set; }
    public bool? IsHazmat { get; set; }
    public bool? IsHeavy { get; set; }

    [Range(0, int.MaxValue)] public int? SafetyMinQty { get; set; }
    [Range(0, 8760)] public int? SafetyDebounceH { get; set; }
    [Range(0, 36500)] public int? ExpiryDays { get; set; }
    public bool? IsActive { get; set; }
}

/// <summary>
/// Bộ lọc + phân trang cho danh sách SKU.
/// </summary>
public class SkuListFilterDto
{
    public string? Skucode { get; set; }
    public string? ProductName { get; set; }
    public string? Barcode { get; set; }
    public int? CategoryId { get; set; }
    public int? CustomerId { get; set; }
    public bool? IsActive { get; set; }
    public DateTime? CreatedFrom { get; set; }
    public DateTime? CreatedTo { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}

public class SkuPagedResultDto
{
    public List<SkuDto> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    public bool HasPreviousPage => PageNumber > 1;
    public bool HasNextPage => PageNumber < TotalPages;
}

/// <summary>
/// Trả về khi tạo SKU thành công — kèm QR PNG bytes để FE in nhãn ngay.
/// </summary>
public class SkuRegistrationResultDto
{
    public SkuDto Sku { get; set; } = null!;
    public string? QrPngBase64 { get; set; }
    public string? BarcodePngBase64 { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class SkuSummaryDto
{
    public int TotalSku { get; set; }
    public int ActiveSku { get; set; }
    public int InactiveSku { get; set; }
    public int NewThisWeek { get; set; }
    public int[]? ByCategory { get; set; }
}
