using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A squad / team grouped by age (e.g. "U-11", "U-15"). Players, training
/// sessions and matches are organised around age groups.
/// </summary>
public class AgeGroup : BaseEntity
{
    public string Name { get; set; } = string.Empty;        // e.g. "U-13"
    public int? MinBirthYear { get; set; }
    public int? MaxBirthYear { get; set; }
    public string? Description { get; set; }

    // The trainer responsible for this age group (Identity user id).
    public string? HeadCoachUserId { get; set; }

    public ICollection<Player> Players { get; set; } = new List<Player>();
    public ICollection<TrainingSession> TrainingSessions { get; set; } = new List<TrainingSession>();
    public ICollection<Match> Matches { get; set; } = new List<Match>();
}
