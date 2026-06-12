using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// An in-app notification delivered to a user (feature 8). Group notifications
/// are fanned out into one row per recipient.
/// </summary>
public class Notification : BaseEntity
{
    public string RecipientUserId { get; set; } = string.Empty;
    public NotificationType Type { get; set; } = NotificationType.General;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? Link { get; set; }          // optional deep link in the app
    public bool IsRead { get; set; }
    public DateTime? ReadAt { get; set; }
    public string? SentByUserId { get; set; }
}
