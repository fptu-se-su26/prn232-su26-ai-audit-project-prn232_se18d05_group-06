using Microsoft.EntityFrameworkCore;
using BACKEND.Models;
using BACKEND.Services;
using BACKEND.Workers;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

builder.Configuration
    .AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true)
    .AddEnvironmentVariables();

// Add services to the container.
// ReferenceHandler.IgnoreCycles prevents System.Text.Json from throwing on EF
// circular navigation property chains (e.g. OutboundOrder <-> OutboundLines).
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        options.JsonSerializerOptions.MaxDepth = 64;
    });
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var defaultConnection = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration.GetConnectionString("DefaultConnectionString")
    ?? throw new InvalidOperationException("Database connection string is missing. Configure ConnectionStrings:DefaultConnection.");

builder.Services.AddDbContext<SmartLogAiContext>(options =>
    options.UseSqlServer(defaultConnection, sqlOptions =>
        sqlOptions.EnableRetryOnFailure(5, TimeSpan.FromSeconds(10), null)));

var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secretKey = jwtSettings["SecretKey"] ?? throw new InvalidOperationException("JWT SecretKey is missing");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
    };
});

builder.Services.AddAuthorization();

builder.Services.AddScoped<IOutboundService, OutboundService>();
builder.Services.AddScoped<IVehicleService, VehicleService>();
builder.Services.AddScoped<ITrackingService, TrackingService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IOcrService, MockOcrService>();
builder.Services.AddScoped<IInboundReceivingService, InboundReceivingService>();
builder.Services.AddScoped<IBookingService, BookingService>();
builder.Services.AddScoped<IGateService, GateService>();
builder.Services.AddScoped<IDriverService, DriverService>();
builder.Services.AddScoped<IBlacklistValidationService, BlacklistValidationService>();
builder.Services.AddScoped<IS3StorageService, S3StorageService>();
builder.Services.AddScoped<IStockAlertService, StockAlertService>();
builder.Services.AddScoped<IOverstayAlertService, OverstayAlertService>();
builder.Services.AddScoped<IFinancialForecastService, FinancialForecastService>();
builder.Services.AddScoped<IFinanceReportService, FinanceReportService>();
builder.Services.AddScoped<IFinanceReconciliationService, FinanceReconciliationService>();
builder.Services.AddScoped<IFinanceReportExportService, FinanceReportExportService>();
builder.Services.AddScoped<IReconciliationService, ReconciliationService>();
builder.Services.AddScoped<ISlottingService, SlottingService>();
builder.Services.AddScoped<ICustomerOrderTrackingService, CustomerOrderTrackingService>();
builder.Services.AddScoped<ILocationSuggestionService, LocationSuggestionService>();
builder.Services.AddScoped<IPricingEngineService, PricingEngineService>();
builder.Services.AddScoped<IInvoiceService, InvoiceService>();
builder.Services.AddScoped<IInvoiceOcrService, InvoiceOcrService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
// builder.Services.AddScoped<IPayOsPaymentService, PayOsPaymentService>(); // TODO: Implement PayOsPaymentService
builder.Services.AddScoped<ICustomerChatbotService, CustomerChatbotService>();
builder.Services.AddScoped<ICustomerTierService, CustomerTierService>();
builder.Services.AddScoped<IMaintenanceService, MaintenanceService>();
builder.Services.AddScoped<IVehicleDashboardService, VehicleDashboardService>();
builder.Services.AddScoped<ICompanyProfileService, CompanyProfileService>();
builder.Services.AddScoped<IFinanceDashboardService, FinanceDashboardService>();
builder.Services.AddSingleton<ILprService, LprService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<INotificationConfigService, NotificationConfigService>();
builder.Services.AddScoped<IDeadExpiryStockService, DeadExpiryStockService>();
builder.Services.AddScoped<IStockTransferService, StockTransferService>();
builder.Services.AddScoped<IStockWriteOffService, StockWriteOffService>();
builder.Services.AddScoped<ISkuService, SkuService>();
builder.Services.AddScoped<IKpiService, KpiService>();

builder.Services.AddHttpClient();
// Background workers
// builder.Services.AddHostedService<VehicleCleanupWorker>();
// builder.Services.AddHostedService<StockAlertWorker>();
// builder.Services.AddHostedService<MaintenanceAlertWorker>();
// builder.Services.AddHostedService<OverstayAlertWorker>();

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.OperationFilter<BACKEND.Swagger.FormFileOperationFilter>();
});

var app = builder.Build();

if (args.Any(arg => string.Equals(arg, "--seed-dispatch-optimization", StringComparison.OrdinalIgnoreCase)))
{
    using var seedScope = app.Services.CreateScope();
    var seedService = seedScope.ServiceProvider.GetRequiredService<IDispatchOptimizationService>();
    var seedResult = await seedService.SeedDemoDataAsync();
    var queue = await seedService.GetQueueAsync(null);

    Console.WriteLine($"{seedResult.Status}: {seedResult.Message}");
    Console.WriteLine($"Dispatch queue: {queue.TotalWaiting} vehicles waiting, {queue.Docks.Count} docks loaded.");
    return;
}

// Apply pending EF Core migrations at startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<SmartLogAiContext>();
    // db.Database.Migrate();
}


// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "SmartLogAI API v1");
        c.RoutePrefix = "swagger";
    });

    // Redirect root URL to Swagger UI
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}

// Disable HTTPS redirect during development to avoid ERR_FAILED on HTTP requests
// from the Vite dev server (http://localhost:3000). Production should re-enable this.
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseStaticFiles();
app.UseCors("AllowAll");
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

