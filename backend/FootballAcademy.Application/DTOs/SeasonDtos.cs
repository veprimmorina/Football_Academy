namespace FootballAcademy.Application.DTOs;

public record SeasonDto(
    int Id,
    string Name,
    int StartYear,
    int EndYear,
    bool IsActive,
    int MatchCount);

public record CreateSeasonRequest(string Name, int StartYear, int EndYear);
