BEGIN TRANSACTION;
ALTER TABLE [SlotBookings] ADD [IsGoodsConfirmed] bit NULL;

ALTER TABLE [ServiceOrders] ADD [AssignedDriverId] int NULL;

ALTER TABLE [ServiceOrders] ADD [AssignedVehicleId] int NULL;

ALTER TABLE [OutboundLines] ADD [RowVersion] rowversion NOT NULL;

DECLARE @var0 sysname;
SELECT @var0 = [d].[name]
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[MaintenanceSchedules]') AND [c].[name] = N'Notes');
IF @var0 IS NOT NULL EXEC(N'ALTER TABLE [MaintenanceSchedules] DROP CONSTRAINT [' + @var0 + '];');
ALTER TABLE [MaintenanceSchedules] ALTER COLUMN [Notes] nvarchar(500) NULL;

DECLARE @var1 sysname;
SELECT @var1 = [d].[name]
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[InspectionRecords]') AND [c].[name] = N'Notes');
IF @var1 IS NOT NULL EXEC(N'ALTER TABLE [InspectionRecords] DROP CONSTRAINT [' + @var1 + '];');
ALTER TABLE [InspectionRecords] ALTER COLUMN [Notes] nvarchar(500) NULL;

DECLARE @var2 sysname;
SELECT @var2 = [d].[name]
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[InspectionRecords]') AND [c].[name] = N'InspectorName');
IF @var2 IS NOT NULL EXEC(N'ALTER TABLE [InspectionRecords] DROP CONSTRAINT [' + @var2 + '];');
ALTER TABLE [InspectionRecords] ALTER COLUMN [InspectorName] nvarchar(100) NULL;

DECLARE @var3 sysname;
SELECT @var3 = [d].[name]
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[InspectionRecords]') AND [c].[name] = N'ExpiryDate');
IF @var3 IS NOT NULL EXEC(N'ALTER TABLE [InspectionRecords] DROP CONSTRAINT [' + @var3 + '];');
ALTER TABLE [InspectionRecords] ALTER COLUMN [ExpiryDate] datetime2 NULL;

DECLARE @var4 sysname;
SELECT @var4 = [d].[name]
FROM [sys].[default_constraints] [d]
INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
WHERE ([d].[parent_object_id] = OBJECT_ID(N'[InspectionRecords]') AND [c].[name] = N'DocumentUrl');
IF @var4 IS NOT NULL EXEC(N'ALTER TABLE [InspectionRecords] DROP CONSTRAINT [' + @var4 + '];');
ALTER TABLE [InspectionRecords] ALTER COLUMN [DocumentUrl] nvarchar(500) NULL;

CREATE TABLE [WarehouseLayoutMaps] (
    [MapID] int NOT NULL IDENTITY,
    [WarehouseID] int NOT NULL,
    [MapName] nvarchar(200) NOT NULL,
    [CanvasWidth] int NOT NULL,
    [CanvasHeight] int NOT NULL,
    [BackgroundImageURL] varchar(500) NULL,
    [ScaleMeterPerPixel] decimal(10,4) NULL,
    [IsActive] bit NULL DEFAULT CAST(1 AS bit),
    [CreatedBy] int NULL,
    [CreatedAt] datetime2 NULL DEFAULT ((getdate())),
    [UpdatedAt] datetime2 NULL DEFAULT ((getdate())),
    CONSTRAINT [PK__WarehouseLayoutMaps] PRIMARY KEY ([MapID]),
    CONSTRAINT [FK__WarehouseLayoutMaps__Users] FOREIGN KEY ([CreatedBy]) REFERENCES [Users] ([UserID]),
    CONSTRAINT [FK__WarehouseLayoutMaps__Warehouses] FOREIGN KEY ([WarehouseID]) REFERENCES [Warehouses] ([WarehouseID])
);

CREATE TABLE [Waybills] (
    [WaybillID] int NOT NULL IDENTITY,
    [OrderID] int NULL,
    [OutboundId] int NULL,
    [WaybillCode] varchar(50) NOT NULL,
    [QrCodeBase64] nvarchar(max) NULL,
    [Status] varchar(20) NOT NULL,
    [CreatedAt] datetime2 NULL,
    CONSTRAINT [PK__Waybills__578D591AD8E7B89A] PRIMARY KEY ([WaybillID]),
    CONSTRAINT [FK_Waybills_OutboundOrders] FOREIGN KEY ([OutboundId]) REFERENCES [OutboundOrders] ([OutboundID]),
    CONSTRAINT [FK__Waybills__OrderI__61316BF4] FOREIGN KEY ([OrderID]) REFERENCES [ServiceOrders] ([OrderID])
);

CREATE TABLE [WarehouseLayoutObjects] (
    [ObjectID] int NOT NULL IDENTITY,
    [MapID] int NOT NULL,
    [ObjectType] varchar(30) NOT NULL,
    [RefType] varchar(30) NULL,
    [RefID] int NULL,
    [Label] nvarchar(100) NULL,
    [X] decimal(10,2) NOT NULL,
    [Y] decimal(10,2) NOT NULL,
    [Width] decimal(10,2) NOT NULL,
    [Height] decimal(10,2) NOT NULL,
    [RotationDeg] decimal(8,2) NULL DEFAULT 0.0,
    [FillColor] varchar(20) NULL,
    [StrokeColor] varchar(20) NULL,
    [ZIndex] int NULL DEFAULT 0,
    [IsLocked] bit NULL DEFAULT CAST(0 AS bit),
    [IsActive] bit NULL DEFAULT CAST(1 AS bit),
    [CreatedAt] datetime2 NULL DEFAULT ((getdate())),
    [UpdatedAt] datetime2 NULL DEFAULT ((getdate())),
    CONSTRAINT [PK__WarehouseLayoutObjects] PRIMARY KEY ([ObjectID]),
    CONSTRAINT [FK__WarehouseLayoutObjects__Maps] FOREIGN KEY ([MapID]) REFERENCES [WarehouseLayoutMaps] ([MapID])
);

CREATE INDEX [IX_ServiceOrders_AssignedDriverId] ON [ServiceOrders] ([AssignedDriverId]);

CREATE INDEX [IX_ServiceOrders_AssignedVehicleId] ON [ServiceOrders] ([AssignedVehicleId]);

CREATE INDEX [IX_WarehouseLayoutMaps_CreatedBy] ON [WarehouseLayoutMaps] ([CreatedBy]);

CREATE INDEX [IX_WarehouseLayoutMaps_WarehouseID] ON [WarehouseLayoutMaps] ([WarehouseID]);

CREATE INDEX [IX_WarehouseLayoutObjects_MapID] ON [WarehouseLayoutObjects] ([MapID]);

CREATE INDEX [IX_Waybills_OrderID] ON [Waybills] ([OrderID]);

CREATE UNIQUE INDEX [IX_Waybills_OutboundId] ON [Waybills] ([OutboundId]) WHERE [OutboundId] IS NOT NULL;

ALTER TABLE [ServiceOrders] ADD CONSTRAINT [FK_ServiceOrder_Driver] FOREIGN KEY ([AssignedDriverId]) REFERENCES [Drivers] ([DriverID]);

ALTER TABLE [ServiceOrders] ADD CONSTRAINT [FK_ServiceOrder_Vehicle] FOREIGN KEY ([AssignedVehicleId]) REFERENCES [Vehicles] ([VehicleID]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20260726181849_AddDispatcherAndGoodsConfirmFields', N'9.0.0');

COMMIT;
GO

