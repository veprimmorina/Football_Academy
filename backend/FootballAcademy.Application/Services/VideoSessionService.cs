using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class VideoSessionService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;

    private const string JitsiBase = "https://meet.jit.si/FCMalisheva-";

    public VideoSessionService(IApplicationDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    // ── Queries ──────────────────────────────────────────────────────────────

    public async Task<List<VideoSessionDto>> GetAllAsync(CancellationToken ct = default) =>
        await QuerySessions(_db.VideoSessions, ct);

    public async Task<List<VideoSessionDto>> GetForTrainerAsync(string trainerUserId, CancellationToken ct = default)
    {
        var groupIds = await _db.AgeGroups
            .Where(g => g.HeadCoachUserId == trainerUserId)
            .Select(g => g.Id)
            .ToListAsync(ct);

        return await QuerySessions(
            _db.VideoSessions.Where(s => groupIds.Contains(s.AgeGroupId)), ct);
    }

    public async Task<List<VideoSessionDto>> GetForParentAsync(string userId, CancellationToken ct = default)
    {
        var groupIds = await _db.Players
            .Where(p => (p.ParentUserId == userId || p.UserId == userId) && p.Status == PlayerStatus.Active)
            .Select(p => p.AgeGroupId)
            .Distinct()
            .ToListAsync(ct);

        return await QuerySessions(
            _db.VideoSessions.Where(s => groupIds.Contains(s.AgeGroupId)
                && s.Status != VideoSessionStatus.Cancelled), ct);
    }

    private static async Task<List<VideoSessionDto>> QuerySessions(
        IQueryable<VideoSession> query, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var sessions = await query
            .Include(s => s.AgeGroup)
            .OrderByDescending(s => s.ScheduledAt)
            .ToListAsync(ct);

        return sessions.Select(s => ToDto(s)).ToList();
    }

    // ── Commands ─────────────────────────────────────────────────────────────

    public async Task<VideoSessionDto> CreateAsync(
        CreateVideoSessionRequest req, string creatorUserId, CancellationToken ct = default)
    {
        var roomId = "fcm" + Guid.NewGuid().ToString("N")[..12];

        var session = new VideoSession
        {
            Title = req.Title,
            Notes = req.Notes,
            AgeGroupId = req.AgeGroupId,
            ScheduledAt = req.ScheduledAt,
            RoomId = roomId,
            Status = VideoSessionStatus.Scheduled,
            CreatedByUserId = creatorUserId,
        };

        _db.VideoSessions.Add(session);
        await _db.SaveChangesAsync(ct);

        var group = await _db.AgeGroups.FindAsync(new object[] { req.AgeGroupId }, ct);
        var groupName = group?.Name ?? "";

        await _notifications.NotifyAgeGroupAsync(
            req.AgeGroupId,
            NotificationType.Announcement,
            $"📹 Video-konferencë: {req.Title}",
            $"Është planifikuar një video-konferencë për {groupName} më " +
            $"{req.ScheduledAt:dd/MM/yyyy 'në' HH:mm}. Klikoni për t'u bashkuar.",
            $"/video",
            creatorUserId, ct);

        session.AgeGroup = group;
        return ToDto(session);
    }

    public async Task<bool> SetStatusAsync(int id, VideoSessionStatus status, string userId, CancellationToken ct = default)
    {
        var session = await _db.VideoSessions.FindAsync(new object[] { id }, ct);
        if (session is null) return false;
        session.Status = status;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var session = await _db.VideoSessions.FindAsync(new object[] { id }, ct);
        if (session is null) return false;
        _db.VideoSessions.Remove(session);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    // ── Mapper ────────────────────────────────────────────────────────────────

    private static VideoSessionDto ToDto(VideoSession s) => new(
        s.Id, s.Title, s.Notes,
        s.AgeGroupId, s.AgeGroup?.Name,
        s.ScheduledAt, s.RoomId,
        JitsiBase + s.RoomId,
        s.Status, s.CreatedByUserId, null);
}
