using System;
using System.Threading.Tasks;

namespace BACKEND.Services
{
    public class PricingEngineService : IPricingEngineService
    {
        // TESTING-ONLY: hard-coded low quote to make payment flow easy to exercise.
        // Standard = 2,000 VND, Express = 4,000 VND. PayOS service has a 1,000 VND floor
        // so these amounts always pass validation.
        private const decimal TestStandardPrice = 2000m;
        private const decimal TestExpressPrice = 4000m;

        public Task<QuoteResponseDto> CalculateQuoteAsync(QuoteRequestDto request)
        {
            // 1. Calculate distance (Haversine formula) - kept so the UI map still shows a sensible route length.
            double distanceKm = CalculateHaversineDistance(request.PickupLat, request.PickupLng, request.DeliveryLat, request.DeliveryLng);

            // If same location or missing, minimum distance 1km
            if (distanceKm < 0.5) distanceKm = 1;

            // 2. Realistic Freight Pricing Formula (Chuẩn thị trường Logistics VN):
            // - Base fare (Phí mở cửa bao gồm 2km đầu & 10kg đầu): 20,000 VND
            // - Phí km tiếp theo (sau 2km): 6,000 VND / km
            // - Phí khối lượng vượt mức (sau 10kg): 200 VND / kg
            // - Thể tích CBM quy đổi: 1 CBM ~ 200 kg
            
            double volumetricWeight = request.Cbm * 200;
            double chargeWeight = Math.Max(request.WeightKg, volumetricWeight);

            decimal baseFare = 20000m;
            decimal extraDistanceKm = (decimal)Math.Max(0, distanceKm - 2);
            decimal distanceFare = extraDistanceKm * 6000m;

            decimal extraWeightKg = (decimal)Math.Max(0, chargeWeight - 10);
            decimal weightFare = extraWeightKg * 200m;

            decimal totalStandard = baseFare + distanceFare + weightFare;
            
            // Round to nearest 1,000 VND
            totalStandard = Math.Round(totalStandard / 1000m) * 1000m;
            if (totalStandard < 20000m) totalStandard = 20000m;

            decimal totalExpress = Math.Round((totalStandard * 1.35m) / 1000m) * 1000m;

            return Task.FromResult(new QuoteResponseDto
            {
                DistanceKm = Math.Round(distanceKm, 1),
                StandardPrice = totalStandard,
                ExpressPrice = totalExpress,
                BasePrice = totalStandard,
                DiscountPercent = 0m,
                TierName = "Tiêu chuẩn",
                StandardTime = distanceKm < 50 ? "Trong ngày" : "2-3 ngày",
                ExpressTime = distanceKm < 50 ? "2-4 giờ" : "Trong ngày",
                PricingMode = "TEST_LOW"
            });
        }

        private double CalculateHaversineDistance(double lat1, double lon1, double lat2, double lon2)
        {
            if (lat1 == 0 || lon1 == 0 || lat2 == 0 || lon2 == 0) return 0;

            var R = 6371d; // Earth radius in km
            var dLat = ToRadians(lat2 - lat1);
            var dLon = ToRadians(lon2 - lon1);
            
            var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                    Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) * 
                    Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
            
            var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
            var d = R * c; // Distance in km
            return d;
        }

        private double ToRadians(double angle)
        {
            return Math.PI * angle / 180.0;
        }
    }
}
