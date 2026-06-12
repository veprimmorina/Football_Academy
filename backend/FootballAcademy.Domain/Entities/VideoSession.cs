using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>A scheduled video-conference session for an age group (feature: virtual meetings).</summary>
public class VideoSession : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string? Notes { get; set; }

    public int AgeGroupId { get; set; }
    public AgeGroup? AgeGroup { get; set; }

    public DateTime ScheduledAt { get; set; }

    /// <summary>Unique Jitsi room identifier — used to build the meet URL.</summary>
    public string RoomId { get; set; } = string.Empty;

    public VideoSessionStatus Status { get; set; } = VideoSessionStatus.Scheduled;

    public string? CreatedByUserId { get; set; }
}
