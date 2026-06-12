namespace FootballAcademy.Application.DTOs;

public record RegisterRequest(string Email, string Password, string FullName, string? Phone);

public record LoginRequest(string Email, string Password);

public record AuthResponse(
    string Token,
    string UserId,
    string Email,
    string FullName,
    IReadOnlyList<string> Roles,
    string? PhotoUrl);

public record UserDto(
    string Id,
    string Email,
    string FullName,
    string? Phone,
    IReadOnlyList<string> Roles,
    bool IsActive,
    string? PhotoUrl);
