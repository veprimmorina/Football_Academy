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

    public NotificationService(IApplicationDbContext db) => _db = db;

    public async Task NotifyUserAsync(string userId, NotificationType type, string title, string message,
        string? link = null, string? sentBy = null, CancellationToken ct = default)
    {
        _db.Notifications.Add(new Notification
        {
            RecipientUserId = userId,
            Type = type,
            Title = title,
            Message = message,
            Link = link,
            SentByUserId = sentBy
        });
        await _db.SaveChangesAsync(ct);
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
            _db.Notifications.Add(new Notification
            {
                RecipientUserId = id!,
                Type = type,
                Title = title,
                Message = message,
                Link = link,
                SentByUserId = sentBy
            });
        }
        await _db.SaveChangesAsync(ct);
    }
}
