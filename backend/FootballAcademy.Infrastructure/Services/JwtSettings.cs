namespace FootballAcademy.Infrastructure.Services;

public class JwtSettings
{
    public const string SectionName = "Jwt";
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "FootballAcademy";
    public string Audience { get; set; } = "FootballAcademyClient";
    public int ExpiryMinutes { get; set; } = 480;
}
