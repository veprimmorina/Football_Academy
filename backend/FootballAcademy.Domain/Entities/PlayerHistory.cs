using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A timeline entry for a player: joining the club, transferring between age
/// groups, status changes, etc. (feature 1 — player history & transfers).
/// </summary>
public class PlayerHistory : BaseEntity
{
    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public string EventType { get; set; } = string.Empty;   // "Joined", "AgeGroupTransfer", "StatusChange"
    public string Description { get; set; } = string.Empty;
    public DateTime EventDate { get; set; } = DateTime.UtcNow;

    public int? FromAgeGroupId { get; set; }
    public int? ToAgeGroupId { get; set; }
    public string? RecordedByUserId { get; set; }
}
