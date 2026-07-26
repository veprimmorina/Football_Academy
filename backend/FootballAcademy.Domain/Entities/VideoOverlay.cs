using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Persisted analysis overlay drawing captured on a specific frame/time.
/// </summary>
public class VideoOverlay : BaseEntity
{
    public int ClipId { get; set; }
    public VideoClip? Clip { get; set; }

    /// <summary>Video timestamp in seconds where this overlay was drawn.</summary>
    public decimal FrameTimestamp { get; set; }

    /// <summary>Serialized canvas objects/paths as JSON.</summary>
    public string JsonCanvasData { get; set; } = string.Empty;
}
