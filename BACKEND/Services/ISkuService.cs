using BACKEND.DTOs;

namespace BACKEND.Services;

/// <summary>
/// UC012 - Đăng ký & Đồng bộ Mã vạch SKU Mới.
/// CRUD SKU + auto-generate QR (QRCoder) + Barcode (ZXing.Net).
/// </summary>
public interface ISkuService
{
    Task<SkuPagedResultDto> ListAsync(SkuListFilterDto filter, int? currentUserId, string? currentRole);
    Task<SkuDto?> GetByIdAsync(int id);
    Task<SkuDto?> GetByCodeAsync(string skucode);
    Task<SkuDto?> GetByBarcodeAsync(string barcode);
    Task<SkuSummaryDto> GetSummaryAsync();
    Task<SkuRegistrationResultDto> CreateAsync(CreateSkuRequestDto req, int currentUserId);
    Task<SkuDto> UpdateAsync(int id, UpdateSkuRequestDto req, int currentUserId);
    Task<bool> SoftDeleteAsync(int id, int currentUserId);
    Task<byte[]> GenerateQrPngAsync(string skucode, int size = 300);
    Task<byte[]> GenerateBarcodePngAsync(string barcode, int width = 300, int height = 80);
}
