using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A player's RSVP for an upcoming training session (feature 3 — attending /
/// not attending confirmation).
/// </summary>
public class TrainingConfirmation : BaseEntity
{
    public int TrainingSessionId { get; set; }
    public TrainingSession? TrainingSession { get; set; }

    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public ConfirmationStatus Status { get; set; } = ConfirmationStatus.NoResponse;
    public string? Note { get; set; }
    public DateTime? RespondedAt { get; set; }
}
