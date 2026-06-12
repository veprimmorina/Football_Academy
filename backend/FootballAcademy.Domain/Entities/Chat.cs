using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A chat thread (feature 10). Direct (parent ↔ trainer), a team group, or a
/// one-way official announcement channel.
/// </summary>
public class Conversation : BaseEntity
{
    public string? Title { get; set; }
    public ConversationType Type { get; set; } = ConversationType.Direct;
    public int? AgeGroupId { get; set; }   // for team group chats
    public string? CreatedByUserId { get; set; }

    public ICollection<ConversationParticipant> Participants { get; set; } = new List<ConversationParticipant>();
    public ICollection<ChatMessage> Messages { get; set; } = new List<ChatMessage>();
}

public class ConversationParticipant : BaseEntity
{
    public int ConversationId { get; set; }
    public Conversation? Conversation { get; set; }
    public string UserId { get; set; } = string.Empty;
    public DateTime? LastReadAt { get; set; }
    public bool IsAdmin { get; set; }
}

public class ChatMessage : BaseEntity
{
    public int ConversationId { get; set; }
    public Conversation? Conversation { get; set; }
    public string SenderUserId { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public string? AttachmentUrl { get; set; }
    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}
