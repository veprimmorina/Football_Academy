using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using FootballAcademy.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FootballAcademy.Infrastructure.Persistence;

/// <summary>Applies migrations and seeds baseline data on startup.</summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;

        var context = sp.GetRequiredService<AppDbContext>();
        await context.Database.MigrateAsync();

        var roleManager = sp.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = sp.GetRequiredService<UserManager<ApplicationUser>>();

        // Roles
        foreach (var role in Roles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        // Default admin
        const string adminEmail = "admin@kfmalisheva.com";
        if (await userManager.FindByEmailAsync(adminEmail) is null)
        {
            var admin = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "Administrator",
                EmailConfirmed = true,
                IsActive = true
            };
            await userManager.CreateAsync(admin, "Admin#2026");
            await userManager.AddToRoleAsync(admin, Roles.Admin);
        }

        // Age groups
        if (!await context.AgeGroups.AnyAsync())
        {
            var currentYear = 2026;
            var groups = new[]
            {
                new AgeGroup { Name = "U-9",  MinBirthYear = currentYear - 9,  MaxBirthYear = currentYear - 8 },
                new AgeGroup { Name = "U-11", MinBirthYear = currentYear - 11, MaxBirthYear = currentYear - 10 },
                new AgeGroup { Name = "U-13", MinBirthYear = currentYear - 13, MaxBirthYear = currentYear - 12 },
                new AgeGroup { Name = "U-15", MinBirthYear = currentYear - 15, MaxBirthYear = currentYear - 14 },
                new AgeGroup { Name = "U-17", MinBirthYear = currentYear - 17, MaxBirthYear = currentYear - 16 },
                new AgeGroup { Name = "U-19", MinBirthYear = currentYear - 19, MaxBirthYear = currentYear - 18 },
            };
            context.AgeGroups.AddRange(groups);
            await context.SaveChangesAsync();
        }

        // Badges (feature 12)
        if (!await context.Badges.AnyAsync())
        {
            context.Badges.AddRange(
                new Badge { Type = BadgeType.BestPlayer,     Name = "Lojtari më i Mirë",   IconClass = "fa-medal",        ColorHex = "#FFD700" },
                new Badge { Type = BadgeType.MostImproved,   Name = "Më i Përmirësuari",   IconClass = "fa-arrow-trend-up", ColorHex = "#1E88E5" },
                new Badge { Type = BadgeType.TopScorer,      Name = "Top Skorer",          IconClass = "fa-futbol",       ColorHex = "#E53935" },
                new Badge { Type = BadgeType.BestAttendance, Name = "Pjesëmarrja më e Mirë", IconClass = "fa-calendar-check", ColorHex = "#43A047" },
                new Badge { Type = BadgeType.FairPlay,       Name = "Fair Play",           IconClass = "fa-handshake",    ColorHex = "#8E24AA" },
                new Badge { Type = BadgeType.RisingStar,     Name = "Ylli në Ngjitje",     IconClass = "fa-star",         ColorHex = "#FB8C00" },
                new Badge { Type = BadgeType.Captain,        Name = "Kapiten",             IconClass = "fa-shield-halved", ColorHex = "#3949AB" }
            );
            await context.SaveChangesAsync();
        }
    }
}
