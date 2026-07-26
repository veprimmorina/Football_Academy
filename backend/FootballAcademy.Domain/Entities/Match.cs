using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A scheduled or played match for an age group (feature 5).
/// </summary>
public class Match : BaseEntity
{
    public string Opponent { get; set; } = string.Empty;
    public DateTime KickOff { get; set; }
    public string Location { get; set; } = string.Empty;
    public bool IsHome { get; set; } = true;
    public MatchCategory Type { get; set; } = MatchCategory.League;
    public string? Competition { get; set; }

    public int AgeGroupId { get; set; }
    public AgeGroup? AgeGroup { get; set; }

    // Result
    public MatchResult Result { get; set; } = MatchResult.NotPlayed;
    public int? GoalsFor { get; set; }
    public int? GoalsAgainst { get; set; }
    public string? Summary { get; set; }
    public bool IsClosed { get; set; }

    public string? TrainerUserId { get; set; }

    public int? SeasonId { get; set; }
    public Season? Season { get; set; }

    public ICollection<MatchAppearance> Appearances { get; set; } = new List<MatchAppearance>();
}
