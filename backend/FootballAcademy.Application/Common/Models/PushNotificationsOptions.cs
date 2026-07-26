namespace FootballAcademy.Application.Common.Models;

public class PushNotificationsOptions
{
    public const string SectionName = "PushNotifications";

    public bool Enabled { get; set; } = true;
    public string Subject { get; set; } = string.Empty;
    public string PublicKey { get; set; } = string.Empty;
    public string PrivateKey { get; set; } = string.Empty;
}