using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>Read/manage in-app notifications for the current user (feature 8).</summary>
public class NotificationQueryService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _sender;

    public NotificationQueryService(IApplicationDbContext db, INotificationService sender)
    {
        _db = db;
        _sender = sender;
    }

    public async Task<List<NotificationDto>> GetForUserAsync(string userId, bool unreadOnly, CancellationToken ct = default)
    {
        var query = _db.Notifications.Where(n => n.RecipientUserId == userId);
        if (unreadOnly) query = query.Where(n => !n.IsRead);
        return await query.OrderByDescending(n => n.CreatedAt)
            .Select(n => n.ToDto()).ToListAsync(ct);
    }

    public async Task<int> GetUnreadCountAsync(string userId, CancellationToken ct = default) =>
        await _db.Notifications.CountAsync(n => n.RecipientUserId == userId && !n.IsRead, ct);

    public async Task MarkReadAsync(int id, string userId, CancellationToken ct = default)
    {
        var n = await _db.Notifications.FirstOrDefaultAsync(x => x.Id == id && x.RecipientUserId == userId, ct);
        if (n is not null && !n.IsRead)
        {
            n.IsRead = true;
            n.ReadAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task MarkAllReadAsync(string userId, CancellationToken ct = default)
    {
        var items = await _db.Notifications.Where(n => n.RecipientUserId == userId && !n.IsRead).ToListAsync(ct);
        foreach (var n in items) { n.IsRead = true; n.ReadAt = DateTime.UtcNow; }
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>Admin/trainer broadcast to an individual or a whole age group.</summary>
    public async Task SendAsync(SendNotificationRequest req, string senderUserId, CancellationToken ct = default)
    {
        if (req.RecipientUserId is not null)
            await _sender.NotifyUserAsync(req.RecipientUserId, req.Type, req.Title, req.Message, req.Link, senderUserId, ct);
        else if (req.AgeGroupId is not null)
            await _sender.NotifyAgeGroupAsync(req.AgeGroupId.Value, req.Type, req.Title, req.Message, req.Link, senderUserId, ct);
    }
}
