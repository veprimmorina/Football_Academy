using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>
/// Unified academy calendar (feature 9). Merges standalone calendar events with
/// training sessions and matches into a single feed.
/// </summary>
public class CalendarService
{
    private readonly IApplicationDbContext _db;
    public CalendarService(IApplicationDbContext db) => _db = db;

    public async Task<List<CalendarEventDto>> GetFeedAsync(DateTime from, DateTime to, int? ageGroupId, string? userId = null, CancellationToken ct = default)
    {
        var events = new List<CalendarEventDto>();

        DateTime? minVisibleFrom = null;
        if (!string.IsNullOrWhiteSpace(userId))
        {
            minVisibleFrom = await _db.Players
                .Where(p => (p.ParentUserId == userId || p.UserId == userId) && p.Status == PlayerStatus.Active)
                .Select(p => (DateTime?)p.JoinDate)
                .MinAsync(ct);
        }

        var standalone = _db.CalendarEvents.Where(e => e.StartTime >= from && e.StartTime <= to);
        if (ageGroupId is not null) standalone = standalone.Where(e => e.AgeGroupId == null || e.AgeGroupId == ageGroupId);
        var standaloneList = await standalone.ToListAsync(ct);
        if (minVisibleFrom is not null)
            standaloneList = standaloneList.Where(e => e.StartTime >= minVisibleFrom.Value).ToList();
        events.AddRange(standaloneList.Select(e => e.ToDto()));

        var trainings = _db.TrainingSessions.Where(t => t.StartTime >= from && t.StartTime <= to && !t.IsCancelled);
        if (ageGroupId is not null) trainings = trainings.Where(t => t.AgeGroupId == ageGroupId);
        var trainingList = await trainings.Select(t => new CalendarEventDto(
            t.Id, t.Title, t.Location, CalendarEventType.Training, t.StartTime, t.EndTime, t.Location, false, t.AgeGroupId))
            .ToListAsync(ct);
        if (minVisibleFrom is not null)
            trainingList = trainingList.Where(e => e.StartTime >= minVisibleFrom.Value).ToList();
        events.AddRange(trainingList);

        var matches = _db.Matches.Where(m => m.KickOff >= from && m.KickOff <= to);
        if (ageGroupId is not null) matches = matches.Where(m => m.AgeGroupId == ageGroupId);
        var matchList = await matches.Select(m => new CalendarEventDto(
            m.Id, "Ndeshje: " + m.Opponent, m.Competition, CalendarEventType.Match, m.KickOff,
            m.KickOff.AddHours(2), m.Location, false, m.AgeGroupId))
            .ToListAsync(ct);
        if (minVisibleFrom is not null)
            matchList = matchList.Where(e => e.StartTime >= minVisibleFrom.Value).ToList();
        events.AddRange(matchList);

        return events.OrderBy(e => e.StartTime).ToList();
    }

    public async Task<CalendarEventDto> CreateAsync(CreateCalendarEventRequest req, string? userId, CancellationToken ct = default)
    {
        var ev = new CalendarEvent
        {
            Title = req.Title,
            Description = req.Description,
            Type = req.Type,
            StartTime = req.StartTime,
            EndTime = req.EndTime,
            Location = req.Location,
            AllDay = req.AllDay,
            AgeGroupId = req.AgeGroupId,
            CreatedByUserId = userId
        };
        _db.CalendarEvents.Add(ev);
        await _db.SaveChangesAsync(ct);
        return ev.ToDto();
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var ev = await _db.CalendarEvents.FindAsync(new object[] { id }, ct);
        if (ev is null) return false;
        _db.CalendarEvents.Remove(ev);
        await _db.SaveChangesAsync(ct);
        return true;
    }
}
