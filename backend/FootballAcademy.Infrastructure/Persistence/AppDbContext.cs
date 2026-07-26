using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System.Reflection;

namespace FootballAcademy.Infrastructure.Persistence;

/// <summary>
/// EF Core context combining ASP.NET Identity tables with the academy domain.
/// Implements <see cref="IApplicationDbContext"/> for the Application layer.
/// </summary>
public class AppDbContext : IdentityDbContext<ApplicationUser>, IApplicationDbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Season> Seasons => Set<Season>();
    public DbSet<AgeGroup> AgeGroups => Set<AgeGroup>();
    public DbSet<Player> Players => Set<Player>();
    public DbSet<PlayerHistory> PlayerHistories => Set<PlayerHistory>();
    public DbSet<PlayerApplication> PlayerApplications => Set<PlayerApplication>();
    public DbSet<TrainingSession> TrainingSessions => Set<TrainingSession>();
    public DbSet<TrainingConfirmation> TrainingConfirmations => Set<TrainingConfirmation>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<Match> Matches => Set<Match>();
    public DbSet<MatchAppearance> MatchAppearances => Set<MatchAppearance>();
    public DbSet<Evaluation> Evaluations => Set<Evaluation>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<PushSubscription> PushSubscriptions => Set<PushSubscription>();
    public DbSet<CalendarEvent> CalendarEvents => Set<CalendarEvent>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<ConversationParticipant> ConversationParticipants => Set<ConversationParticipant>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();
    public DbSet<Badge> Badges => Set<Badge>();
    public DbSet<PlayerBadge> PlayerBadges => Set<PlayerBadge>();
    public DbSet<MediaFolder> MediaFolders => Set<MediaFolder>();
    public DbSet<MediaItem> MediaItems => Set<MediaItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<VideoSession> VideoSessions => Set<VideoSession>();
    public DbSet<Video> Videos => Set<Video>();
    public DbSet<VideoClip> VideoClips => Set<VideoClip>();
    public DbSet<VideoOverlay> VideoOverlays => Set<VideoOverlay>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Modified)
                entry.Entity.UpdatedAt = DateTime.UtcNow;
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}
