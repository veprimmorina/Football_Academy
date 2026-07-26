using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Application.DTOs;

public record MatchDto(
    int Id,
    string Opponent,
    DateTime KickOff,
    string Location,
    bool IsHome,
    MatchCategory Type,
    string? Competition,
    int AgeGroupId,
    string? AgeGroupName,
    MatchResult Result,
    int? GoalsFor,
    int? GoalsAgainst,
    string? Summary,
    bool IsClosed,
    int? SeasonId,
    string? SeasonName);

public record CreateMatchRequest(
    string Opponent,
    DateTime KickOff,
    string Location,
    bool IsHome,
    MatchCategory Type,
    string? Competition,
    int AgeGroupId,
    int? SeasonId);

public record UpdateMatchResultRequest(
    MatchResult Result,
    int GoalsFor,
    int GoalsAgainst,
    string? Summary);

public record AppearanceEntryDto(
    int PlayerId,
    bool IsStarter,
    bool IsCalledUp,
    PlayerPosition? PositionPlayed,
    int MinutesPlayed,
    int Goals,
    int Assists,
    CardType Card,
    int? CoachRating,
    string? Notes);

public record SaveLineupRequest(int MatchId, List<AppearanceEntryDto> Appearances, bool SendInvitations = false);

public record MatchAppearanceDto(
    int Id,
    int PlayerId,
    string PlayerName,
    bool IsStarter,
    bool IsCalledUp,
    PlayerPosition? PositionPlayed,
    int MinutesPlayed,
    int Goals,
    int Assists,
    CardType Card,
    int? CoachRating,
    string? Notes);
