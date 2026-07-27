using BACKEND.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BACKEND.Controllers
{
    [Route("api/seed")]
    [ApiController]
    public class SeedDataController : ControllerBase
    {
        private readonly SmartLogAiContext _context;

        public SeedDataController(SmartLogAiContext context)
        {
            _context = context;
        }

        [HttpPost("inventory-sample")]
        public async Task<IActionResult> SeedInventorySampleData()
        {
            try
            {
                // Check if data already exists
                if (await _context.Inventories.AnyAsync())
                {
                    return Ok(new { Message = "Inventory data already exists" });
                }

                // Create warehouse, zones, shelves, bins if needed
                var warehouse = await _context.Warehouses.FirstOrDefaultAsync();
                if (warehouse == null)
                {
                    warehouse = new Warehouse
                    {
                        WarehouseCode = "WH-001",
                        WarehouseName = "Main Warehouse",
                        Address = "Ho Chi Minh City",
                        TotalCapacity = 10000,
                        IsActive = true
                    };
                    _context.Warehouses.Add(warehouse);
                    await _context.SaveChangesAsync();
                }

                // Create zones
                var zones = new List<WarehouseZone>();
                var zoneCodes = new[] { "A-1", "A-2", "B-1", "B-2", "B-3", "B-4", "C-1", "C-2" };
                
                foreach (var zoneCode in zoneCodes)
                {
                    var zone = await _context.WarehouseZones.FirstOrDefaultAsync(z => z.ZoneCode == zoneCode);
                    if (zone == null)
                    {
                        zone = new WarehouseZone
                        {
                            WarehouseId = warehouse.WarehouseId,
                            ZoneCode = zoneCode,
                            ZoneName = $"Zone {zoneCode}",
                            ZoneType = "Storage",
                            Capacity = 1000,
                            IsActive = true
                        };
                        _context.WarehouseZones.Add(zone);
                        await _context.SaveChangesAsync();
                    }
                    zones.Add(zone);
                }

                // Create shelves and bins
                var bins = new List<WarehouseBin>();
                foreach (var zone in zones)
                {
                    for (int shelfNum = 1; shelfNum <= 3; shelfNum++)
                    {
                        var shelf = new WarehouseShelf
                        {
                            ZoneId = zone.ZoneId,
                            ShelfCode = $"{zone.ZoneCode}-S{shelfNum}",
                            MaxWeightKg = 100,
                            IsActive = true
                        };
                        _context.WarehouseShelves.Add(shelf);
                        await _context.SaveChangesAsync();

                        for (int binNum = 1; binNum <= 5; binNum++)
                        {
                            var bin = new WarehouseBin
                            {
                                ShelfId = shelf.ShelfId,
                                BinCode = $"{zone.ZoneCode}-S{shelfNum}-B{binNum}",
                                BinType = "Standard",
                                CapacityCbm = 1.5m,
                                MaxWeightKg = 500,
                                IsActive = true
                            };
                            _context.WarehouseBins.Add(bin);
                            await _context.SaveChangesAsync();
                            bins.Add(bin);
                        }
                    }
                }

                // Create SKUs
                var skus = new List<Sku>();
                var productNames = new[] 
                { 
                    "Laptop Dell XPS 15", "iPhone 15 Pro", "Samsung Galaxy S24", 
                    "MacBook Air M3", "iPad Pro 12.9", "Sony WH-1000XM5",
                    "Logitech MX Master 3", "Dell UltraSharp Monitor", "Keychron K2 Keyboard",
                    "Samsung 27\" Monitor", "HP Pavilion Desktop", "Lenovo ThinkPad X1"
                };

                for (int i = 0; i < productNames.Length; i++)
                {
                    var sku = new Sku
                    {
                        Skucode = $"SKU-{1000 + i}",
                        Barcode = $"BAR-{1000 + i}",
                        ProductName = productNames[i],
                        WeightKg = 1.5m,
                        LengthCm = 30,
                        WidthCm = 20,
                        HeightCm = 10,
                        VolumeCbm = 0.006m,
                        SafetyMinQty = 10,
                        IsActive = true,
                        CreatedAt = DateTime.Now
                    };
                    _context.Skus.Add(sku);
                    await _context.SaveChangesAsync();
                    skus.Add(sku);
                }

                // Create Inventory records
                var random = new Random();
                for (int i = 0; i < 142; i++)
                {
                    var sku = skus[random.Next(skus.Count)];
                    var bin = bins[random.Next(bins.Count)];
                    var systemQty = random.Next(5, 100);
                    var actualQty = systemQty + random.Next(-5, 6); // Small variance

                    var inventory = new Inventory
                    {
                        Skuid = sku.Skuid,
                        BinId = bin.BinId,
                        Quantity = systemQty,
                        BatchNo = $"BATCH-{DateTime.Now:yyyyMMdd}-{random.Next(1000, 9999)}",
                        ExpiryDate = DateOnly.FromDateTime(DateTime.Now.AddDays(random.Next(30, 365))),
                        InboundDate = DateOnly.FromDateTime(DateTime.Now.AddDays(-random.Next(1, 90))),
                        LastCountDate = DateOnly.FromDateTime(DateTime.Now.AddDays(-random.Next(1, 30)))
                    };
                    _context.Inventories.Add(inventory);
                }

                await _context.SaveChangesAsync();

                return Ok(new { 
                    Message = "Sample inventory data seeded successfully",
                    TotalSKUs = skus.Count,
                    TotalBins = bins.Count,
                    TotalInventory = 142
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = $"Error seeding data: {ex.Message}" });
            }
        }

        [HttpPost("driver-role")]
        public async Task<IActionResult> SeedDriverRoleAndUser()
        {
            try
            {
                // 1. Ensure DRIVER role
                var driverRole = await _context.Roles.FirstOrDefaultAsync(r => r.RoleCode == "DRIVER");
                if (driverRole == null)
                {
                    driverRole = new Role
                    {
                        RoleCode = "DRIVER",
                        RoleName = "Driver",
                        Description = "Tài xế nhận đơn đi lấy hàng và vận chuyển",
                        IsActive = true
                    };
                    _context.Roles.Add(driverRole);
                    await _context.SaveChangesAsync();
                }

                // 2. Ensure demo driver user
                var driverUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == "driver1");
                if (driverUser == null)
                {
                    driverUser = new User
                    {
                        Username = "driver1",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Driver123!"),
                        FullName = "Trần Văn A (Driver)",
                        Email = "driver1@smartlog.vn",
                        Phone = "0901234567",
                        RoleId = driverRole.RoleId,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Users.Add(driverUser);
                    await _context.SaveChangesAsync();
                }

                // 3. Ensure Driver profile
                var driverProfile = await _context.Drivers.FirstOrDefaultAsync(d => d.UserId == driverUser.UserId);
                if (driverProfile == null)
                {
                    driverProfile = new Driver
                    {
                        DriverCode = "DRV-51F123",
                        FullName = "Trần Văn A",
                        Phone = "0901234567",
                        Email = "driver1@smartlog.vn",
                        LicenseNo = "B2-998877",
                        LicenseExpiry = DateOnly.FromDateTime(DateTime.UtcNow.AddYears(2)),
                        IsActive = true,
                        IsBlacklisted = false,
                        UserId = driverUser.UserId,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Drivers.Add(driverProfile);
                    await _context.SaveChangesAsync();
                }

                // 4. Ensure vehicle assigned
                var vehicle = await _context.Vehicles.FirstOrDefaultAsync(v => v.TruckPlate == "51F-123.45");
                if (vehicle == null)
                {
                    vehicle = new Vehicle
                    {
                        TruckPlate = "51F-123.45",
                        VehicleType = "TRUCK_2T",
                        OwnerName = "SmartLog Fleet",
                        TrailerPlate = "300 Series",
                        MaxWeightTon = 2.0m,
                        IsInternal = true,
                        Status = "ACTIVE",
                        DefaultDriverId = driverProfile.DriverId,
                        InspectionExpiry = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(10)),
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Vehicles.Add(vehicle);
                    await _context.SaveChangesAsync();
                }
                else
                {
                // 5. Ensure real ServiceOrders assigned to this driver
                var customer = await _context.Customers.FirstOrDefaultAsync();
                if (customer != null)
                {
                    var order1 = await _context.ServiceOrders.FirstOrDefaultAsync(o => o.OrderCode == "SO20260728001");
                    if (order1 == null)
                    {
                        order1 = new ServiceOrder
                        {
                            OrderCode = "SO20260728001",
                            CustomerId = customer.CustomerId,
                            ServiceType = "TRANSPORT",
                            PickupAddress = "123 Nguyễn Trãi, Phường Bến Nghé, Quận 1, TP.HCM",
                            DeliveryAddress = "Kho Tổng SmartLog, KCN Tân Bình, TP.HCM",
                            TotalWeightKg = 500,
                            TotalCbm = 2.5m,
                            TotalPallets = 3,
                            Priority = "HIGH",
                            Status = "EN_ROUTE_PICKUP",
                            AssignedDriverId = driverProfile.DriverId,
                            AssignedVehicleId = vehicle.VehicleId,
                            PickupScheduledAt = DateTime.UtcNow.AddHours(1),
                            CreatedAt = DateTime.UtcNow
                        };
                        _context.ServiceOrders.Add(order1);
                        await _context.SaveChangesAsync();

                        // Add OrderLines for order1
                        var sku1 = await _context.Skus.FirstOrDefaultAsync();
                        _context.OrderLines.Add(new OrderLine
                        {
                            OrderId = order1.OrderId,
                            Skuid = sku1?.Skuid ?? 1,
                            Quantity = 2,
                            WeightKg = 300,
                            ProductDesc = "Hàng đóng thùng carton, cần giữ khô ráo"
                        });
                        await _context.SaveChangesAsync();
                    }

                    var order2 = await _context.ServiceOrders.FirstOrDefaultAsync(o => o.OrderCode == "SO20260728002");
                    if (order2 == null)
                    {
                        order2 = new ServiceOrder
                        {
                            OrderCode = "SO20260728002",
                            CustomerId = customer.CustomerId,
                            ServiceType = "TRANSPORT",
                            PickupAddress = "456 Lê Văn Sỹ, Phường 13, Quận 3, TP.HCM",
                            DeliveryAddress = "Kho Tổng SmartLog, KCN Tân Bình, TP.HCM",
                            TotalWeightKg = 250,
                            TotalCbm = 1.2m,
                            TotalPallets = 1,
                            Priority = "STANDARD",
                            Status = "DISPATCHED",
                            AssignedDriverId = driverProfile.DriverId,
                            AssignedVehicleId = vehicle.VehicleId,
                            PickupScheduledAt = DateTime.UtcNow.AddHours(3),
                            CreatedAt = DateTime.UtcNow
                        };
                        _context.ServiceOrders.Add(order2);
                        await _context.SaveChangesAsync();

                        var sku2 = await _context.Skus.Skip(1).FirstOrDefaultAsync() ?? await _context.Skus.FirstOrDefaultAsync();
                        _context.OrderLines.Add(new OrderLine
                        {
                            OrderId = order2.OrderId,
                            Skuid = sku2?.Skuid ?? 1,
                            Quantity = 5,
                            WeightKg = 250,
                            ProductDesc = "Hàng linh kiện điện tử - dễ vỡ"
                        });
                        await _context.SaveChangesAsync();
                    }

                    // 6. Ensure real SlotBooking for today
                    var warehouse = await _context.Warehouses.FirstOrDefaultAsync();
                    var dock = await _context.Docks.FirstOrDefaultAsync();
                    var today = DateOnly.FromDateTime(DateTime.UtcNow);
                    var booking = await _context.SlotBookings.FirstOrDefaultAsync(b => b.DriverId == driverProfile.DriverId && b.ScheduledDate == today);
                    if (booking == null && warehouse != null)
                    {
                        booking = new SlotBooking
                        {
                            BookingCode = "SLOT-WH1-482931",
                            WarehouseId = warehouse.WarehouseId,
                            DockId = dock?.DockId,
                            DriverId = driverProfile.DriverId,
                            VehicleId = vehicle.VehicleId,
                            OrderId = order1.OrderId,
                            ScheduledDate = today,
                            ScheduledStart = new TimeOnly(14, 0),
                            ScheduledEnd = new TimeOnly(16, 0),
                            BookingType = "INBOUND",
                            Status = "CONFIRMED",
                            CreatedAt = DateTime.UtcNow
                        };
                        _context.SlotBookings.Add(booking);
                        await _context.SaveChangesAsync();
                    }
                }
                }

                return Ok(new
                {
                    Message = "DRIVER role, demo account, real orders and booking seeded successfully",
                    Username = "driver1",
                    Password = "Driver123!",
                    Role = "DRIVER",
                    DriverCode = driverProfile.DriverCode,
                    AssignedVehicle = vehicle.TruckPlate,
                    SeededOrdersCount = 2
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = $"Error seeding driver role: {ex.Message}" });
            }
        }

        [HttpPost("all-demo-users")]
        public async Task<IActionResult> SeedAllDemoUsers()
        {
            try
            {
                // Ensure Roles exist
                var roleNames = new[] { "ADMIN", "DISPATCHER", "WAREHOUSE", "USER", "DRIVER" };
                foreach (var rName in roleNames)
                {
                    if (!await _context.Roles.AnyAsync(r => r.RoleCode == rName))
                    {
                        _context.Roles.Add(new Role
                        {
                            RoleCode = rName,
                            RoleName = rName,
                            Description = $"Role {rName}",
                            IsActive = true
                        });
                    }
                }
                await _context.SaveChangesAsync();

                var adminRole = await _context.Roles.FirstAsync(r => r.RoleCode == "ADMIN");
                var dispatcherRole = await _context.Roles.FirstAsync(r => r.RoleCode == "DISPATCHER");
                var warehouseRole = await _context.Roles.FirstAsync(r => r.RoleCode == "WAREHOUSE");
                var userRole = await _context.Roles.FirstAsync(r => r.RoleCode == "USER");
                var driverRole = await _context.Roles.FirstAsync(r => r.RoleCode == "DRIVER");

                // 1. Admin
                if (!await _context.Users.AnyAsync(u => u.Username == "admin"))
                {
                    _context.Users.Add(new User
                    {
                        Username = "admin",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                        FullName = "Quản trị hệ thống (Admin)",
                        Email = "admin@smartlog.vn",
                        Phone = "0900000001",
                        RoleId = adminRole.RoleId,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                // 2. Dispatcher
                if (!await _context.Users.AnyAsync(u => u.Username == "dispatcher"))
                {
                    _context.Users.Add(new User
                    {
                        Username = "dispatcher",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Dispatcher123!"),
                        FullName = "Điều phối viên (Dispatcher)",
                        Email = "dispatcher@smartlog.vn",
                        Phone = "0900000002",
                        RoleId = dispatcherRole.RoleId,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                // 3. Warehouse Staff
                if (!await _context.Users.AnyAsync(u => u.Username == "warehouse1"))
                {
                    _context.Users.Add(new User
                    {
                        Username = "warehouse1",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Warehouse123!"),
                        FullName = "Thủ kho (Warehouse Staff)",
                        Email = "warehouse1@smartlog.vn",
                        Phone = "0900000003",
                        RoleId = warehouseRole.RoleId,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                // 4. User / Customer
                if (!await _context.Users.AnyAsync(u => u.Username == "user1"))
                {
                    _context.Users.Add(new User
                    {
                        Username = "user1",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!"),
                        FullName = "Khách hàng Doanh nghiệp (User)",
                        Email = "user1@customer.vn",
                        Phone = "0900000004",
                        RoleId = userRole.RoleId,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                // 5. Driver (Also ensure Driver Role seeding)
                await SeedDriverRoleAndUser();

                await _context.SaveChangesAsync();

                return Ok(new
                {
                    Message = "All demo accounts created / verified successfully",
                    Accounts = new[]
                    {
                        new { Role = "ADMIN", Username = "admin", Password = "Admin@123" },
                        new { Role = "DISPATCHER", Username = "dispatcher", Password = "Dispatcher123!" },
                        new { Role = "WAREHOUSE", Username = "warehouse1", Password = "Warehouse123!" },
                        new { Role = "USER", Username = "user1", Password = "User123!" },
                        new { Role = "DRIVER", Username = "driver1", Password = "Driver123!" }
                    }
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = $"Error seeding demo users: {ex.Message}" });
            }
        }
    }
}
