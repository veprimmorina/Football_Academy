using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Represents a football season (e.g., "2025/26").
/// Only one season can be active at a time.
/// </summary>
public class Season : BaseEntity
{
    public string Name { get; set; } = string.Empty;   // "2025/26"
    public int StartYear { get; set; }
    public int EndYear { get; set; }
    public bool IsActive { get; set; }

    public ICollection<Match> Matches { get; set; } = new List<Match>();
}
