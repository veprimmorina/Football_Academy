using FootballAcademy.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace FootballAcademy.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<SeasonService>();
        services.AddScoped<AgeGroupService>();
        services.AddScoped<PlayerService>();
        services.AddScoped<ApplicationService>();
        services.AddScoped<TrainingService>();
        services.AddScoped<AttendanceService>();
        services.AddScoped<MatchService>();
        services.AddScoped<EvaluationService>();
        services.AddScoped<NotificationQueryService>();
        services.AddScoped<PushSubscriptionService>();
        services.AddScoped<CalendarService>();
        services.AddScoped<ChatService>();
        services.AddScoped<BadgeService>();
        services.AddScoped<MediaService>();
        services.AddScoped<PaymentService>();
        services.AddScoped<DashboardService>();
        services.AddScoped<VideoSessionService>();
        services.AddScoped<VideoAnalysisService>();
        return services;
    }
}
