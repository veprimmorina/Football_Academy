using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A photo or video in the gallery / season archive (feature 13). Can be tied
/// to an age group and/or a specific player.
/// </summary>
public class MediaItem : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public MediaType Type { get; set; } = MediaType.Photo;
    public string Url { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public string? Season { get; set; }

    public int? FolderId { get; set; }
    public MediaFolder? Folder { get; set; }

    public int? AgeGroupId { get; set; }
    public int? PlayerId { get; set; }
    public int? MatchId { get; set; }
    public string? UploadedByUserId { get; set; }
}
