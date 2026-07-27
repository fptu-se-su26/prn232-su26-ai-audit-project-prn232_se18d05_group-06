using System;

namespace BACKEND.Models;

public class PickupConfirmation
{
    public int PickupConfirmationId { get; set; }
    public int OrderId { get; set; }
    public int DriverId { get; set; }
    public string SignatureDataUrl { get; set; } = null!;
    public string CargoPhotoDataUrl { get; set; } = null!;
    public DateTime ConfirmedAt { get; set; }

    public virtual ServiceOrder Order { get; set; } = null!;
    public virtual Driver Driver { get; set; } = null!;
}
