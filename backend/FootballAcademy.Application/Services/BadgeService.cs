using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>Awards & motivation (feature 12).</summary>
public class BadgeService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;

    public BadgeService(IApplicationDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    public async Task<List<BadgeDto>> GetCatalogAsync(CancellationToken ct = default) =>
        await _db.Badges.Select(b => new BadgeDto(b.Id, b.Type, b.Name, b.Description, b.IconClass, b.ColorHex))
            .ToListAsync(ct);

    public async Task<List<PlayerBadgeDto>> GetForPlayerAsync(int playerId, CancellationToken ct = default) =>
        await _db.PlayerBadges
            .Where(pb => pb.PlayerId == playerId)
            .OrderByDescending(pb => pb.AwardedAt)
            .Select(pb => new PlayerBadgeDto(pb.Id, pb.BadgeId, pb.Badge!.Name, pb.Badge.IconClass,
                pb.Badge.ColorHex, pb.PlayerId, pb.Player!.FirstName + " " + pb.Player.LastName,
                pb.AwardedAt, pb.Reason, pb.Season))
            .ToListAsync(ct);

    public async Task<PlayerBadgeDto?> AwardAsync(AwardBadgeRequest req, string awardedBy, CancellationToken ct = default)
    {
        var badge = await _db.Badges.FindAsync(new object[] { req.BadgeId }, ct);
        var player = await _db.Players.FindAsync(new object[] { req.PlayerId }, ct);
        if (badge is null || player is null) return null;

        var pb = new PlayerBadge
        {
            BadgeId = req.BadgeId,
            PlayerId = req.PlayerId,
            Reason = req.Reason,
            Season = req.Season,
            AwardedByUserId = awardedBy,
            AwardedAt = DateTime.UtcNow
        };
        _db.PlayerBadges.Add(pb);
        await _db.SaveChangesAsync(ct);

        if (player.ParentUserId is not null)
            await _notifications.NotifyUserAsync(player.ParentUserId, NotificationType.Badge,
                "Shpërblim i ri! 🏆", $"{player.FirstName} fitoi distinktivin \"{badge.Name}\".",
                $"/players/{player.Id}", awardedBy, ct);

        return new PlayerBadgeDto(pb.Id, badge.Id, badge.Name, badge.IconClass, badge.ColorHex,
            player.Id, player.FullName, pb.AwardedAt, pb.Reason, pb.Season);
    }

    public async Task<bool> RevokeAsync(int playerBadgeId, CancellationToken ct = default)
    {
        var pb = await _db.PlayerBadges.FindAsync(new object[] { playerBadgeId }, ct);
        if (pb is null) return false;
        _db.PlayerBadges.Remove(pb);
        await _db.SaveChangesAsync(ct);
        return true;
    }
}
