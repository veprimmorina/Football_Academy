using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A standalone calendar entry such as a tournament or special event (feature
/// 9). Training sessions and matches also surface on the calendar but live in
/// their own tables.
/// </summary>
public class CalendarEvent : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public CalendarEventType Type { get; set; } = CalendarEventType.Special;
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public string? Location { get; set; }
    public bool AllDay { get; set; }

    public int? AgeGroupId { get; set; }   // null = whole academy
    public string? CreatedByUserId { get; set; }
}
