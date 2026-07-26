using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Application.DTOs;

// ---- Evaluations (feature 7) ----

public record EvaluationDto(
    int Id,
    int PlayerId,
    string PlayerName,
    string TrainerUserId,
    EvaluationContext Context,
    int Technique,
    int Physical,
    int Discipline,
    int Mentality,
    double OverallScore,
    string? Comments,
    DateTime EvaluationDate);

public record CreateEvaluationRequest(
    int PlayerId,
    EvaluationContext Context,
    int? TrainingSessionId,
    int? MatchId,
    int Technique,
    int Physical,
    int Discipline,
    int Mentality,
    string? Comments);

// ---- Notifications (feature 8) ----

public record NotificationDto(
    int Id,
    NotificationType Type,
    string Title,
    string Message,
    string? Link,
    bool IsRead,
    DateTime CreatedAt);

public record SendNotificationRequest(
    NotificationType Type,
    string Title,
    string Message,
    string? Link,
    string? RecipientUserId,
    int? AgeGroupId);

public record PushSubscriptionRequest(
    string Endpoint,
    string P256dh,
    string Auth,
    DateTime? ExpiresAt,
    string? UserAgent);

public record PushPublicKeyDto(string PublicKey);

// ---- Calendar (feature 9) ----

public record CalendarEventDto(
    int Id,
    string Title,
    string? Description,
    CalendarEventType Type,
    DateTime StartTime,
    DateTime? EndTime,
    string? Location,
    bool AllDay,
    int? AgeGroupId);

public record CreateCalendarEventRequest(
    string Title,
    string? Description,
    CalendarEventType Type,
    DateTime StartTime,
    DateTime? EndTime,
    string? Location,
    bool AllDay,
    int? AgeGroupId);

// ---- Chat (feature 10) ----

public record ConversationDto(
    int Id,
    string? Title,
    ConversationType Type,
    int? AgeGroupId,
    IReadOnlyList<string> ParticipantUserIds,
    string? LastMessage,
    DateTime? LastMessageAt,
    int UnreadCount,
    string? OtherParticipantName,      // filled for Direct conversations
    string? OtherParticipantPhotoUrl); // filled for Direct conversations

public record StartConversationRequest(ConversationType Type, string? Title, int? AgeGroupId, List<string> ParticipantUserIds);

public record SendMessageRequest(int ConversationId, string Body, string? AttachmentUrl);

public record ChatMessageDto(
    int Id,
    int ConversationId,
    string SenderUserId,
    string SenderName,
    string SenderTitle,    // p.sh. "Trajner — U-13", "Prind", "Administrator"
    string? SenderPhotoUrl,
    string Body,
    string? AttachmentUrl,
    DateTime SentAt);

// ---- Badges (feature 12) ----

public record BadgeDto(int Id, BadgeType Type, string Name, string? Description, string? IconClass, string? ColorHex);

public record PlayerBadgeDto(
    int Id,
    int BadgeId,
    string BadgeName,
    string? IconClass,
    string? ColorHex,
    int PlayerId,
    string PlayerName,
    DateTime AwardedAt,
    string? Reason,
    string? Season);

public record AwardBadgeRequest(int BadgeId, int PlayerId, string? Reason, string? Season);

// ---- Media (feature 13) ----

public record MediaFolderDto(
    int Id,
    string Name,
    string? Description,
    int? ParentFolderId,
    string? ParentFolderName,
    int SubFolderCount,
    int ItemCount,
    DateTime CreatedAt);

public record CreateFolderRequest(string Name, string? Description, int? ParentFolderId);

public record MediaItemDto(
    int Id,
    string Title,
    string? Description,
    MediaType Type,
    string Url,
    string? ThumbnailUrl,
    string? Season,
    int? AgeGroupId,
    int? PlayerId,
    int? FolderId,
    string? FolderName,
    DateTime CreatedAt);

public record CreateMediaRequest(
    string Title,
    string? Description,
    MediaType Type,
    string Url,
    string? ThumbnailUrl,
    string? Season,
    int? AgeGroupId,
    int? PlayerId,
    int? MatchId,
    int? FolderId);

// ---- Payments (feature 14) ----

public record PaymentDto(
    int Id,
    int PlayerId,
    string PlayerName,
    decimal Amount,
    string Currency,
    int PeriodYear,
    int PeriodMonth,
    PaymentStatus Status,
    DateTime DueDate,
    DateTime? PaidAt,
    string? Method,
    string? Notes);

public record CreatePaymentRequest(
    int PlayerId,
    decimal Amount,
    string Currency,
    int PeriodYear,
    int PeriodMonth,
    DateTime DueDate,
    string? Notes = null);

public record MarkPaymentPaidRequest(string? Method, string? Reference, DateTime? PaidAt);

// ---- Admin dashboard (feature 15) ----

public record RecentMatchDto(
    int Id,
    string Opponent,
    DateTime KickOff,
    bool IsHome,
    MatchResult Result,
    int? GoalsFor,
    int? GoalsAgainst,
    string? AgeGroupName);

public record RecentPlayerDto(
    int Id,
    string FullName,
    string? PhotoUrl,
    PlayerPosition Position,
    string? AgeGroupName,
    DateTime JoinDate);

public record PositionCountDto(string Position, int Count);

public record DashboardStatsDto(
    int TotalPlayers,
    int ActivePlayers,
    int InactivePlayers,
    int TotalAgeGroups,
    int PendingApplications,
    int UpcomingTrainings,
    int UpcomingMatches,
    double AverageAttendance,
    decimal OutstandingPayments,
    int UnreadNotifications);

public record AgeGroupStatsDto(
    int AgeGroupId,
    string AgeGroupName,
    int PlayerCount,
    double AverageAttendance,
    int TotalGoals,
    int MatchesPlayed);
