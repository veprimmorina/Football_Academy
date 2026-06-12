using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Application.DTOs;

public record VideoSessionDto(
    int Id,
    string Title,
    string? Notes,
    int AgeGroupId,
    string? AgeGroupName,
    DateTime ScheduledAt,
    string RoomId,
    string JoinUrl,
    VideoSessionStatus Status,
    string? CreatedByUserId,
    string? CreatedByName);

public record CreateVideoSessionRequest(
    string Title,
    int AgeGroupId,
    DateTime ScheduledAt,
    string? Notes);
