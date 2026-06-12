using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Recorded attendance of a player at a training session (feature 4).
/// </summary>
public class AttendanceRecord : BaseEntity
{
    public int TrainingSessionId { get; set; }
    public TrainingSession? TrainingSession { get; set; }

    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public AttendanceStatus Status { get; set; } = AttendanceStatus.Present;
    public string? AbsenceReason { get; set; }
    public string? RecordedByUserId { get; set; }
}
