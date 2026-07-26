using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Application.DTOs;

public record PlayerDto(
    int Id,
    string FirstName,
    string LastName,
    DateTime DateOfBirth,
    int Age,
    PlayerPosition Position,
    DominantFoot DominantFoot,
    string? PhotoUrl,
    PlayerStatus Status,
    int? JerseyNumber,
    string? Nationality,
    int AgeGroupId,
    string? AgeGroupName,
    string? ParentUserId,
    string? UserId,
    DateTime JoinDate);

public record PlayerListItemDto(
    int Id,
    string FullName,
    int Age,
    PlayerPosition Position,
    string? PhotoUrl,
    PlayerStatus Status,
    int? JerseyNumber,
    string? AgeGroupName);

public record CreatePlayerRequest(
    string FirstName,
    string LastName,
    DateTime DateOfBirth,
    PlayerPosition Position,
    DominantFoot DominantFoot,
    int AgeGroupId,
    int? JerseyNumber,
    string? Nationality,
    string? ParentUserId);

public record UpdatePlayerRequest(
    string FirstName,
    string LastName,
    DateTime DateOfBirth,
    PlayerPosition Position,
    DominantFoot DominantFoot,
    PlayerStatus Status,
    int AgeGroupId,
    int? JerseyNumber,
    string? Nationality,
    decimal? HeightCm,
    decimal? WeightKg,
    string? Notes);

public record TransferPlayerRequest(int ToAgeGroupId, string? Reason);

public record PlayerHistoryDto(
    int Id,
    string EventType,
    string Description,
    DateTime EventDate);

/// <summary>Aggregated career stats for a player (feature 6).</summary>
public record PlayerStatsDto(
    int PlayerId,
    string FullName,
    int Appearances,
    int Goals,
    int Assists,
    int TotalMinutes,
    int YellowCards,
    int RedCards,
    double AverageRating,
    int TotalTrainings,
    int PresentTrainings,
    double AttendancePercentage,
    double AverageEvaluation);

public record AgeGroupDto(
    int Id,
    string Name,
    int? MinBirthYear,
    int? MaxBirthYear,
    string? Description,
    string? HeadCoachUserId,
    int PlayerCount);

public record CreateAgeGroupRequest(string Name, int? MinBirthYear, int? MaxBirthYear, string? Description, string? HeadCoachUserId);
