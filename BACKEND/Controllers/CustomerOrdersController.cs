using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using BACKEND.DTOs;
using BACKEND.Models;
using BACKEND.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/customer/orders")]
    public class CustomerOrdersController : ControllerBase
    {
        private readonly ICustomerOrderTrackingService _trackingService;
        private readonly IPricingEngineService _pricingEngine;
        private readonly IInvoiceOcrService _invoiceOcr;
        private readonly SmartLogAiContext _context;

        public CustomerOrdersController(
            ICustomerOrderTrackingService trackingService,
            IPricingEngineService pricingEngine,
            IInvoiceOcrService invoiceOcr,
            SmartLogAiContext context)
        {
            _trackingService = trackingService;
            _pricingEngine = pricingEngine;
            _invoiceOcr = invoiceOcr;
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<List<CustomerOrderSummaryDto>>> GetOrders([FromQuery] bool? paidOnly)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { Message = "Missing or invalid user id claim." });
            }

            try
            {
                var result = await _trackingService.GetCustomerOrdersAsync(userId.Value, paidOnly == true);
                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = ex.Message });
            }
        }

        [HttpGet("{orderId:int}/tracking")]
        public async Task<ActionResult<CustomerOrderTrackingResponse>> GetOrderTracking(int orderId)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { Message = "Missing or invalid user id claim." });
            }

            try
            {
                var result = await _trackingService.GetOrderTrackingAsync(orderId, userId.Value);
                return Ok(result);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { Message = ex.Message });
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> CreateOrder([FromBody] CreateServiceOrderRequest request)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { Message = "Missing or invalid user id claim." });
            }

            // Find or bootstrap customer profile for this user.
            var customer = await ResolveCustomerAsync(userId.Value);
            if (customer == null)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = "Current user is not linked to an active customer profile." });
            }

            var serviceType = string.IsNullOrWhiteSpace(request.ServiceType)
                ? "TRANSPORT"
                : request.ServiceType.Trim().ToUpperInvariant();

            var deliverySpeed = string.IsNullOrWhiteSpace(request.DeliverySpeed)
                ? "STANDARD"
                : request.DeliverySpeed.Trim().ToUpperInvariant();

            if (serviceType == "STANDARD" || serviceType == "EXPRESS")
            {
                deliverySpeed = serviceType;
                serviceType = "TRANSPORT";
            }
            // Validations based on requirement
            if (serviceType == "TRANSPORT")
            {
                if (string.IsNullOrWhiteSpace(request.PickupAddress))
                    return BadRequest(new { Message = "Vui lòng nhập điểm lấy hàng." });
                if (string.IsNullOrWhiteSpace(request.DeliveryAddress))
                    return BadRequest(new { Message = "Vui lòng nhập điểm giao hàng." });
            }

            var finalCost = request.QuotedPrice;
            if (!finalCost.HasValue || finalCost.Value <= 0)
            {
                var quote = await _pricingEngine.CalculateQuoteAsync(new QuoteRequestDto
                {
                    PickupLat = (double)(request.PickupLat ?? 0),
                    PickupLng = (double)(request.PickupLng ?? 0),
                    DeliveryLat = (double)(request.DeliveryLat ?? 0),
                    DeliveryLng = (double)(request.DeliveryLng ?? 0),
                    WeightKg = (double)(request.TotalWeightKg ?? 1),
                    Cbm = (double)(request.TotalCBM ?? 0),
                    ServiceType = serviceType
                });

                finalCost = string.Equals(deliverySpeed, "EXPRESS", StringComparison.OrdinalIgnoreCase)
                    ? quote.ExpressPrice
                    : quote.StandardPrice;
            }

            var originalCost = finalCost ?? 0m;
            var today = DateOnly.FromDateTime(DateTime.Now);
            var customerTier = (customer.Tier ?? "BRONZE").Trim().ToUpperInvariant();

            var candidateVouchers = await _context.Vouchers
                .Where(v => v.IsUsed != true &&
                            v.ValidFrom <= today &&
                            v.ValidTo >= today &&
                            (v.CustomerId == null || v.CustomerId == customer.CustomerId) &&
                            (v.CustomerTier != null && v.CustomerTier.ToUpper() == customerTier) &&
                            (v.MinOrderValue == null || v.MinOrderValue <= originalCost))
                .ToListAsync();

            Voucher? bestVoucher = null;
            decimal bestDiscount = 0m;

            if (candidateVouchers.Any())
            {
                var evaluated = candidateVouchers.Select(v =>
                {
                    var percentDiscount = originalCost * ((v.DiscountPct ?? 0m) / 100m);
                    var fixedDiscount = v.DiscountAmount ?? 0m;
                    var maxCandidateDiscount = Math.Max(percentDiscount, fixedDiscount);
                    var cappedDiscount = Math.Min(maxCandidateDiscount, originalCost);
                    var roundedDiscount = decimal.Round(cappedDiscount, 0);

                    return new
                    {
                        Voucher = v,
                        Discount = roundedDiscount
                    };
                })
                .Where(x => x.Discount > 0m)
                .OrderByDescending(x => x.Discount)
                .ThenBy(x => x.Voucher.ValidTo)
                .ThenBy(x => x.Voucher.VoucherId)
                .FirstOrDefault();

                if (evaluated != null)
                {
                    bestVoucher = evaluated.Voucher;
                    bestDiscount = evaluated.Discount;
                }
            }

            var finalCostAfterDiscount = Math.Max(0m, decimal.Round(originalCost - bestDiscount, 0));

            var warehouseId = await ResolveWarehouseIdAsync(request.WarehouseID);
            if (warehouseId == null)
            {
                return BadRequest(new { Message = "Chưa có kho hoạt động để tạo đơn hàng. Vui lòng tạo kho trước." });
            }

            var order = new BACKEND.Models.ServiceOrder
            {
                OrderCode = "SO" + DateTime.Now.ToString("yyyyMMddHHmmss"),
                CustomerId = customer.CustomerId,
                WarehouseId = warehouseId.Value,
                ServiceType = serviceType,
                PickupAddress = request.PickupAddress,
                PickupLat = request.PickupLat,
                PickupLng = request.PickupLng,
                DeliveryAddress = request.DeliveryAddress,
                DeliveryLat = request.DeliveryLat,
                DeliveryLng = request.DeliveryLng,
                TotalWeightKg = request.TotalWeightKg,
                TotalCbm = request.TotalCBM,
                TotalPallets = request.TotalPallets,
                EstimatedCost = originalCost,
                VoucherId = bestVoucher?.VoucherId,
                DiscountAmount = bestDiscount,
                FinalCost = finalCostAfterDiscount,
                Status = "PENDING_PAYMENT",
                CreatedBy = userId.Value,
                CreatedAt = DateTime.Now
            };

            _context.ServiceOrders.Add(order);
            await _context.SaveChangesAsync();

            // Save individual items into OrderLines
            if (request.Items != null && request.Items.Any())
            {
                var sku = await _context.Skus.FirstOrDefaultAsync();
                if (sku == null)
                {
                    sku = new Sku
                    {
                        Skucode = "SKU-GENERAL",
                        ProductName = "Hàng hóa tổng hợp",
                        IsActive = true,
                        CreatedAt = DateTime.Now
                    };
                    _context.Skus.Add(sku);
                    await _context.SaveChangesAsync();
                }

                foreach (var item in request.Items)
                {
                    _context.OrderLines.Add(new OrderLine
                    {
                        OrderId = order.OrderId,
                        Skuid = sku.Skuid,
                        Quantity = item.Quantity > 0 ? item.Quantity : 1,
                        WeightKg = item.WeightKg ?? 1m,
                        UnitPrice = item.UnitPrice,
                        LineTotal = item.UnitPrice.HasValue ? item.UnitPrice.Value * item.Quantity : null,
                        ProductDesc = string.IsNullOrWhiteSpace(item.ProductName) ? "Hàng hóa khai báo" : item.ProductName
                    });
                }
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                success = true,
                message = "Tạo đơn hàng thành công.",
                orderId = order.OrderId,
                orderCode = order.OrderCode,
                amount = finalCostAfterDiscount,
                originalAmount = originalCost,
                discountAmount = bestDiscount,
                voucherCode = bestVoucher?.VoucherCode,
                appliedTier = customerTier,
                nextAction = "PAYMENT_REQUIRED"
            });
        }

        [HttpPost("quote")]
        public async Task<ActionResult<QuoteResponseDto>> GetQuote([FromBody] QuoteRequestDto request)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { Message = "Missing or invalid user id claim." });
            }

            var quote = await _pricingEngine.CalculateQuoteAsync(request);
            return Ok(quote);
        }

        [HttpPost("scan-invoice")]
        public async Task<ActionResult<InvoiceOcrResultDto>> ScanInvoice(IFormFile imageFile)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { Message = "Missing or invalid user id claim." });
            }

            if (imageFile == null || imageFile.Length == 0)
            {
                return BadRequest(new { Message = "Please provide an image file." });
            }

            var result = await _invoiceOcr.ScanInvoiceAsync(imageFile);

            if (!result.IsInvoice)
            {
                return BadRequest(new { Message = result.Message });
            }

            return Ok(result);
        }


        [HttpPost("{orderId:int}/feedback")]
        public async Task<IActionResult> SubmitFeedback(int orderId, [FromBody] CreateServiceFeedbackRequestDto request)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
            {
                return Unauthorized(new { Message = "Missing or invalid user id claim." });
            }

            if (!request.StarRating.HasValue || request.StarRating.Value < 1 || request.StarRating.Value > 5)
            {
                return BadRequest(new { Message = "Vui lòng chọn số sao đánh giá." });
            }

            var comment = request.Comment?.Trim();
            if (!string.IsNullOrEmpty(comment) && comment.Length > 1000)
            {
                return BadRequest(new { Message = "Nội dung phản hồi không được vượt quá 1000 ký tự." });
            }

            var customer = await _context.Customers.FirstOrDefaultAsync(c => c.UserId == userId.Value);
            if (customer == null)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = "Bạn không có quyền đánh giá đơn hàng này." });
            }

            var order = await _context.ServiceOrders
                .Include(o => o.ServiceFeedbacks)
                .FirstOrDefaultAsync(o => o.OrderId == orderId);

            if (order == null || order.CustomerId != customer.CustomerId)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = "Bạn không có quyền đánh giá đơn hàng này." });
            }

            if (!string.Equals(order.Status, "DELIVERED", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { Message = "Bạn chỉ có thể đánh giá đơn hàng đã hoàn thành." });
            }

            var alreadyReviewed = await _context.ServiceFeedbacks
                .AnyAsync(f => f.OrderId == orderId && f.CustomerId == customer.CustomerId);

            if (alreadyReviewed)
            {
                return BadRequest(new { Message = "Bạn đã gửi đánh giá cho đơn hàng này." });
            }

            var feedback = new ServiceFeedback
            {
                CustomerId = customer.CustomerId,
                OrderId = order.OrderId,
                StarRating = (byte)request.StarRating.Value,
                Comment = comment,
                CreatedAt = DateTime.UtcNow
            };

            _context.ServiceFeedbacks.Add(feedback);
            await _context.SaveChangesAsync();

            return Ok(new ServiceFeedbackDto
            {
                FeedbackId = feedback.FeedbackId,
                CustomerId = customer.CustomerId,
                CustomerName = customer.CompanyName,
                CustomerEmail = customer.Email,
                OrderId = order.OrderId,
                OrderCode = order.OrderCode,
                OrderStatus = order.Status ?? string.Empty,
                StarRating = feedback.StarRating ?? 0,
                Comment = feedback.Comment,
                CreatedAt = feedback.CreatedAt ?? DateTime.UtcNow,
                NeedsFollowUp = feedback.StarRating <= 2,
                FollowUpStatus = feedback.StarRating <= 2 ? "NEEDS_FOLLOW_UP" : "NORMAL"
            });
        }
        private int? GetCurrentUserId()
        {
            var raw = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                ?? User.FindFirst("sub")?.Value;

            return int.TryParse(raw, out var userId) ? userId : null;
        }

        private async Task<int?> ResolveWarehouseIdAsync(int requestedWarehouseId)
        {
            if (requestedWarehouseId > 0)
            {
                var requestedWarehouseExists = await _context.Warehouses
                    .AnyAsync(w => w.WarehouseId == requestedWarehouseId);

                if (requestedWarehouseExists)
                {
                    return requestedWarehouseId;
                }
            }

            var existingWarehouseId = await _context.Warehouses
                .Where(w => w.IsActive != false)
                .OrderBy(w => w.WarehouseId)
                .Select(w => (int?)w.WarehouseId)
                .FirstOrDefaultAsync();

            if (existingWarehouseId.HasValue)
            {
                return existingWarehouseId;
            }

            var defaultWarehouse = new BACKEND.Models.Warehouse
            {
                WarehouseCode = "WH-DEMO",
                WarehouseName = "Kho demo SmartLog",
                Address = "TP. Hồ Chí Minh",
                TotalCapacity = 10000,
                IsActive = true,
                CreatedAt = DateTime.Now
            };

            _context.Warehouses.Add(defaultWarehouse);
            await _context.SaveChangesAsync();

            return defaultWarehouse.WarehouseId;
        }

        private async Task<BACKEND.Models.Customer?> ResolveCustomerAsync(int userId)
        {
            var customer = await _context.Customers.FirstOrDefaultAsync(c => c.UserId == userId);
            if (customer != null)
            {
                return customer;
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.UserId == userId && u.IsActive != false);
            if (user == null)
            {
                return null;
            }

            customer = new BACKEND.Models.Customer
            {
                CustomerCode = $"CUST{user.UserId:D8}",
                CompanyName = string.IsNullOrWhiteSpace(user.FullName) ? user.Username : user.FullName,
                ContactName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                Tier = "BRONZE",
                TotalOrders12M = 0,
                UserId = user.UserId,
                IsActive = true,
                CreatedAt = DateTime.Now
            };

            _context.Customers.Add(customer);
            await _context.SaveChangesAsync();

            return customer;
        }
    }
}
