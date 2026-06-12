namespace FootballAcademy.Application.Common.Constants;

/// <summary>Canonical role names used across the system (feature 16).</summary>
public static class Roles
{
    public const string Admin = "Admin";
    public const string Trainer = "Trainer";
    public const string Parent = "Parent";
    public const string Player = "Player";

    public static readonly string[] All = { Admin, Trainer, Parent, Player };
}
