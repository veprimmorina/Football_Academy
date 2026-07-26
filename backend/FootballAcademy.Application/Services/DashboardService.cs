using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>Aggregated club statistics for the admin dashboard (feature 15).</summary>
public class DashboardService
{
    private readonly IApplicationDbContext _db;
    public DashboardService(IApplicationDbContext db) => _db = db;

    public async Task<DashboardStatsDto> GetStatsAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;

        var totalPlayers = await _db.Players.CountAsync(ct);
        var active = await _db.Players.CountAsync(p => p.Status == PlayerStatus.Active, ct);
        var ageGroups = await _db.AgeGroups.CountAsync(ct);
        var pendingApps = await _db.PlayerApplications.CountAsync(a => a.Status == ApplicationStatus.Pending, ct);
        var upcomingTrainings = await _db.TrainingSessions.CountAsync(t => t.StartTime >= now && !t.IsCancelled, ct);
        var upcomingMatches = await _db.Matches.CountAsync(m => m.KickOff >= now, ct);

        var attendance = await _db.AttendanceRecords.Where(a => !a.TrainingSession!.IsCancelled).ToListAsync(ct);
        var avgAttendance = attendance.Count > 0
            ? Math.Round(attendance.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late) * 100.0 / attendance.Count, 1)
            : 0;

        var outstanding = await _db.Payments
            .Where(p => p.Status == PaymentStatus.Pending || p.Status == PaymentStatus.Overdue)
            .SumAsync(p => (decimal?)p.Amount, ct) ?? 0;

        return new DashboardStatsDto(
            totalPlayers, active, totalPlayers - active, ageGroups, pendingApps,
            upcomingTrainings, upcomingMatches, avgAttendance, outstanding, 0);
    }

    public async Task<List<AgeGroupStatsDto>> GetAgeGroupStatsAsync(CancellationToken ct = default)
    {
        var groups = await _db.AgeGroups.ToListAsync(ct);
        var result = new List<AgeGroupStatsDto>();

        foreach (var g in groups)
        {
            var playerIds = await _db.Players.Where(p => p.AgeGroupId == g.Id).Select(p => p.Id).ToListAsync(ct);
            var att = await _db.AttendanceRecords.Where(a => playerIds.Contains(a.PlayerId) && !a.TrainingSession!.IsCancelled).ToListAsync(ct);
            var avgAtt = att.Count > 0
                ? Math.Round(att.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late) * 100.0 / att.Count, 1)
                : 0;
            var goals = await _db.MatchAppearances.Where(a => playerIds.Contains(a.PlayerId)).SumAsync(a => (int?)a.Goals, ct) ?? 0;
            var matchesPlayed = await _db.Matches.CountAsync(m => m.AgeGroupId == g.Id && m.Result != MatchResult.NotPlayed, ct);

            result.Add(new AgeGroupStatsDto(g.Id, g.Name, playerIds.Count, avgAtt, goals, matchesPlayed));
        }
        return result;
    }

    /// <summary>Last N played matches (for the results strip).</summary>
    public async Task<List<RecentMatchDto>> GetRecentMatchesAsync(int take = 6, CancellationToken ct = default) =>
        await _db.Matches
            .Include(m => m.AgeGroup)
            .Where(m => m.Result != MatchResult.NotPlayed)
            .OrderByDescending(m => m.KickOff)
            .Take(take)
            .Select(m => new RecentMatchDto(m.Id, m.Opponent, m.KickOff, m.IsHome, m.Result, m.GoalsFor, m.GoalsAgainst, m.AgeGroup!.Name))
            .ToListAsync(ct);

    /// <summary>Most recently added players.</summary>
    public async Task<List<RecentPlayerDto>> GetRecentPlayersAsync(int take = 6, CancellationToken ct = default) =>
        await _db.Players
            .Include(p => p.AgeGroup)
            .Where(p => p.Status == PlayerStatus.Active)
            .OrderByDescending(p => p.JoinDate)
            .Take(take)
            .Select(p => new RecentPlayerDto(p.Id, p.FirstName + " " + p.LastName, p.PhotoUrl, p.Position, p.AgeGroup!.Name, p.JoinDate))
            .ToListAsync(ct);

    /// <summary>Player count per position.</summary>
    public async Task<List<PositionCountDto>> GetPositionDistributionAsync(CancellationToken ct = default)
    {
        var positions = await _db.Players
            .Where(p => p.Status == PlayerStatus.Active)
            .Select(p => p.Position)
            .ToListAsync(ct);

        return positions
            .GroupBy(pos => pos)
            .Select(g => new PositionCountDto(g.Key.ToString(), g.Count()))
            .OrderByDescending(x => x.Count)
            .ToList();
    }

    /// <summary>Top scorers across the academy (feature 6 leaderboard).</summary>
    public async Task<List<PlayerStatsDto>> GetTopScorersAsync(int take, CancellationToken ct = default)
    {
        var grouped = await _db.MatchAppearances
            .GroupBy(a => a.PlayerId)
            .Select(grp => new
            {
                PlayerId = grp.Key,
                Goals = grp.Sum(a => a.Goals),
                Assists = grp.Sum(a => a.Assists),
                Minutes = grp.Sum(a => a.MinutesPlayed),
                Apps = grp.Count()
            })
            .OrderByDescending(x => x.Goals).ThenByDescending(x => x.Assists)
            .Take(take)
            .ToListAsync(ct);

        var ids = grouped.Select(g => g.PlayerId).ToList();
        var names = await _db.Players.Where(p => ids.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.FirstName + " " + p.LastName, ct);

        return grouped.Select(g => new PlayerStatsDto(
            g.PlayerId, names.GetValueOrDefault(g.PlayerId, ""), g.Apps, g.Goals, g.Assists,
            g.Minutes, 0, 0, 0, 0, 0, 0, 0)).ToList();
    }
}
