using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class SeasonService
{
    private readonly IApplicationDbContext _db;
    public SeasonService(IApplicationDbContext db) => _db = db;

    public async Task<List<SeasonDto>> GetAllAsync(CancellationToken ct = default)
    {
        var seasons = await _db.Seasons.OrderByDescending(s => s.StartYear).ToListAsync(ct);

        var matchCounts = await _db.Matches
            .Where(m => m.SeasonId != null)
            .GroupBy(m => m.SeasonId)
            .Select(g => new { SeasonId = g.Key!.Value, Count = g.Count() })
            .ToListAsync(ct);

        var countMap = matchCounts.ToDictionary(x => x.SeasonId, x => x.Count);

        return seasons.Select(s => new SeasonDto(
            s.Id, s.Name, s.StartYear, s.EndYear, s.IsActive,
            countMap.GetValueOrDefault(s.Id, 0)
        )).ToList();
    }

    public async Task<SeasonDto?> GetActiveAsync(CancellationToken ct = default)
    {
        var s = await _db.Seasons.FirstOrDefaultAsync(x => x.IsActive, ct);
        if (s is null) return null;
        var count = await _db.Matches.CountAsync(m => m.SeasonId == s.Id, ct);
        return new SeasonDto(s.Id, s.Name, s.StartYear, s.EndYear, s.IsActive, count);
    }

    public async Task<SeasonDto> CreateAsync(CreateSeasonRequest req, CancellationToken ct = default)
    {
        var season = new Season
        {
            Name = req.Name,
            StartYear = req.StartYear,
            EndYear = req.EndYear,
            IsActive = false
        };
        _db.Seasons.Add(season);
        await _db.SaveChangesAsync(ct);
        return new SeasonDto(season.Id, season.Name, season.StartYear, season.EndYear, season.IsActive, 0);
    }

    public async Task<bool> SetActiveAsync(int id, CancellationToken ct = default)
    {
        var target = await _db.Seasons.FindAsync(new object[] { id }, ct);
        if (target is null) return false;

        var all = await _db.Seasons.ToListAsync(ct);
        foreach (var s in all) s.IsActive = false;
        target.IsActive = true;

        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var season = await _db.Seasons.FindAsync(new object[] { id }, ct);
        if (season is null) return false;
        if (season.IsActive) return false;   // nuk fshijmë sezonin aktiv
        _db.Seasons.Remove(season);
        await _db.SaveChangesAsync(ct);
        return true;
    }
}
