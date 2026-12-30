namespace HotelErp.Api.Services;

// Runs the alert check every 15 minutes while the API is running
public class AlertWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopes;
    private readonly IConfiguration _config;
    private readonly ILogger<AlertWorker> _logger;

    public AlertWorker(IServiceScopeFactory scopes, IConfiguration config, ILogger<AlertWorker> logger)
    {
        _scopes = scopes;
        _config = config;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Set Alerts:AutoRun to false to switch the repeating check off (the manual one still works)
        if (!_config.GetValue("Alerts:AutoRun", true)) return;

        // A short wait lets the application finish starting
        await Task.Delay(TimeSpan.FromSeconds(20), stoppingToken);

        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(15));
        do
        {
            try
            {
                using var scope = _scopes.CreateScope();
                var alerts = scope.ServiceProvider.GetRequiredService<IAlertService>();
                var run = await alerts.RunAsync();
                if (run.IsSuccess && run.Value!.Created > 0)
                    _logger.LogInformation("Alert check created {Count} notifications", run.Value.Created);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "The alert check failed");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}