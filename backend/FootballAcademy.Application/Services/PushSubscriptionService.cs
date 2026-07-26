using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Models;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace FootballAcademy.Application.Services;

public class PushSubscriptionService
{
    private readonly IApplicationDbContext _db;
    private readonly PushNotificationsOptions _options;

    public PushSubscriptionService(IApplicationDbContext db, IOptions<PushNotificationsOptions> options)
    {
        _db = db;
        _options = options.Value;
    }

    public Task<PushPublicKeyDto> GetPublicKeyAsync(CancellationToken ct = default)
        => Task.FromResult(new PushPublicKeyDto(_options.PublicKey));

    public async Task SubscribeAsync(string userId, PushSubscriptionRequest request, string? userAgent = null, CancellationToken ct = default)
    {
        var existing = await _db.PushSubscriptions.FirstOrDefaultAsync(x => x.Endpoint == request.Endpoint, ct);
        if (existing is null)
        {
            _db.PushSubscriptions.Add(new PushSubscription
            {
                UserId = userId,
                Endpoint = request.Endpoint,
                P256Dh = request.P256dh,
                Auth = request.Auth,
                ExpiresAt = request.ExpiresAt,
                UserAgent = userAgent ?? request.UserAgent
            });
        }
        else
        {
            existing.UserId = userId;
            existing.P256Dh = request.P256dh;
            existing.Auth = request.Auth;
            existing.ExpiresAt = request.ExpiresAt;
            existing.UserAgent = userAgent ?? request.UserAgent;
        }

        await _db.SaveChangesAsync(ct);
    }

    public async Task UnsubscribeAsync(string userId, string endpoint, CancellationToken ct = default)
    {
        var existing = await _db.PushSubscriptions.FirstOrDefaultAsync(x => x.UserId == userId && x.Endpoint == endpoint, ct);
        if (existing is null) return;

        _db.PushSubscriptions.Remove(existing);
        await _db.SaveChangesAsync(ct);
    }
}