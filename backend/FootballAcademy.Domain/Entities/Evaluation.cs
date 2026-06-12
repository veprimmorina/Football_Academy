using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A coach's assessment of a player (feature 7). Used after training, after a
/// match, or as a monthly development report.
/// </summary>
public class Evaluation : BaseEntity
{
    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public string TrainerUserId { get; set; } = string.Empty;
    public EvaluationContext Context { get; set; } = EvaluationContext.Training;

    // Optional links to the originating session/match.
    public int? TrainingSessionId { get; set; }
    public int? MatchId { get; set; }

    // Technical scores (1-10).
    public int Technique { get; set; }
    public int Physical { get; set; }
    public int Discipline { get; set; }
    public int Mentality { get; set; }

    public string? Comments { get; set; }
    public DateTime EvaluationDate { get; set; } = DateTime.UtcNow;

    /// <summary>Average of the four technical scores.</summary>
    public double OverallScore => (Technique + Physical + Discipline + Mentality) / 4.0;
}
