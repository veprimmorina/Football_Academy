using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;

namespace FootballAcademy.Application.Common.Mapping;

/// <summary>Hand-written entity → DTO projections (no AutoMapper dependency).</summary>
public static class MappingExtensions
{
    public static int AgeFrom(DateTime dob)
    {
        var today = DateTime.UtcNow.Date;
        var age = today.Year - dob.Year;
        if (dob.Date > today.AddYears(-age)) age--;
        return age;
    }

    public static PlayerDto ToDto(this Player p, string? photoOverride = null) => new(
        p.Id, p.FirstName, p.LastName, p.DateOfBirth, AgeFrom(p.DateOfBirth),
        p.Position, p.DominantFoot,
        !string.IsNullOrEmpty(p.PhotoUrl) ? p.PhotoUrl : photoOverride,
        p.Status, p.JerseyNumber,
        p.Nationality, p.AgeGroupId, p.AgeGroup?.Name, p.ParentUserId, p.UserId, p.JoinDate);

    public static PlayerListItemDto ToListItem(this Player p, string? photoOverride = null) => new(
        p.Id, p.FullName, AgeFrom(p.DateOfBirth), p.Position,
        !string.IsNullOrEmpty(p.PhotoUrl) ? p.PhotoUrl : photoOverride,
        p.Status, p.JerseyNumber, p.AgeGroup?.Name);

    public static ApplicationDto ToDto(this PlayerApplication a) => new(
        a.Id, a.ChildFirstName, a.ChildLastName, a.ChildDateOfBirth, AgeFrom(a.ChildDateOfBirth),
        a.PreferredPosition, a.DominantFoot, a.PreviousClub, a.ParentFullName, a.ParentEmail,
        a.ParentPhone, a.Address, a.City, a.Message, a.Status, a.ReviewNotes, a.ReviewedAt,
        a.SuggestedAgeGroupId, a.CreatedPlayerId, a.CreatedAt);

    public static TrainingSessionDto ToDto(this TrainingSession t, int confirmed = 0, int declined = 0) => new(
        t.Id, t.Title, t.Description, t.StartTime, t.EndTime, t.Location, t.Focus,
        t.AgeGroupId, t.AgeGroup?.Name, t.TrainerUserId, t.IsCancelled, t.IsClosed, confirmed, declined,
        t.TrainerNotes);

    public static MatchDto ToDto(this Match m) => new(
        m.Id, m.Opponent, m.KickOff, m.Location, m.IsHome, m.Type, m.Competition,
        m.AgeGroupId, m.AgeGroup?.Name, m.Result, m.GoalsFor, m.GoalsAgainst, m.Summary, m.IsClosed,
        m.SeasonId, m.Season?.Name);

    public static EvaluationDto ToDto(this Evaluation e, string playerName) => new(
        e.Id, e.PlayerId, playerName, e.TrainerUserId, e.Context, e.Technique,
        e.Physical, e.Discipline, e.Mentality, e.OverallScore, e.Comments, e.EvaluationDate);

    public static NotificationDto ToDto(this Notification n) => new(
        n.Id, n.Type, n.Title, n.Message, n.Link, n.IsRead, n.CreatedAt);

    public static CalendarEventDto ToDto(this CalendarEvent c) => new(
        c.Id, c.Title, c.Description, c.Type, c.StartTime, c.EndTime, c.Location, c.AllDay, c.AgeGroupId);

    public static PaymentDto ToDto(this Payment p, string playerName) => new(
        p.Id, p.PlayerId, playerName, p.Amount, p.Currency, p.PeriodYear, p.PeriodMonth,
        p.Status, p.DueDate, p.PaidAt, p.Method, p.Notes);

    public static MediaItemDto ToDto(this MediaItem m) => new(
        m.Id, m.Title, m.Description, m.Type, m.Url, m.ThumbnailUrl, m.Season,
        m.AgeGroupId, m.PlayerId, m.FolderId, m.Folder?.Name, m.CreatedAt);
}
