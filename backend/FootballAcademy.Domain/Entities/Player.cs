using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Core profile of an academy player (feature 1). Linked to an age group, an
/// optional parent account and an optional own login.
/// </summary>
public class Player : BaseEntity
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public DateTime DateOfBirth { get; set; }
    public PlayerPosition Position { get; set; }
    public DominantFoot DominantFoot { get; set; }
    public string? PhotoUrl { get; set; }
    public PlayerStatus Status { get; set; } = PlayerStatus.Active;

    public int? JerseyNumber { get; set; }
    public string? Nationality { get; set; }
    public decimal? HeightCm { get; set; }
    public decimal? WeightKg { get; set; }
    public string? Notes { get; set; }
    public DateTime JoinDate { get; set; } = DateTime.UtcNow;

    // Relationships
    public int AgeGroupId { get; set; }
    public AgeGroup? AgeGroup { get; set; }

    // Identity user ids (Infrastructure owns the user table).
    public string? ParentUserId { get; set; }
    public string? UserId { get; set; }   // the player's own optional login

    // History & activity
    public ICollection<PlayerHistory> History { get; set; } = new List<PlayerHistory>();
    public ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
    public ICollection<TrainingConfirmation> TrainingConfirmations { get; set; } = new List<TrainingConfirmation>();
    public ICollection<MatchAppearance> Appearances { get; set; } = new List<MatchAppearance>();
    public ICollection<Evaluation> Evaluations { get; set; } = new List<Evaluation>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
    public ICollection<PlayerBadge> Badges { get; set; } = new List<PlayerBadge>();

    public string FullName => $"{FirstName} {LastName}";
}
