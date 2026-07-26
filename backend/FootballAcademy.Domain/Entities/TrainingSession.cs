using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A scheduled training session for an age group (feature 3).
/// </summary>
public class TrainingSession : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string Location { get; set; } = string.Empty;
    public string? Focus { get; set; }   // e.g. "Finishing", "Defensive shape"

    public int AgeGroupId { get; set; }
    public AgeGroup? AgeGroup { get; set; }

    public string? TrainerUserId { get; set; }
    public bool IsCancelled { get; set; }
    public bool IsClosed { get; set; }

    /// <summary>Shënime të trajnerit pas stërvitjes (summary, vërejtje, etj.).</summary>
    public string? TrainerNotes { get; set; }

    public ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
    public ICollection<TrainingConfirmation> Confirmations { get; set; } = new List<TrainingConfirmation>();
}
