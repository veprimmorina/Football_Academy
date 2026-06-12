using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A player's involvement in a match: lineup, minutes and contributions
/// (features 5 &amp; 6). Stat totals are aggregated from these rows.
/// </summary>
public class MatchAppearance : BaseEntity
{
    public int MatchId { get; set; }
    public Match? Match { get; set; }

    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public bool IsStarter { get; set; }
    public bool IsCalledUp { get; set; } = true;   // on the lineup list
    public PlayerPosition? PositionPlayed { get; set; }
    public int MinutesPlayed { get; set; }

    public int Goals { get; set; }
    public int Assists { get; set; }
    public CardType Card { get; set; } = CardType.None;
    public int? CoachRating { get; set; }   // 1-10 for this match
    public string? Notes { get; set; }
}
