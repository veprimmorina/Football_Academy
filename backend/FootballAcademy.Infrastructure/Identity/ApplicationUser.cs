using Microsoft.AspNetCore.Identity;

namespace FootballAcademy.Infrastructure.Identity;

/// <summary>
/// Application user backed by ASP.NET Identity. Roles (Admin / Trainer /
/// Parent / Player) are assigned through Identity role management (feature 16).
/// </summary>
public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string? PhotoUrl { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
