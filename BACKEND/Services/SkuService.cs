using System.Text.RegularExpressions;
using BACKEND.DTOs;
using BACKEND.Models;
using Microsoft.EntityFrameworkCore;
using QRCoder;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using ZXing;
using ZXing.Common;

namespace BACKEND.Services;

public class SkuService : ISkuService
{
    private readonly SmartLogAiContext _context;
    private readonly ILogger<SkuService> _logger;

    public SkuService(SmartLogAiContext context, ILogger<SkuService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<SkuPagedResultDto> ListAsync(SkuListFilterDto filter, int? currentUserId, string? currentRole)
    {
        var query = _context.Skus
            .AsNoTracking()
            .Include(s => s.Category)
            .Include(s => s.Customer)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.Skucode))
        {
            var code = filter.Skucode.Trim().ToLower();
            query = query.Where(s => s.Skucode != null && s.Skucode.ToLower().Contains(code));
        }

        if (!string.IsNullOrWhiteSpace(filter.ProductName))
        {
            var name = filter.ProductName.Trim().ToLower();
            query = query.Where(s => s.ProductName.ToLower().Contains(name));
        }

        if (!string.IsNullOrWhiteSpace(filter.Barcode))
        {
            var bc = filter.Barcode.Trim().ToLower();
            query = query.Where(s => s.Barcode != null && s.Barcode.ToLower().Contains(bc));
        }

        if (filter.CategoryId.HasValue) query = query.Where(s => s.CategoryId == filter.CategoryId.Value);
        if (filter.CustomerId.HasValue) query = query.Where(s => s.CustomerId == filter.CustomerId.Value);
        if (filter.IsActive.HasValue) query = query.Where(s => s.IsActive == filter.IsActive.Value);

