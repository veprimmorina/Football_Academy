using FootballAcademy.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Common.Interfaces;

/// <summary>
/// Abstraction over the EF Core context so application services depend on the
/// Application layer rather than Infrastructure.
/// </summary>
public interface IApplicationDbContext
{
    DbSet<Season> Seasons { get; }
    DbSet<AgeGroup> AgeGroups { get; }
    DbSet<Player> Players { get; }
    DbSet<PlayerHistory> PlayerHistories { get; }
    DbSet<PlayerApplication> PlayerApplications { get; }
    DbSet<TrainingSession> TrainingSessions { get; }
    DbSet<TrainingConfirmation> TrainingConfirmations { get; }
    DbSet<AttendanceRecord> AttendanceRecords { get; }
    DbSet<Match> Matches { get; }
    DbSet<MatchAppearance> MatchAppearances { get; }
    DbSet<Evaluation> Evaluations { get; }
    DbSet<Notification> Notifications { get; }
    DbSet<PushSubscription> PushSubscriptions { get; }
    DbSet<CalendarEvent> CalendarEvents { get; }
    DbSet<Conversation> Conversations { get; }
    DbSet<ConversationParticipant> ConversationParticipants { get; }
    DbSet<ChatMessage> ChatMessages { get; }
    DbSet<Badge> Badges { get; }
    DbSet<PlayerBadge> PlayerBadges { get; }
    DbSet<MediaFolder> MediaFolders { get; }
    DbSet<MediaItem> MediaItems { get; }
    DbSet<Payment> Payments { get; }
    DbSet<VideoSession> VideoSessions { get; }
    DbSet<Video> Videos { get; }
    DbSet<VideoClip> VideoClips { get; }
    DbSet<VideoOverlay> VideoOverlays { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
