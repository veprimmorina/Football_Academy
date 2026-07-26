using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Infrastructure.Services;

/// <summary>
/// Persists in-app notifications (feature 8). Group sends fan out to every
/// parent/player linked to the age group.
/// </summary>
public class NotificationService : INotificationService
{
    private readonly IApplicationDbContext _db;
    private readonly IPushNotificationSender _pushSender;

    public NotificationService(IApplicationDbContext db, IPushNotificationSender pushSender)
    {
        _db = db;
        _pushSender = pushSender;
    }

    private async Task AddAndPushAsync(Notification notification, CancellationToken ct)
    {
        _db.Notifications.Add(notification);
        await _db.SaveChangesAsync(ct);

        try
        {
            await _pushSender.SendAsync(notification.RecipientUserId, notification.Title, notification.Message, notification.Link, ct);
        }
        catch
        {
            // Push is best-effort; in-app notifications must still be preserved.
        }
    }

    public async Task NotifyUserAsync(string userId, NotificationType type, string title, string message,
        string? link = null, string? sentBy = null, CancellationToken ct = default)
    {
        await AddAndPushAsync(new Notification
        {
            RecipientUserId = userId,
            Type = type,
            Title = title,
            Message = message,
            Link = link,
            SentByUserId = sentBy
        }, ct);
    }

    public async Task NotifyAgeGroupAsync(int ageGroupId, NotificationType type, string title, string message,
        string? link = null, string? sentBy = null, CancellationToken ct = default)
    {
        var recipientIds = await _db.Players
            .Where(p => p.AgeGroupId == ageGroupId && p.Status == PlayerStatus.Active)
            .Select(p => p.ParentUserId ?? p.UserId)
            .Where(id => id != null)
            .Distinct()
            .ToListAsync(ct);

        foreach (var id in recipientIds)
        {
            await AddAndPushAsync(new Notification
            {
                RecipientUserId = id!,
                Type = type,
                Title = title,
                Message = message,
                Link = link,
                SentByUserId = sentBy
            }, ct);
        }
    }
}
