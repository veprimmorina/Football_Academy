using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A named folder (album) in the media gallery.
/// Supports unlimited nesting via the self-referencing ParentFolderId.
/// </summary>
public class MediaFolder : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    public int? ParentFolderId { get; set; }
    public MediaFolder? ParentFolder { get; set; }

    public string? CreatedByUserId { get; set; }

    public ICollection<MediaFolder> SubFolders { get; set; } = new List<MediaFolder>();
    public ICollection<MediaItem> Items { get; set; } = new List<MediaItem>();
}
