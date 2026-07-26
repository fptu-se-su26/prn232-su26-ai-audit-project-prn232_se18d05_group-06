using System.ComponentModel.DataAnnotations;

namespace BACKEND.DTOs
{
    public class AssignOrderVehicleRequestDto
    {
        [Required]
        public int VehicleId { get; set; }

        [Required]
        public int DriverId { get; set; }
    }
}
