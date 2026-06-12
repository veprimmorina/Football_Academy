using FootballAcademy.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace FootballAcademy.Infrastructure.Services;

/// <summary>
/// Development email service that logs messages. Swap for an SMTP/SendGrid
/// implementation in production by registering a different IEmailService.
/// </summary>
public class LoggingEmailService : IEmailService
{
    private readonly ILogger<LoggingEmailService> _logger;

    public LoggingEmailService(ILogger<LoggingEmailService> logger) => _logger = logger;

    public Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default)
    {
        _logger.LogInformation("EMAIL -> {To} | {Subject}\n{Body}", to, subject, htmlBody);
        return Task.CompletedTask;
    }
}
