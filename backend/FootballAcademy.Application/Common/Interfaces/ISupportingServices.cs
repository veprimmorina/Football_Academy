namespace FootballAcademy.Application.Common.Interfaces;

/// <summary>Sends transactional email (application confirmations, etc.).</summary>
public interface IEmailService
{
    Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default);
}

/// <summary>Issues JWT access tokens for authenticated users.</summary>
public interface IJwtTokenService
{
    string CreateToken(string userId, string email, string fullName, IEnumerable<string> roles);
}

/// <summary>Persists uploaded files (player photos, media, attachments).</summary>
public interface IFileStorageService
{
    Task<string> SaveAsync(Stream content, string fileName, string folder, CancellationToken ct = default);
    Task DeleteAsync(string url, CancellationToken ct = default);
}

/// <summary>Creates and dispatches in-app notifications (feature 8).</summary>
public interface INotificationService
{
    Task NotifyUserAsync(string userId, Domain.Enums.NotificationType type, string title, string message, string? link = null, string? sentBy = null, CancellationToken ct = default);
    Task NotifyAgeGroupAsync(int ageGroupId, Domain.Enums.NotificationType type, string title, string message, string? link = null, string? sentBy = null, CancellationToken ct = default);
}

/// <summary>Dispatches browser push notifications for the current notification fan-out.</summary>
public interface IPushNotificationSender
{
    Task SendAsync(string userId, string title, string message, string? link = null, CancellationToken ct = default);
}
