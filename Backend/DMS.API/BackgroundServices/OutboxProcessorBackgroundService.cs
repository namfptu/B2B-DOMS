using DMS.CORE;
using Microsoft.EntityFrameworkCore;

namespace DMS.API.BackgroundServices
{
    /// <summary>
    /// Background worker reading Pending messages from T_SYS_OUTBOX_MESSAGE
    /// and dispatching them reliably (ready for SignalR / Message Queue hook at Day 27).
    /// </summary>
    public class OutboxProcessorBackgroundService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<OutboxProcessorBackgroundService> _logger;
        private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(5);
        private const int MaxRetries = 5;

        public OutboxProcessorBackgroundService(
            IServiceScopeFactory scopeFactory,
            ILogger<OutboxProcessorBackgroundService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("OutboxProcessorBackgroundService started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ProcessPendingMessagesAsync(stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in OutboxProcessorBackgroundService loop.");
                }

                try
                {
                    await Task.Delay(PollInterval, stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
            }

            _logger.LogInformation("OutboxProcessorBackgroundService stopped.");
        }

        private async Task ProcessPendingMessagesAsync(CancellationToken stoppingToken)
        {
            using var scope = _scopeFactory.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var pendingMessages = await dbContext.TblSysOutboxMessage
                .Where(m => m.Status == "Pending")
                .OrderBy(m => m.OccurredOn)
                .Take(20)
                .ToListAsync(stoppingToken);

            if (pendingMessages.Count == 0)
            {
                return;
            }

            foreach (var msg in pendingMessages)
            {
                try
                {
                    // Hook point for SignalR / Message Broker dispatch (Day 27)
                    _logger.LogInformation(
                        "Processed Outbox event {EventType} for {AggregateType}#{AggregateId} (Id: {Id})",
                        msg.EventType, msg.AggregateType, msg.AggregateId, msg.Id);

                    msg.Status = "Processed";
                    msg.ProcessedOn = DateTime.Now;
                    msg.Error = null;
                }
                catch (Exception ex)
                {
                    msg.RetryCount += 1;
                    msg.Error = ex.Message;
                    if (msg.RetryCount >= MaxRetries)
                    {
                        msg.Status = "Failed";
                    }

                    _logger.LogWarning(ex,
                        "Failed processing Outbox message {Id} (Retry {RetryCount}/{MaxRetries})",
                        msg.Id, msg.RetryCount, MaxRetries);
                }
            }

            await dbContext.SaveChangesAsync(stoppingToken);
        }
    }
}
