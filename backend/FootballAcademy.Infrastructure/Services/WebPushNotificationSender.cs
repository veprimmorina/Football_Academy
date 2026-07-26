using System.Text.Json;
using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Models;
using FootballAcademy.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using WebPush;
using WebPushSubscription = WebPush.PushSubscription;

namespace FootballAcademy.Infrastructure.Services;

public class WebPushNotificationSender : IPushNotificationSender
{
    private readonly IApplicationDbContext _db;
    private readonly PushNotificationsOptions _options;
    private readonly WebPushClient _client = new();

    public WebPushNotificationSender(IApplicationDbContext db, IOptions<PushNotificationsOptions> options)
    {
        _db = db;
        _options = options.Value;
    }

    public async Task SendAsync(string userId, string title, string message, string? link = null, CancellationToken ct = default)
    {
        if (!_options.Enabled || string.IsNullOrWhiteSpace(_options.PublicKey) || string.IsNullOrWhiteSpace(_options.PrivateKey))
            return;

        var subscriptions = await _db.PushSubscriptions
            .Where(s => s.UserId == userId)
            .ToListAsync(ct);

        if (subscriptions.Count == 0) return;

        var vapid = new VapidDetails(_options.Subject, _options.PublicKey, _options.PrivateKey);
        var payload = JsonSerializer.Serialize(new
        {
            title,
            body = message,
            url = link ?? "/app/notifications"
        });

        foreach (var subscription in subscriptions)
        {
            try
            {
                var pushSubscription = new WebPushSubscription(subscription.Endpoint, subscription.P256Dh, subscription.Auth);
                await _client.SendNotificationAsync(pushSubscription, payload, vapid);
            }
            catch (WebPushException ex) when (ex.StatusCode is System.Net.HttpStatusCode.NotFound or System.Net.HttpStatusCode.Gone)
            {
                _db.PushSubscriptions.Remove(subscription);
                await _db.SaveChangesAsync(ct);
            }
            catch
            {
                // Best effort only.
            }
        }
    }
}