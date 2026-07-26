using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A tagged sub-range in a video, optionally linked to a player.
/// </summary>
public class VideoClip : BaseEntity
{
    public int VideoId { get; set; }
    public Video? Video { get; set; }

    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public string TagType { get; set; } = string.Empty;

    /// <summary>Start timestamp in seconds.</summary>
    public decimal TimestampStart { get; set; }

    /// <summary>End timestamp in seconds.</summary>
    public decimal TimestampEnd { get; set; }

    public string? Notes { get; set; }

    public ICollection<VideoOverlay> Overlays { get; set; } = new List<VideoOverlay>();
}
