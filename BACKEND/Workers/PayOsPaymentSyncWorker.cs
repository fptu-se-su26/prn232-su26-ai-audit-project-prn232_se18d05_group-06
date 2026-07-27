using BACKEND.Services;

namespace BACKEND.Workers;

public sealed class PayOsPaymentSyncWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<PayOsPaymentSyncWorker> _logger;

    public PayOsPaymentSyncWorker(IServiceScopeFactory scopeFactory, ILogger<PayOsPaymentSyncWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(10));
        do
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var service = scope.ServiceProvider.GetRequiredService<IPayOsPaymentService>();
                var count = await service.SynchronizePendingPaymentsAsync(stoppingToken);
                if (count > 0)
                    _logger.LogInformation("Synchronized {Count} PayOS payment(s).", count);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "PayOS background synchronization failed.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
