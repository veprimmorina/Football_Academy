using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class MatchService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;

    public MatchService(IApplicationDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    public async Task<List<MatchDto>> GetAsync(int? ageGroupId, bool upcomingOnly, int? seasonId = null, CancellationToken ct = default)
    {
        var query = _db.Matches.Include(m => m.AgeGroup).Include(m => m.Season).AsQueryable();
        if (ageGroupId is not null) query = query.Where(m => m.AgeGroupId == ageGroupId);
        if (upcomingOnly) query = query.Where(m => m.KickOff >= DateTime.UtcNow.Date);
        if (seasonId is not null) query = query.Where(m => m.SeasonId == seasonId);

        var matches = await query.OrderBy(m => m.KickOff).ToListAsync(ct);
        return matches.Select(m => m.ToDto()).ToList();
    }

    /// <summary>Ndeshjet e grupmoshave ku prindi/lojtari ka fëmijë aktiv.</summary>
    public async Task<List<MatchDto>> GetForParentAsync(string parentUserId, int? seasonId = null, CancellationToken ct = default)
    {
        var ageGroupIds = await _db.Players
            .Where(p => (p.ParentUserId == parentUserId || p.UserId == parentUserId)
                        && p.Status == PlayerStatus.Active)
            .Select(p => p.AgeGroupId)
            .Distinct()
            .ToListAsync(ct);

        var query = _db.Matches
            .Include(m => m.AgeGroup).Include(m => m.Season)
            .Where(m => ageGroupIds.Contains(m.AgeGroupId));
        if (seasonId is not null) query = query.Where(m => m.SeasonId == seasonId);

        var matches = await query.OrderByDescending(m => m.KickOff).ToListAsync(ct);
        return matches.Select(m => m.ToDto()).ToList();
    }

    /// <summary>Ndeshjet e grupmoshave të caktuara tek trajneri.</summary>
    public async Task<List<MatchDto>> GetForTrainerAsync(string trainerUserId, int? seasonId = null, CancellationToken ct = default)
    {
        var ageGroupIds = await _db.AgeGroups
            .Where(g => g.HeadCoachUserId == trainerUserId)
            .Select(g => g.Id)
            .ToListAsync(ct);

        var query = _db.Matches
            .Include(m => m.AgeGroup).Include(m => m.Season)
            .Where(m => ageGroupIds.Contains(m.AgeGroupId));
        if (seasonId is not null) query = query.Where(m => m.SeasonId == seasonId);

        var matches = await query.OrderByDescending(m => m.KickOff).ToListAsync(ct);
        return matches.Select(m => m.ToDto()).ToList();
    }

    public async Task<MatchDto?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var m = await _db.Matches.Include(x => x.AgeGroup).Include(x => x.Season).FirstOrDefaultAsync(x => x.Id == id, ct);
        return m?.ToDto();
    }

    public async Task<MatchDto> CreateAsync(CreateMatchRequest req, string? trainerUserId, CancellationToken ct = default)
    {
        // Default to active season when not specified.
        var seasonId = req.SeasonId;
        if (seasonId is null)
        {
            var active = await _db.Seasons.FirstOrDefaultAsync(s => s.IsActive, ct);
            seasonId = active?.Id;
        }

        var match = new Match
        {
            Opponent = req.Opponent,
            KickOff = req.KickOff,
            Location = req.Location,
            IsHome = req.IsHome,
            Type = req.Type,
            Competition = req.Competition,
            AgeGroupId = req.AgeGroupId,
            TrainerUserId = trainerUserId,
            SeasonId = seasonId
        };
        _db.Matches.Add(match);
        await _db.SaveChangesAsync(ct);

        await _notifications.NotifyAgeGroupAsync(req.AgeGroupId, NotificationType.Match,
            "Ndeshje e re", $"Kundër {req.Opponent} më {req.KickOff:dd/MM/yyyy HH:mm} ({(req.IsHome ? "vendas" : "mysafir")}).",
            $"/matches/{match.Id}", trainerUserId, ct);

        return (await GetByIdAsync(match.Id, ct))!;
    }

    public async Task<bool> UpdateResultAsync(int id, UpdateMatchResultRequest req, CancellationToken ct = default)
    {
        var match = await _db.Matches.FindAsync(new object[] { id }, ct);
        if (match is null) return false;
        match.Result = req.Result;
        match.GoalsFor = req.GoalsFor;
        match.GoalsAgainst = req.GoalsAgainst;
        match.Summary = req.Summary;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var match = await _db.Matches.FindAsync(new object[] { id }, ct);
        if (match is null) return false;
        _db.Matches.Remove(match);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>Saves the squad/lineup and per-player stats for a match (features 5 &amp; 6).</summary>
    public async Task<bool> SaveLineupAsync(SaveLineupRequest req, CancellationToken ct = default)
    {
        var match = await _db.Matches.FindAsync(new object[] { req.MatchId }, ct);
        if (match is null) return false;

        var existing = await _db.MatchAppearances
            .Where(a => a.MatchId == req.MatchId).ToListAsync(ct);

        foreach (var e in req.Appearances)
        {
            var app = existing.FirstOrDefault(a => a.PlayerId == e.PlayerId);
            if (app is null)
            {
                app = new MatchAppearance { MatchId = req.MatchId, PlayerId = e.PlayerId };
                _db.MatchAppearances.Add(app);
            }
            app.IsStarter = e.IsStarter;
            app.IsCalledUp = e.IsCalledUp;
            app.PositionPlayed = e.PositionPlayed;
            app.MinutesPlayed = e.MinutesPlayed;
            app.Goals = e.Goals;
            app.Assists = e.Assists;
            app.Card = e.Card;
            app.CoachRating = e.CoachRating;
            app.Notes = e.Notes;
        }

        // Remove players no longer in the squad list.
        var keepIds = req.Appearances.Select(a => a.PlayerId).ToHashSet();
        foreach (var drop in existing.Where(a => !keepIds.Contains(a.PlayerId)))
            _db.MatchAppearances.Remove(drop);

        await _db.SaveChangesAsync(ct);

        if (req.SendInvitations)
        {
            var calledIds = req.Appearances.Where(a => a.IsCalledUp).Select(a => a.PlayerId).ToList();
            if (calledIds.Count > 0)
            {
                var players = await _db.Players
                    .Where(p => calledIds.Contains(p.Id))
                    .ToListAsync(ct);

                var title = "Jeni thirrur për ndeshje!";
                var msg = $"Jeni thirrur për ndeshjen kundër {match.Opponent} më " +
                          $"{match.KickOff:dd/MM/yyyy HH:mm} ({(match.IsHome ? "vendas" : "mysafir")}) — {match.Location}.";
                var link = $"/matches/{match.Id}";

                foreach (var p in players)
                {
                    if (p.UserId is not null)
                        await _notifications.NotifyUserAsync(p.UserId, NotificationType.Match, title, msg, link, ct: ct);
                    if (p.ParentUserId is not null)
                        await _notifications.NotifyUserAsync(p.ParentUserId, NotificationType.Match, title, msg, link, ct: ct);
                }
            }
        }

        return true;
    }

    public async Task<List<MatchAppearanceDto>> GetLineupAsync(int matchId, CancellationToken ct = default) =>
        await _db.MatchAppearances
            .Where(a => a.MatchId == matchId)
            .OrderByDescending(a => a.IsStarter).ThenBy(a => a.Player!.LastName)
            .Select(a => new MatchAppearanceDto(
                a.Id, a.PlayerId, a.Player!.FirstName + " " + a.Player.LastName,
                a.IsStarter, a.IsCalledUp, a.PositionPlayed, a.MinutesPlayed,
                a.Goals, a.Assists, a.Card, a.CoachRating, a.Notes))
            .ToListAsync(ct);
}
