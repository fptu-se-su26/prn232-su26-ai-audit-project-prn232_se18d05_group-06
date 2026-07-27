using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BACKEND.Migrations
{
    /// <inheritdoc />
    public partial class AddDriverRoleAndOrderAssignment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AssignedDriverId",
                table: "ServiceOrders",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "AssignedVehicleId",
                table: "ServiceOrders",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "PickupScheduledAt",
                table: "ServiceOrders",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "OutboundLines",
                type: "rowversion",
                rowVersion: true,
                nullable: false,
                defaultValue: new byte[0]);

            migrationBuilder.AlterColumn<string>(
                name: "Notes",
                table: "MaintenanceSchedules",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Inventory",
                type: "rowversion",
                rowVersion: true,
                nullable: false,
                defaultValue: new byte[0]);

            migrationBuilder.AlterColumn<string>(
                name: "Notes",
                table: "InspectionRecords",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500);

            migrationBuilder.AlterColumn<string>(
                name: "InspectorName",
                table: "InspectionRecords",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(100)",
                oldMaxLength: 100);

            migrationBuilder.AlterColumn<DateTime>(
                name: "ExpiryDate",
                table: "InspectionRecords",
                type: "datetime2",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "datetime2");

            migrationBuilder.AlterColumn<string>(
                name: "DocumentUrl",
                table: "InspectionRecords",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500);

            migrationBuilder.AddColumn<string>(
                name: "Email",
                table: "Drivers",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UserId",
                table: "Drivers",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "WarehouseLayoutMaps",
                columns: table => new
                {
                    MapID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WarehouseID = table.Column<int>(type: "int", nullable: false),
                    MapName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    CanvasWidth = table.Column<int>(type: "int", nullable: false),
                    CanvasHeight = table.Column<int>(type: "int", nullable: false),
                    BackgroundImageURL = table.Column<string>(type: "varchar(500)", unicode: false, maxLength: 500, nullable: true),
                    ScaleMeterPerPixel = table.Column<decimal>(type: "decimal(10,4)", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    CreatedBy = table.Column<int>(type: "int", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: true, defaultValueSql: "(getdate())"),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true, defaultValueSql: "(getdate())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK__WarehouseLayoutMaps", x => x.MapID);
                    table.ForeignKey(
                        name: "FK__WarehouseLayoutMaps__Users",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "UserID");
                    table.ForeignKey(
                        name: "FK__WarehouseLayoutMaps__Warehouses",
                        column: x => x.WarehouseID,
                        principalTable: "Warehouses",
                        principalColumn: "WarehouseID");
                });

            migrationBuilder.CreateTable(
                name: "Waybills",
                columns: table => new
                {
                    WaybillID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrderID = table.Column<int>(type: "int", nullable: true),
                    OutboundId = table.Column<int>(type: "int", nullable: true),
                    WaybillCode = table.Column<string>(type: "varchar(50)", unicode: false, maxLength: 50, nullable: false),
                    QrCodeBase64 = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Status = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK__Waybills__578D591AD8E7B89A", x => x.WaybillID);
                    table.ForeignKey(
                        name: "FK_Waybills_OutboundOrders",
                        column: x => x.OutboundId,
                        principalTable: "OutboundOrders",
                        principalColumn: "OutboundID");
                    table.ForeignKey(
                        name: "FK__Waybills__OrderI__61316BF4",
                        column: x => x.OrderID,
                        principalTable: "ServiceOrders",
                        principalColumn: "OrderID");
                });

            migrationBuilder.CreateTable(
                name: "WarehouseLayoutObjects",
                columns: table => new
                {
                    ObjectID = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MapID = table.Column<int>(type: "int", nullable: false),
                    ObjectType = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false),
                    RefType = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: true),
                    RefID = table.Column<int>(type: "int", nullable: true),
                    Label = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    X = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                    Y = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                    Width = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                    Height = table.Column<decimal>(type: "decimal(10,2)", nullable: false),
                    RotationDeg = table.Column<decimal>(type: "decimal(8,2)", nullable: true, defaultValue: 0m),
                    FillColor = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: true),
                    StrokeColor = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: true),
                    ZIndex = table.Column<int>(type: "int", nullable: true, defaultValue: 0),
                    IsLocked = table.Column<bool>(type: "bit", nullable: true, defaultValue: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: true, defaultValueSql: "(getdate())"),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true, defaultValueSql: "(getdate())")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK__WarehouseLayoutObjects", x => x.ObjectID);
                    table.ForeignKey(
                        name: "FK__WarehouseLayoutObjects__Maps",
                        column: x => x.MapID,
                        principalTable: "WarehouseLayoutMaps",
                        principalColumn: "MapID");
                });

            migrationBuilder.CreateIndex(
                name: "IX_ServiceOrders_AssignedDriverId",
                table: "ServiceOrders",
                column: "AssignedDriverId");

            migrationBuilder.CreateIndex(
                name: "IX_ServiceOrders_AssignedVehicleId",
                table: "ServiceOrders",
                column: "AssignedVehicleId");

            migrationBuilder.CreateIndex(
                name: "IX_Drivers_UserId",
                table: "Drivers",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseLayoutMaps_CreatedBy",
                table: "WarehouseLayoutMaps",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseLayoutMaps_WarehouseID",
                table: "WarehouseLayoutMaps",
                column: "WarehouseID");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseLayoutObjects_MapID",
                table: "WarehouseLayoutObjects",
                column: "MapID");

            migrationBuilder.CreateIndex(
                name: "IX_Waybills_OrderID",
                table: "Waybills",
                column: "OrderID");

            migrationBuilder.CreateIndex(
                name: "IX_Waybills_OutboundId",
                table: "Waybills",
                column: "OutboundId",
                unique: true,
                filter: "[OutboundId] IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Drivers_Users_UserId",
                table: "Drivers",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "UserID");

            migrationBuilder.AddForeignKey(
                name: "FK_ServiceOrders_Drivers_AssignedDriverId",
                table: "ServiceOrders",
                column: "AssignedDriverId",
                principalTable: "Drivers",
                principalColumn: "DriverID");

            migrationBuilder.AddForeignKey(
                name: "FK_ServiceOrders_Vehicles_AssignedVehicleId",
                table: "ServiceOrders",
                column: "AssignedVehicleId",
                principalTable: "Vehicles",
                principalColumn: "VehicleID");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Drivers_Users_UserId",
                table: "Drivers");

            migrationBuilder.DropForeignKey(
                name: "FK_ServiceOrders_Drivers_AssignedDriverId",
                table: "ServiceOrders");

            migrationBuilder.DropForeignKey(
                name: "FK_ServiceOrders_Vehicles_AssignedVehicleId",
                table: "ServiceOrders");

            migrationBuilder.DropTable(
                name: "WarehouseLayoutObjects");

            migrationBuilder.DropTable(
                name: "Waybills");

            migrationBuilder.DropTable(
                name: "WarehouseLayoutMaps");

            migrationBuilder.DropIndex(
                name: "IX_ServiceOrders_AssignedDriverId",
                table: "ServiceOrders");

            migrationBuilder.DropIndex(
                name: "IX_ServiceOrders_AssignedVehicleId",
                table: "ServiceOrders");

            migrationBuilder.DropIndex(
                name: "IX_Drivers_UserId",
                table: "Drivers");

            migrationBuilder.DropColumn(
                name: "AssignedDriverId",
                table: "ServiceOrders");

            migrationBuilder.DropColumn(
                name: "AssignedVehicleId",
                table: "ServiceOrders");

            migrationBuilder.DropColumn(
                name: "PickupScheduledAt",
                table: "ServiceOrders");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "OutboundLines");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Inventory");

            migrationBuilder.DropColumn(
                name: "Email",
                table: "Drivers");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "Drivers");

            migrationBuilder.AlterColumn<string>(
                name: "Notes",
                table: "MaintenanceSchedules",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Notes",
                table: "InspectionRecords",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "InspectorName",
                table: "InspectionRecords",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(100)",
                oldMaxLength: 100,
                oldNullable: true);

            migrationBuilder.AlterColumn<DateTime>(
                name: "ExpiryDate",
                table: "InspectionRecords",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified),
                oldClrType: typeof(DateTime),
                oldType: "datetime2",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "DocumentUrl",
                table: "InspectionRecords",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500,
                oldNullable: true);
        }
    }
}
