using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Uploaded match video used by coaches and analysts for clip-based analysis.
/// </summary>
public class Video : BaseEntity
{
    public int? MatchId { get; set; }
    public Match? Match { get; set; }

    public string Title { get; set; } = string.Empty;
    public string VideoUrl { get; set; } = string.Empty;

    /// <summary>Duration in seconds.</summary>
    public decimal Duration { get; set; }

    public ICollection<VideoClip> Clips { get; set; } = new List<VideoClip>();
}
