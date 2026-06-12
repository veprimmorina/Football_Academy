using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class EvaluationService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;

    public EvaluationService(IApplicationDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    public async Task<EvaluationDto> CreateAsync(CreateEvaluationRequest req, string trainerUserId, CancellationToken ct = default)
    {
        var eval = new Evaluation
        {
            PlayerId = req.PlayerId,
            TrainerUserId = trainerUserId,
            Context = req.Context,
            TrainingSessionId = req.TrainingSessionId,
            MatchId = req.MatchId,
            Technique = req.Technique,
            Physical = req.Physical,
            Discipline = req.Discipline,
            Mentality = req.Mentality,
            Comments = req.Comments,
            EvaluationDate = DateTime.UtcNow
        };
        _db.Evaluations.Add(eval);
        await _db.SaveChangesAsync(ct);

        var player = await _db.Players.FirstOrDefaultAsync(p => p.Id == req.PlayerId, ct);
        if (player?.ParentUserId is not null)
            await _notifications.NotifyUserAsync(player.ParentUserId, NotificationType.Evaluation,
                "Vlerësim i ri", $"Një vlerësim i ri u shtua për {player.FullName}.",
                $"/players/{player.Id}/evaluations", trainerUserId, ct);

        return eval.ToDto(player?.FullName ?? "");
    }

    public async Task<List<EvaluationDto>> GetForPlayerAsync(int playerId, CancellationToken ct = default)
    {
        var player = await _db.Players.FirstOrDefaultAsync(p => p.Id == playerId, ct);
        var name = player?.FullName ?? "";
        return await _db.Evaluations
            .Where(e => e.PlayerId == playerId)
            .OrderByDescending(e => e.EvaluationDate)
            .Select(e => new EvaluationDto(e.Id, e.PlayerId, name, e.TrainerUserId, e.Context,
                e.Technique, e.Physical, e.Discipline, e.Mentality,
                (e.Technique + e.Physical + e.Discipline + e.Mentality) / 4.0, e.Comments, e.EvaluationDate))
            .ToListAsync(ct);
    }

    /// <summary>Score trend over time for development charts (feature 7 &amp; 12).</summary>
    public async Task<List<EvaluationDto>> GetTrendAsync(int playerId, CancellationToken ct = default)
    {
        var list = await GetForPlayerAsync(playerId, ct);
        return list.OrderBy(e => e.EvaluationDate).ToList();
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var eval = await _db.Evaluations.FindAsync(new object[] { id }, ct);
        if (eval is null) return false;
        _db.Evaluations.Remove(eval);
        await _db.SaveChangesAsync(ct);
        return true;
    }
}
