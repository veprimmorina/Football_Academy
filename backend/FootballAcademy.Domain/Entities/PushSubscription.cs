using FootballAcademy.Domain.Common;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Browser push subscription bound to a specific authenticated user/device.
/// </summary>
public class PushSubscription : BaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public string Endpoint { get; set; } = string.Empty;
    public string P256Dh { get; set; } = string.Empty;
    public string Auth { get; set; } = string.Empty;
    public DateTime? ExpiresAt { get; set; }
    public string? UserAgent { get; set; }
}