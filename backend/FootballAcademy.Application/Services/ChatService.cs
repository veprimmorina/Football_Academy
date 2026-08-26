using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>Messaging between parents, trainers and the club (feature 10).</summary>
public class ChatService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;
    private readonly IIdentityService _identity;

    public ChatService(IApplicationDbContext db, INotificationService notifications, IIdentityService identity)
    {
        _db            = db;
        _notifications = notifications;
        _identity      = identity;
    }

    public async Task<List<ConversationDto>> GetForUserAsync(
     string userId,
     CancellationToken ct = default)
    {
        var roleList = (await _identity.GetUserAsync(userId))?.Roles ?? Array.Empty<string>();

        var relevantAgeGroupIds = new List<int>();

        if (roleList.Contains("Trainer"))
        {
            relevantAgeGroupIds = await _db.AgeGroups
                .Where(g => g.HeadCoachUserId == userId)
                .Select(g => g.Id)
                .ToListAsync(ct);
        }
        else if (roleList.Contains("Parent") || roleList.Contains("Player"))
        {
            relevantAgeGroupIds = await _db.Players
                .Where(p => (p.ParentUserId == userId || p.UserId == userId)
                            && p.Status == PlayerStatus.Active)
                .Select(p => p.AgeGroupId)
                .Distinct()
                .ToListAsync(ct);
        }


        foreach (var ageGroupId in relevantAgeGroupIds)
            await EnsureAgeGroupConversationAsync(ageGroupId, ct);


        var convoIds = await _db.ConversationParticipants
            .Where(p => p.UserId == userId)
            .Select(p => p.ConversationId)
            .ToListAsync(ct);


        var convos = await _db.Conversations
            .Where(c => convoIds.Contains(c.Id))
            .Include(c => c.Participants)
            .Include(c => c.Messages)
            .ToListAsync(ct);


        var result = new List<ConversationDto>();


        foreach (var c in convos)
        {
            var last = c.Messages
                .OrderByDescending(m => m.SentAt)
                .FirstOrDefault();


            var me = c.Participants
                .FirstOrDefault(p => p.UserId == userId);


            var unread = c.Messages.Count(m =>
                m.SenderUserId != userId &&
                (me?.LastReadAt == null || m.SentAt > me.LastReadAt));


            string? otherName = null;
            string? otherPhoto = null;


            if (c.Type == ConversationType.Direct)
            {
                var otherId = c.Participants
                    .FirstOrDefault(p => p.UserId != userId)?
                    .UserId;


                if (otherId is not null)
                {
                    var other = await _identity.GetUserAsync(otherId);


                    otherName = other?.FullName;
                    otherPhoto = other?.PhotoUrl;


                    // Nëse është lojtar, merr fotografinë nga tabela Players
                    var player = await _db.Players
                        .FirstOrDefaultAsync(p => p.UserId == otherId, ct);


                    if (player != null &&
                        !string.IsNullOrEmpty(player.PhotoUrl))
                    {
                        otherPhoto = player.PhotoUrl;
                    }
                }
            }


            result.Add(new ConversationDto(
                c.Id,
                c.Title,
                c.Type,
                c.AgeGroupId,
                c.Participants.Select(p => p.UserId).ToList(),
                last?.Body,
                last?.SentAt,
                unread,
                otherName,
                otherPhoto
            ));
        }


        return result
            .OrderByDescending(c => c.LastMessageAt)
            .ToList();
    }

    private async Task EnsureAgeGroupConversationAsync(int ageGroupId, CancellationToken ct)
    {
        var ageGroup = await _db.AgeGroups.FirstOrDefaultAsync(g => g.Id == ageGroupId, ct);
        if (ageGroup is null) return;

        var conversation = await _db.Conversations
            .Include(c => c.Participants)
            .FirstOrDefaultAsync(c => c.AgeGroupId == ageGroupId && c.Type == ConversationType.Group, ct);

        if (conversation is null)
        {
            conversation = new Conversation
            {
                Title = $"Grupi - {ageGroup.Name}",
                Type = ConversationType.Group,
                AgeGroupId = ageGroupId,
                CreatedByUserId = ageGroup.HeadCoachUserId
            };
            _db.Conversations.Add(conversation);
        }
        else
        {
            conversation.Title = $"Grupi - {ageGroup.Name}";
        }

        var participantIds = await _db.Players
            .Where(p => p.AgeGroupId == ageGroupId && p.Status == PlayerStatus.Active)
            .Select(p => p.ParentUserId ?? p.UserId)
            .Where(id => id != null)
            .Select(id => id!)
            .Distinct()
            .ToListAsync(ct);

        if (!string.IsNullOrWhiteSpace(ageGroup.HeadCoachUserId))
            participantIds.Add(ageGroup.HeadCoachUserId);

        var existing = conversation.Participants.Select(p => p.UserId).ToHashSet();
        foreach (var userId in participantIds.Distinct().Where(id => !existing.Contains(id)))
        {
            conversation.Participants.Add(new ConversationParticipant
            {
                UserId = userId,
                IsAdmin = userId == ageGroup.HeadCoachUserId
            });
        }

        await _db.SaveChangesAsync(ct);
    }

    public async Task<ConversationDto> StartAsync(
    StartConversationRequest req,
    string creatorUserId,
    CancellationToken ct = default)
    {
        var participantIds = req.ParticipantUserIds
            .Append(creatorUserId)
            .Distinct()
            .ToList();


        if (req.Type == ConversationType.Direct && participantIds.Count == 2)
        {
            var existing = await _db.Conversations
                .Include(c => c.Participants)
                .FirstOrDefaultAsync(c =>
                    c.Type == ConversationType.Direct &&
                    c.Participants.Count == 2 &&
                    c.Participants.All(p => participantIds.Contains(p.UserId)),
                    ct);


            if (existing != null)
            {
                var last = await _db.ChatMessages
                    .Where(m => m.ConversationId == existing.Id)
                    .OrderByDescending(m => m.SentAt)
                    .FirstOrDefaultAsync(ct);


                return new ConversationDto(
                    existing.Id,
                    existing.Title,
                    existing.Type,
                    existing.AgeGroupId,
                    existing.Participants.Select(p => p.UserId).ToList(),
                    last?.Body,
                    last?.SentAt,
                    0,
                    null,
                    null
                );
            }
        }


        var convo = new Conversation
        {
            Title = req.Title,
            Type = req.Type,
            AgeGroupId = req.AgeGroupId,
            CreatedByUserId = creatorUserId
        };


        foreach (var uid in participantIds)
        {
            convo.Participants.Add(new ConversationParticipant
            {
                UserId = uid,
                IsAdmin = uid == creatorUserId
            });
        }


        _db.Conversations.Add(convo);

        await _db.SaveChangesAsync(ct);


        return new ConversationDto(
            convo.Id,
            convo.Title,
            convo.Type,
            convo.AgeGroupId,
            convo.Participants.Select(p => p.UserId).ToList(),
            null,
            null,
            0,
            null,
            null
        );
    }

    public async Task<List<ChatMessageDto>> GetMessagesAsync(int conversationId, string userId, CancellationToken ct = default)
    {
        var isParticipant = await _db.ConversationParticipants
            .AnyAsync(p => p.ConversationId == conversationId && p.UserId == userId, ct);
        if (!isParticipant) return new List<ChatMessageDto>();

        // Mark as read.
        var me = await _db.ConversationParticipants
            .FirstOrDefaultAsync(p => p.ConversationId == conversationId && p.UserId == userId, ct);
        if (me is not null) { me.LastReadAt = DateTime.UtcNow; await _db.SaveChangesAsync(ct); }

        var messages = await _db.ChatMessages
            .Where(m => m.ConversationId == conversationId)
            .OrderBy(m => m.SentAt)
            .ToListAsync(ct);

        // Batch-lookup: emri + titulli për çdo dërgues unik.
        var senderIds = messages.Select(m => m.SenderUserId).Distinct().ToList();
        var senderInfo = new Dictionary<string, (string Name, string Title, string? PhotoUrl)>();

        foreach (var id in senderIds)
        {
            var u = await _identity.GetUserAsync(id);

            var name = u?.FullName ?? "Përdorues";

            var title = await BuildTitleAsync(
                id,
                u?.Roles ?? Array.Empty<string>(),
                ct
            );


            string? photoUrl = u?.PhotoUrl;


            var player = await _db.Players
                .FirstOrDefaultAsync(p => p.UserId == id, ct);


            if (player != null && !string.IsNullOrEmpty(player.PhotoUrl))
            {
                photoUrl = player.PhotoUrl;
            }


            senderInfo[id] = (
                name,
                title,
                photoUrl
            );
        }

        return messages.Select(m =>
        {
            senderInfo.TryGetValue(m.SenderUserId, out var info);
            return new ChatMessageDto(m.Id, m.ConversationId, m.SenderUserId,
                info.Item1 ?? "Përdorues",
                info.Item2 ?? "",
                info.PhotoUrl,
                m.Body, m.AttachmentUrl, m.SentAt);
        }).ToList();
    }

    /// <summary>
    /// Ndërton titullin e dërguesit: "Trajner — U-13", "Administrator", "Prind", "Lojtar".
    /// </summary>
    private async Task<string> BuildTitleAsync(string userId, IEnumerable<string> roles, CancellationToken ct)
    {
        var roleList = roles.ToList();

        if (roleList.Contains("Admin"))
            return "Administrator";

        if (roleList.Contains("Trainer"))
        {
            // Gjej grupmoshën e caktuar.
            var group = await _db.AgeGroups
                .Where(g => g.HeadCoachUserId == userId)
                .Select(g => g.Name)
                .FirstOrDefaultAsync(ct);

            return group is not null ? $"Trajner — {group}" : "Trajner";
        }

        if (roleList.Contains("Parent"))
        {
            var childName = await _db.Players
                .Where(p => p.ParentUserId == userId && p.Status == PlayerStatus.Active)
                .OrderBy(p => p.JoinDate)
                .Select(p => p.FirstName + " " + p.LastName)
                .FirstOrDefaultAsync(ct);

            return childName is not null ? $"Prindi i {childName}" : "Prind";
        }
        if (roleList.Contains("Player")) return "Lojtar";

        return "";
    }

    /// <summary>
    /// Gjen ose krijon bisedën direkte prind ↔ trajner i grupmoshës.
    /// Nëse prindi ka disa fëmijë në grupmosha të ndryshme, përdoret grupmoshja
    /// e fëmijës të parë aktiv. Trajneri gjendet nga AgeGroup.HeadCoachUserId.
    /// </summary>
    public async Task<ConversationDto?> GetOrCreateWithTrainerAsync(string parentUserId, CancellationToken ct = default)
    {
        // Gjej grupmoshën e fëmijës aktiv.
        var child = await _db.Players
            .Include(p => p.AgeGroup)
            .Where(p => (p.ParentUserId == parentUserId || p.UserId == parentUserId)
                        && p.Status == Domain.Enums.PlayerStatus.Active)
            .OrderBy(p => p.AgeGroupId)
            .FirstOrDefaultAsync(ct);

        if (child?.AgeGroup?.HeadCoachUserId is null) return null;

        var trainerUserId = child.AgeGroup.HeadCoachUserId;
        var ageGroupId    = child.AgeGroupId;
        var groupName     = child.AgeGroup.Name;

        // Kontrollo nëse ekziston tashmë bisedë direkte prind ↔ trajner.
        var existingConvoId = await _db.ConversationParticipants
            .Where(p => p.UserId == parentUserId)
            .Select(p => p.ConversationId)
            .Intersect(
                _db.ConversationParticipants
                    .Where(p => p.UserId == trainerUserId)
                    .Select(p => p.ConversationId)
            )
            .FirstOrDefaultAsync(ct);

        if (existingConvoId != 0)
        {
            var existing = await _db.Conversations
                .Include(c => c.Participants)
                .Include(c => c.Messages)
                .FirstOrDefaultAsync(c => c.Id == existingConvoId, ct);

            if (existing is not null)
            {
                var last = existing.Messages.OrderByDescending(m => m.SentAt).FirstOrDefault();
                var me   = existing.Participants.FirstOrDefault(p => p.UserId == parentUserId);
                var unread = existing.Messages.Count(m => m.SenderUserId != parentUserId &&
                    (me?.LastReadAt == null || m.SentAt > me.LastReadAt));
                return new ConversationDto(existing.Id, existing.Title, existing.Type, existing.AgeGroupId,
                    existing.Participants.Select(p => p.UserId).ToList(), last?.Body, last?.SentAt, unread, null, null);
            }
        }

        // Krijo bisedë të re.
        var convo = new Conversation
        {
            Title         = $"Trajner {groupName}",
            Type          = Domain.Enums.ConversationType.Direct,
            AgeGroupId    = ageGroupId,
            CreatedByUserId = parentUserId
        };
        convo.Participants.Add(new ConversationParticipant { UserId = parentUserId, IsAdmin = false });
        convo.Participants.Add(new ConversationParticipant { UserId = trainerUserId, IsAdmin = true });
        _db.Conversations.Add(convo);
        await _db.SaveChangesAsync(ct);

        return new ConversationDto(convo.Id, convo.Title, convo.Type, convo.AgeGroupId,
            new List<string> { parentUserId, trainerUserId }, null, null, 0, null, null);
    }

    public async Task<ChatMessageDto?> SendAsync(SendMessageRequest req, string senderUserId, CancellationToken ct = default)
    {
        // Verifiko që dërguesi është pjesëmarrës.
        var isParticipant = await _db.ConversationParticipants
            .AnyAsync(p => p.ConversationId == req.ConversationId && p.UserId == senderUserId, ct);
        if (!isParticipant) return null;

        var msg = new ChatMessage
        {
            ConversationId  = req.ConversationId,
            SenderUserId    = senderUserId,
            Body            = req.Body,
            AttachmentUrl   = req.AttachmentUrl,
            SentAt          = DateTime.UtcNow
        };
        _db.ChatMessages.Add(msg);
        await _db.SaveChangesAsync(ct);

        // ── Njoftime për çdo marrës tjetër në bisedë ─────────────────────────
        var sender      = await _identity.GetUserAsync(senderUserId);
        var senderName  = sender?.FullName ?? "Dikush";
        var senderTitle = await BuildTitleAsync(senderUserId, sender?.Roles ?? Array.Empty<string>(), ct);

        // Prit mesazhin i shkurtër (max 60 karaktere).
        var preview = req.Body.Length > 60 ? req.Body[..57] + "..." : req.Body;

        var recipients = await _db.ConversationParticipants
            .Where(p => p.ConversationId == req.ConversationId && p.UserId != senderUserId)
            .Select(p => p.UserId)
            .ToListAsync(ct);

        foreach (var recipientId in recipients)
        {
            await _notifications.NotifyUserAsync(
                userId:   recipientId,
                type:     NotificationType.CoachMessage,
                title:    $"Mesazh i ri nga {senderName}",
                message:  preview,
                link:     "/chat",
                sentBy:   senderUserId,
                ct:       ct);
        }

        return new ChatMessageDto(msg.Id, msg.ConversationId, msg.SenderUserId, senderName, senderTitle, sender?.PhotoUrl, msg.Body, msg.AttachmentUrl, msg.SentAt);
    }
}
