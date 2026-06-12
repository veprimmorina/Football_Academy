using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A catalogue of award definitions (feature 12 — motivation &amp; development).
/// </summary>
public class Badge : BaseEntity
{
    public BadgeType Type { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? IconClass { get; set; }   // Font Awesome class, e.g. "fa-trophy"
    public string? ColorHex { get; set; }
}

/// <summary>An award granted to a player.</summary>
public class PlayerBadge : BaseEntity
{
    public int BadgeId { get; set; }
    public Badge? Badge { get; set; }

    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public DateTime AwardedAt { get; set; } = DateTime.UtcNow;
    public string? AwardedByUserId { get; set; }
    public string? Reason { get; set; }
    public string? Season { get; set; }   // e.g. "2025/26"
}
