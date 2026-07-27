using System.ComponentModel.DataAnnotations;

namespace BACKEND.DTOs;

public class CreateStockWriteOffRequestDto
{
    [Required]
    public int Skuid { get; set; }

    [Required]
    public int BinId { get; set; }

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Số lượng thanh lý phải lớn hơn 0.")]
    public int Quantity { get; set; }

    [Required]
    [StringLength(500, MinimumLength = 5, ErrorMessage = "Lý do thanh lý từ 5–500 ký tự.")]
    public string Reason { get; set; } = string.Empty;

    /// <summary>URL ảnh bằng chứng (đã upload lên S3 trước). Bắt buộc tối thiểu 2 ảnh.</summary>
    [Required]
    [MinLength(2, ErrorMessage = "Cần ít nhất 2 ảnh bằng chứng theo UC002.")]
    public List<string> PhotoUrls { get; set; } = new();
}

public class ApproveWriteOffRequestDto
{
    /// <summary>Ghi chú của Admin khi duyệt (tùy chọn).</summary>
    [StringLength(500)]
    public string? Note { get; set; }
}

public class RejectWriteOffRequestDto
{
    [Required]
    [StringLength(500, MinimumLength = 3, ErrorMessage = "Vui lòng nhập lý do từ chối (3–500 ký tự).")]
    public string Note { get; set; } = string.Empty;
}

public class StockWriteOffResponseDto
{
    public int WriteOffId { get; set; }
    public string WriteOffCode { get; set; } = string.Empty;
    public int Skuid { get; set; }
    public string Skucode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;

    public int BinId { get; set; }
    public string BinCode { get; set; } = string.Empty;
    public string ZoneName { get; set; } = string.Empty;

    public int Quantity { get; set; }
    public string Status { get; set; } = string.Empty;

    /// <summary>Lý do thanh lý (text).</summary>
    public string Reason { get; set; } = string.Empty;

    /// <summary>Danh sách URL ảnh bằng chứng.</summary>
    public List<string> PhotoUrls { get; set; } = new();

    public int? ApprovedBy { get; set; }
    public string? ApprovedByName { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? ApprovalNote { get; set; }

    public int? CreatedBy { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime? CreatedAt { get; set; }

    public int AvailableInBin { get; set; }
}

public class StockWriteOffPagedResultDto
{
    public int TotalCount { get; set; }
    public int TotalPending { get; set; }
    public int TotalApproved { get; set; }
    public int TotalRejected { get; set; }
    public List<StockWriteOffResponseDto> Items { get; set; } = new();
}

public class StockWriteOffOptionsDto
{
    /// <summary>SKU có tồn kho > 0 (dùng để thao tác).</summary>
    public List<WriteOffSkuOptionDto> Skus { get; set; } = new();

    /// <summary>Bin chứa tồn (kèm SkuId/Quantity).</summary>
    public List<WriteOffBinOptionDto> Bins { get; set; } = new();

    /// <summary>
    /// Tất cả SKU đang active (kể cả chưa nhập kho).
    /// FE dùng để tra cứu/hướng dẫn khi vừa đăng ký SKU mới ở UC012.
    /// </summary>
    public List<WriteOffSkuOptionDto> AvailableSkus { get; set; } = new();

    /// <summary>Số SKU đang active nhưng chưa có tồn kho (cần nhập kho trước khi thanh lý).</summary>
    public int AvailableSkusWithoutStock { get; set; }
}

public class WriteOffSkuOptionDto
{
    public int Skuid { get; set; }
    public string Skucode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
}

public class WriteOffBinOptionDto
{
    public int BinId { get; set; }
    public string BinCode { get; set; } = string.Empty;
    public string ZoneName { get; set; } = string.Empty;
    public int Skuid { get; set; }
    public int Quantity { get; set; }
}

/// <summary>Dùng nội bộ khi serialize/deserialize Reason field thành JSON.</summary>
public class WriteOffReasonPayload
{
    public string Reason { get; set; } = string.Empty;
    public List<string> PhotoUrls { get; set; } = new();
}
