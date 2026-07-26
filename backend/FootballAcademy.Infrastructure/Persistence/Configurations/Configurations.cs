using FootballAcademy.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FootballAcademy.Infrastructure.Persistence.Configurations;

// Players ------------------------------------------------------------------

public class PlayerConfiguration : IEntityTypeConfiguration<Player>
{
    public void Configure(EntityTypeBuilder<Player> b)
    {
        b.Property(p => p.FirstName).HasMaxLength(80).IsRequired();
        b.Property(p => p.LastName).HasMaxLength(80).IsRequired();
        b.Property(p => p.Nationality).HasMaxLength(60);
        b.Property(p => p.HeightCm).HasPrecision(5, 2);
        b.Property(p => p.WeightKg).HasPrecision(5, 2);
        b.HasIndex(p => new { p.LastName, p.FirstName });

        b.HasOne(p => p.AgeGroup)
            .WithMany(g => g.Players)
            .HasForeignKey(p => p.AgeGroupId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasMany(p => p.History)
            .WithOne(h => h.Player)
            .HasForeignKey(h => h.PlayerId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class AgeGroupConfiguration : IEntityTypeConfiguration<AgeGroup>
{
    public void Configure(EntityTypeBuilder<AgeGroup> b)
    {
        b.Property(g => g.Name).HasMaxLength(40).IsRequired();
        b.HasIndex(g => g.Name).IsUnique();
    }
}

public class PlayerApplicationConfiguration : IEntityTypeConfiguration<PlayerApplication>
{
    public void Configure(EntityTypeBuilder<PlayerApplication> b)
    {
        b.Property(a => a.ChildFirstName).HasMaxLength(80).IsRequired();
        b.Property(a => a.ChildLastName).HasMaxLength(80).IsRequired();
        b.Property(a => a.ParentFullName).HasMaxLength(120).IsRequired();
        b.Property(a => a.ParentEmail).HasMaxLength(160).IsRequired();
        b.Property(a => a.ParentPhone).HasMaxLength(40).IsRequired();
        b.HasIndex(a => a.Status);
    }
}

// Training & attendance ----------------------------------------------------

public class TrainingSessionConfiguration : IEntityTypeConfiguration<TrainingSession>
{
    public void Configure(EntityTypeBuilder<TrainingSession> b)
    {
        b.Property(t => t.Title).HasMaxLength(120).IsRequired();
        b.Property(t => t.Location).HasMaxLength(160).IsRequired();
        b.HasIndex(t => t.StartTime);

        b.HasOne(t => t.AgeGroup)
            .WithMany(g => g.TrainingSessions)
            .HasForeignKey(t => t.AgeGroupId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class AttendanceRecordConfiguration : IEntityTypeConfiguration<AttendanceRecord>
{
    public void Configure(EntityTypeBuilder<AttendanceRecord> b)
    {
        // Cascade from the session; restrict from the player to avoid
        // multiple cascade paths on SQL Server.
        b.HasOne(a => a.TrainingSession)
            .WithMany(t => t.AttendanceRecords)
            .HasForeignKey(a => a.TrainingSessionId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(a => a.Player)
            .WithMany(p => p.AttendanceRecords)
            .HasForeignKey(a => a.PlayerId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(a => new { a.TrainingSessionId, a.PlayerId }).IsUnique();
    }
}

public class TrainingConfirmationConfiguration : IEntityTypeConfiguration<TrainingConfirmation>
{
    public void Configure(EntityTypeBuilder<TrainingConfirmation> b)
    {
        b.HasOne(c => c.TrainingSession)
            .WithMany(t => t.Confirmations)
            .HasForeignKey(c => c.TrainingSessionId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(c => c.Player)
            .WithMany(p => p.TrainingConfirmations)
            .HasForeignKey(c => c.PlayerId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(c => new { c.TrainingSessionId, c.PlayerId }).IsUnique();
    }
}

// Matches ------------------------------------------------------------------

public class MatchConfiguration : IEntityTypeConfiguration<Match>
{
    public void Configure(EntityTypeBuilder<Match> b)
    {
        b.Property(m => m.Opponent).HasMaxLength(120).IsRequired();
        b.Property(m => m.Location).HasMaxLength(160).IsRequired();
        b.HasIndex(m => m.KickOff);

        b.HasOne(m => m.AgeGroup)
            .WithMany(g => g.Matches)
            .HasForeignKey(m => m.AgeGroupId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class MatchAppearanceConfiguration : IEntityTypeConfiguration<MatchAppearance>
{
    public void Configure(EntityTypeBuilder<MatchAppearance> b)
    {
        b.HasOne(a => a.Match)
            .WithMany(m => m.Appearances)
            .HasForeignKey(a => a.MatchId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(a => a.Player)
            .WithMany(p => p.Appearances)
            .HasForeignKey(a => a.PlayerId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasIndex(a => new { a.MatchId, a.PlayerId }).IsUnique();
    }
}

// Evaluations, payments, badges, media -------------------------------------

public class EvaluationConfiguration : IEntityTypeConfiguration<Evaluation>
{
    public void Configure(EntityTypeBuilder<Evaluation> b)
    {
        b.HasOne(e => e.Player)
            .WithMany(p => p.Evaluations)
            .HasForeignKey(e => e.PlayerId)
            .OnDelete(DeleteBehavior.Cascade);
        b.Ignore(e => e.OverallScore);
        b.HasIndex(e => new { e.PlayerId, e.EvaluationDate });
    }
}

public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> b)
    {
        b.Property(p => p.Amount).HasPrecision(10, 2);
        b.Property(p => p.Currency).HasMaxLength(3);
        b.HasOne(p => p.Player)
            .WithMany(pl => pl.Payments)
            .HasForeignKey(p => p.PlayerId)
            .OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(p => new { p.PlayerId, p.PeriodYear, p.PeriodMonth }).IsUnique();
    }
}

public class PlayerBadgeConfiguration : IEntityTypeConfiguration<PlayerBadge>
{
    public void Configure(EntityTypeBuilder<PlayerBadge> b)
    {
        b.HasOne(pb => pb.Badge)
            .WithMany()
            .HasForeignKey(pb => pb.BadgeId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(pb => pb.Player)
            .WithMany(p => p.Badges)
            .HasForeignKey(pb => pb.PlayerId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class BadgeConfiguration : IEntityTypeConfiguration<Badge>
{
    public void Configure(EntityTypeBuilder<Badge> b)
    {
        b.Property(x => x.Name).HasMaxLength(80).IsRequired();
    }
}

// Media folders ------------------------------------------------------------

public class MediaFolderConfiguration : IEntityTypeConfiguration<MediaFolder>
{
    public void Configure(EntityTypeBuilder<MediaFolder> b)
    {
        b.Property(f => f.Name).HasMaxLength(120).IsRequired();

        // Self-referencing hierarchy — no cascade to avoid circular paths on SQL Server.
        b.HasOne(f => f.ParentFolder)
            .WithMany(f => f.SubFolders)
            .HasForeignKey(f => f.ParentFolderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class MediaItemConfiguration : IEntityTypeConfiguration<MediaItem>
{
    public void Configure(EntityTypeBuilder<MediaItem> b)
    {
        b.HasOne(m => m.Folder)
            .WithMany(f => f.Items)
            .HasForeignKey(m => m.FolderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

// Notifications & chat ------------------------------------------------------

public class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> b)
    {
        b.Property(n => n.Title).HasMaxLength(160).IsRequired();
        b.HasIndex(n => new { n.RecipientUserId, n.IsRead });
    }
}

public class PushSubscriptionConfiguration : IEntityTypeConfiguration<PushSubscription>
{
    public void Configure(EntityTypeBuilder<PushSubscription> b)
    {
        b.Property(p => p.UserId).HasMaxLength(450).IsRequired();
        b.Property(p => p.Endpoint).HasMaxLength(1024).IsRequired();
        b.Property(p => p.P256Dh).HasMaxLength(256).IsRequired();
        b.Property(p => p.Auth).HasMaxLength(128).IsRequired();
        b.Property(p => p.UserAgent).HasMaxLength(512);
        b.HasIndex(p => p.Endpoint).IsUnique();
        b.HasIndex(p => p.UserId);
    }
}

public class ChatMessageConfiguration : IEntityTypeConfiguration<ChatMessage>
{
    public void Configure(EntityTypeBuilder<ChatMessage> b)
    {
        b.HasOne(m => m.Conversation)
            .WithMany(c => c.Messages)
            .HasForeignKey(m => m.ConversationId)
            .OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(m => new { m.ConversationId, m.SentAt });
    }
}

public class ConversationParticipantConfiguration : IEntityTypeConfiguration<ConversationParticipant>
{
    public void Configure(EntityTypeBuilder<ConversationParticipant> b)
    {
        b.HasOne(p => p.Conversation)
            .WithMany(c => c.Participants)
            .HasForeignKey(p => p.ConversationId)
            .OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(p => new { p.ConversationId, p.UserId }).IsUnique();
    }
}

public class VideoConfiguration : IEntityTypeConfiguration<Video>
{
    public void Configure(EntityTypeBuilder<Video> b)
    {
        b.Property(v => v.Title).HasMaxLength(160).IsRequired();
        b.Property(v => v.VideoUrl).HasMaxLength(1024).IsRequired();
        b.Property(v => v.Duration).HasPrecision(10, 3);
        b.HasIndex(v => new { v.MatchId, v.CreatedAt });

        b.HasOne(v => v.Match)
            .WithMany()
            .HasForeignKey(v => v.MatchId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public class VideoClipConfiguration : IEntityTypeConfiguration<VideoClip>
{
    public void Configure(EntityTypeBuilder<VideoClip> b)
    {
        b.Property(c => c.TagType).HasMaxLength(40).IsRequired();
        b.Property(c => c.TimestampStart).HasPrecision(10, 3);
        b.Property(c => c.TimestampEnd).HasPrecision(10, 3);
        b.Property(c => c.Notes).HasMaxLength(2000);
        b.HasIndex(c => new { c.VideoId, c.TimestampStart });
        b.HasIndex(c => new { c.PlayerId, c.TagType });

        b.HasOne(c => c.Video)
            .WithMany(v => v.Clips)
            .HasForeignKey(c => c.VideoId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(c => c.Player)
            .WithMany()
            .HasForeignKey(c => c.PlayerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class VideoOverlayConfiguration : IEntityTypeConfiguration<VideoOverlay>
{
    public void Configure(EntityTypeBuilder<VideoOverlay> b)
    {
        b.Property(o => o.FrameTimestamp).HasPrecision(10, 3);
        b.Property(o => o.JsonCanvasData).IsRequired();
        b.HasIndex(o => new { o.ClipId, o.FrameTimestamp });

        b.HasOne(o => o.Clip)
            .WithMany(c => c.Overlays)
            .HasForeignKey(o => o.ClipId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class VideoSessionConfiguration : IEntityTypeConfiguration<VideoSession>
{
    public void Configure(EntityTypeBuilder<VideoSession> b)
    {
        b.Property(s => s.Title).HasMaxLength(160).IsRequired();
        b.Property(s => s.Notes).HasMaxLength(1000);
        b.Property(s => s.RoomId).HasMaxLength(64).IsRequired();
        b.HasIndex(s => s.RoomId).IsUnique();
        b.HasOne(s => s.AgeGroup)
            .WithMany()
            .HasForeignKey(s => s.AgeGroupId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
