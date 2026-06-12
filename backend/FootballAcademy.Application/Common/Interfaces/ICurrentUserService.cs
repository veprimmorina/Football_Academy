namespace FootballAcademy.Application.Common.Interfaces;

/// <summary>Information about the user making the current request.</summary>
public interface ICurrentUserService
{
    string? UserId { get; }
    string? Email { get; }
    bool IsAuthenticated { get; }
    bool IsInRole(string role);
    IReadOnlyList<string> Roles { get; }
}