        if (filter.CreatedFrom.HasValue) query = query.Where(s => s.CreatedAt >= filter.CreatedFrom.Value);
        if (filter.CreatedTo.HasValue)
        {
            var to = filter.CreatedTo.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(s => s.CreatedAt <= to);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(s => s.CreatedAt ?? DateTime.MinValue)
            .ThenByDescending(s => s.Skuid)
            .Skip((filter.PageNumber - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .ToListAsync();

        return new SkuPagedResultDto
        {
            Items = items.Select(MapToDto).ToList(),
            TotalCount = totalCount,
            PageNumber = filter.PageNumber,
            PageSize = filter.PageSize
        };
    }

    public async Task<SkuDto?> GetByIdAsync(int id)
    {
        var sku = await _context.Skus
            .AsNoTracking()
            .Include(s => s.Category)
            .Include(s => s.Customer)
            .FirstOrDefaultAsync(s => s.Skuid == id);
        return sku == null ? null : MapToDto(sku);
    }

    public async Task<SkuDto?> GetByCodeAsync(string skucode)
    {
        if (string.IsNullOrWhiteSpace(skucode)) return null;
        var code = skucode.Trim();
        var sku = await _context.Skus
            .AsNoTracking()
            .Include(s => s.Category)
            .Include(s => s.Customer)
            .FirstOrDefaultAsync(s => s.Skucode == code);
        return sku == null ? null : MapToDto(sku);
    }

    public async Task<SkuDto?> GetByBarcodeAsync(string barcode)
    {
        if (string.IsNullOrWhiteSpace(barcode)) return null;
        var bc = barcode.Trim();
        var sku = await _context.Skus
            .AsNoTracking()
            .Include(s => s.Category)
            .Include(s => s.Customer)
            .FirstOrDefaultAsync(s => s.Barcode == bc);
        return sku == null ? null : MapToDto(sku);
    }

    public async Task<SkuSummaryDto> GetSummaryAsync()
    {
        var total = await _context.Skus.CountAsync();
        var active = await _context.Skus.CountAsync(s => s.IsActive == true);
        var inactive = total - active;
        var weekAgo = DateTime.UtcNow.AddDays(-7);
        var newThisWeek = await _context.Skus.CountAsync(s => s.CreatedAt >= weekAgo);

        return new SkuSummaryDto
        {
            TotalSku = total,
            ActiveSku = active,
            InactiveSku = inactive,
            NewThisWeek = newThisWeek
        };
    }

    public async Task<SkuRegistrationResultDto> CreateAsync(CreateSkuRequestDto req, int currentUserId)
    {
        // ===== Validate =====
        var skucode = req.Skucode.Trim();
        if (!Regex.IsMatch(skucode, @"^[A-Za-z0-9\-_.]+$"))
        {
            throw new ArgumentException("Mã SKU chỉ chứa chữ, số và dấu - _ .");
        }

        var codeExists = await _context.Skus.AnyAsync(s => s.Skucode == skucode);
        if (codeExists)
        {
            throw new InvalidOperationException($"Mã SKU '{skucode}' đã tồn tại trong hệ thống.");
        }

        var barcode = req.Barcode?.Trim();
        if (string.IsNullOrEmpty(barcode) && req.AutoGenerateBarcode)
        {
            barcode = skucode;
        }

        if (!string.IsNullOrEmpty(barcode))
        {
            var bcExists = await _context.Skus.AnyAsync(s => s.Barcode == barcode);
            if (bcExists)
            {
                throw new InvalidOperationException($"Barcode '{barcode}' đã tồn tại trong hệ thống.");
            }
        }

        if (req.CategoryId.HasValue)
        {
            var catExists = await _context.ProductCategories.AnyAsync(c => c.CategoryId == req.CategoryId.Value);
            if (!catExists) throw new ArgumentException($"CategoryId {req.CategoryId} không tồn tại.");
        }

        if (req.CustomerId.HasValue)
        {
            var custExists = await _context.Customers.AnyAsync(c => c.CustomerId == req.CustomerId.Value);
            if (!custExists) throw new ArgumentException($"CustomerId {req.CustomerId} không tồn tại.");
        }

        // ===== Build entity =====
        // Build entity. Note:
        //   - VolumeCbm is computed by DB → do NOT set.
        //   - QRCode column has max length 200 (see SmartLogAiContext) → do NOT store base64 PNG here.
        //     We store only the QR payload (usually = SkuCode) in Qrcode, and generate base64 on-demand.
        var qrPayload = skucode;
        string? qrBase64 = null;
        if (req.AutoGenerateQrcode)
        {
            qrBase64 = GenerateQrBase64(qrPayload, 200); // 200px → ~1500 chars base64, but we DON'T store it
        }

        var sku = new Sku
        {
            Skucode = skucode,
            Barcode = barcode,
            Qrcode = qrPayload, // QR field contains the payload (text), NOT base64
            ProductName = req.ProductName.Trim(),
            CategoryId = req.CategoryId,
            CustomerId = req.CustomerId,
            WeightKg = req.WeightKg,
            LengthCm = req.LengthCm,
            WidthCm = req.WidthCm,
            HeightCm = req.HeightCm,
            StorageTemp = req.StorageTemp,
            IsFragile = req.IsFragile,
            IsHazmat = req.IsHazmat,
            IsHeavy = req.IsHeavy,
            SafetyMinQty = req.SafetyMinQty,
            SafetyDebounceH = req.SafetyDebounceH,
            ExpiryDays = req.ExpiryDays,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.Skus.Add(sku);
        await _context.SaveChangesAsync();

        // Reload với navigation
        var reloaded = await _context.Skus
            .Include(s => s.Category)
            .Include(s => s.Customer)
            .FirstOrDefaultAsync(s => s.Skuid == sku.Skuid);

        // Prepare DTO for client. Since Qrcode column in DB stores payload (text),
        // we override Qrcode field in the returned DTO with the freshly-generated base64
        // so the FE can preview the QR image immediately.
        var dto = MapToDto(reloaded ?? sku);
        dto.Qrcode = qrBase64; // base64 PNG for preview
        dto.QrPayload = qrPayload;

        string? barcodePngBase64 = null;
        if (!string.IsNullOrEmpty(barcode))
        {
            try
            {
                var pngBytes = GenerateBarcodePngBytes(barcode, 300, 80);
                barcodePngBase64 = Convert.ToBase64String(pngBytes);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to generate barcode PNG for {Barcode}", barcode);
            }
        }

        return new SkuRegistrationResultDto
        {
            Sku = dto,
            QrPngBase64 = qrBase64,
            BarcodePngBase64 = barcodePngBase64,
            Message = $"Đăng ký SKU '{skucode}' thành công."
        };
    }

    public async Task<SkuDto> UpdateAsync(int id, UpdateSkuRequestDto req, int currentUserId)
    {
        var sku = await _context.Skus.FirstOrDefaultAsync(s => s.Skuid == id);
        if (sku == null)
        {
            throw new KeyNotFoundException($"SKU #{id} không tồn tại.");
        }

        // Nếu barcode đổi → check unique
        var newBarcode = req.Barcode?.Trim();
        if (!string.IsNullOrEmpty(newBarcode) && newBarcode != sku.Barcode)
        {
            var bcExists = await _context.Skus.AnyAsync(s => s.Barcode == newBarcode && s.Skuid != id);
            if (bcExists) throw new InvalidOperationException($"Barcode '{newBarcode}' đã thuộc về SKU khác.");
            sku.Barcode = newBarcode;
        }

        if (req.CategoryId.HasValue)
        {
            var catExists = await _context.ProductCategories.AnyAsync(c => c.CategoryId == req.CategoryId.Value);
            if (!catExists) throw new ArgumentException($"CategoryId {req.CategoryId} không tồn tại.");
        }

        if (req.CustomerId.HasValue)
        {
            var custExists = await _context.Customers.AnyAsync(c => c.CustomerId == req.CustomerId.Value);
            if (!custExists) throw new ArgumentException($"CustomerId {req.CustomerId} không tồn tại.");
        }

        sku.ProductName = req.ProductName.Trim();
        sku.CategoryId = req.CategoryId;
        sku.CustomerId = req.CustomerId;
        sku.WeightKg = req.WeightKg;
        sku.LengthCm = req.LengthCm;
        sku.WidthCm = req.WidthCm;
        sku.HeightCm = req.HeightCm;
        // VolumeCbm is computed by DB → leave it untouched
        sku.StorageTemp = req.StorageTemp;
        sku.IsFragile = req.IsFragile;
        sku.IsHazmat = req.IsHazmat;
        sku.IsHeavy = req.IsHeavy;
        sku.SafetyMinQty = req.SafetyMinQty;
        sku.SafetyDebounceH = req.SafetyDebounceH;
        sku.ExpiryDays = req.ExpiryDays;
        if (req.IsActive.HasValue) sku.IsActive = req.IsActive.Value;

        await _context.SaveChangesAsync();

        var reloaded = await _context.Skus
            .AsNoTracking()
            .Include(s => s.Category)
            .Include(s => s.Customer)
            .FirstOrDefaultAsync(s => s.Skuid == id);
        return MapToDto(reloaded ?? sku);
    }

    public async Task<bool> SoftDeleteAsync(int id, int currentUserId)
    {
        var sku = await _context.Skus.FirstOrDefaultAsync(s => s.Skuid == id);
        if (sku == null) return false;

        // Không cho xóa nếu SKU đang có tồn kho > 0
        var hasInventory = await _context.Inventories.AnyAsync(i => i.Skuid == id && i.Quantity > 0);
        if (hasInventory)
        {
            throw new InvalidOperationException(
                $"Không thể vô hiệu hóa SKU '{sku.Skucode}' vì đang còn tồn kho. Hãy xuất/chuyển/thanh lý trước.");
        }

        sku.IsActive = false;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<byte[]> GenerateQrPngAsync(string skucode, int size = 300)
    {
        var sku = await _context.Skus.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Skucode == skucode);
        var payload = sku?.Qrcode ?? skucode;
        return GenerateQrPngBytes(payload, size);
    }

    public async Task<byte[]> GenerateBarcodePngAsync(string barcode, int width = 300, int height = 80)
    {
        if (string.IsNullOrWhiteSpace(barcode))
            throw new ArgumentException("Barcode không được rỗng.");

        var sku = await _context.Skus.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Barcode == barcode);
        var actual = sku?.Barcode ?? barcode;
        return GenerateBarcodePngBytes(actual, width, height);
    }

    // ===== Helpers =====

    private static string GenerateQrBase64(string payload, int size)
    {
        using var qr = new QRCodeGenerator();
        var data = qr.CreateQrCode(payload, QRCodeGenerator.ECCLevel.Q);
        using var png = new PngByteQRCode(data);
        var bytes = png.GetGraphic(size / 30);
        return Convert.ToBase64String(bytes);
    }

    private static byte[] GenerateQrPngBytes(string payload, int size)
    {
        using var qr = new QRCodeGenerator();
        var data = qr.CreateQrCode(payload, QRCodeGenerator.ECCLevel.Q);
        using var png = new PngByteQRCode(data);
        return png.GetGraphic(size / 30);
    }

    private static byte[] GenerateBarcodePngBytes(string barcode, int width, int height)
    {
        var writer = new BarcodeWriterPixelData
        {
            Format = BarcodeFormat.CODE_128,
            Options = new EncodingOptions
            {
                Width = width,
                Height = height,
                Margin = 5,
                PureBarcode = false
            }
        };
        var pixelData = writer.Write(barcode);

        // Convert PixelData (BGRA) → PNG via System.Drawing.Common (cross-platform: dùng ImageSharp vì csproj có)
        using var image = new Image<Rgba32>(pixelData.Width, pixelData.Height);

        for (int y = 0; y < pixelData.Height; y++)
        {
            int rowOffset = y * pixelData.Width * 4;
            for (int x = 0; x < pixelData.Width; x++)
            {
                int idx = rowOffset + x * 4;
                byte b = pixelData.Pixels[idx];
                byte g = pixelData.Pixels[idx + 1];
                byte r = pixelData.Pixels[idx + 2];
                // Trắng nếu cả 3 kênh > 128, đen nếu ngược lại (BGRA từ ZXing).
                bool isWhite = (b > 128 && g > 128 && r > 128);
                var color = isWhite
                    ? new Rgba32(255, 255, 255, 255)
                    : new Rgba32(0, 0, 0, 255);
                image[x, y] = color;
            }
        }

        using var ms = new MemoryStream();
        image.SaveAsPng(ms);
        return ms.ToArray();
    }

    private static SkuDto MapToDto(Sku s) => new SkuDto
    {
        Skuid = s.Skuid,
        Skucode = s.Skucode,
        Barcode = s.Barcode,
        Qrcode = s.Qrcode,
        QrPayload = s.Skucode,
        ProductName = s.ProductName,
        CategoryId = s.CategoryId,
        CategoryName = s.Category?.CategoryName,
        CustomerId = s.CustomerId,
        CustomerName = s.Customer?.CompanyName,
        WeightKg = s.WeightKg,
        LengthCm = s.LengthCm,
        WidthCm = s.WidthCm,
        HeightCm = s.HeightCm,
        VolumeCbm = s.VolumeCbm,
        StorageTemp = s.StorageTemp,
        IsFragile = s.IsFragile,
        IsHazmat = s.IsHazmat,
        IsHeavy = s.IsHeavy,
        SafetyMinQty = s.SafetyMinQty,
        SafetyDebounceH = s.SafetyDebounceH,
        ExpiryDays = s.ExpiryDays,
        IsActive = s.IsActive,
        CreatedAt = s.CreatedAt
    };
}
