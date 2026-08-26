using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.Common.Models;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class PlayerService
{
    private readonly IApplicationDbContext _db;
    private readonly IIdentityService _identity;

    public PlayerService(IApplicationDbContext db, IIdentityService identity)
    {
        _db = db;
        _identity = identity;
    }

    public async Task SaveChangesAsync()
    {
        await _db.SaveChangesAsync();
    }

    // Returns the user-account photo if the player has no own photo but has a linked UserId.
    private async Task<string?> UserPhotoFallbackAsync(Player p, CancellationToken ct)
    {
        if (!string.IsNullOrEmpty(p.PhotoUrl) || p.UserId is null) return null;
        var u = await _identity.GetUserAsync(p.UserId);
        return string.IsNullOrEmpty(u?.PhotoUrl) ? null : u.PhotoUrl;
    }

    // Batch version: returns a map of PlayerId → resolved photo (user fallback) for a list of players.
    private async Task<Dictionary<int, string?>> UserPhotoFallbackBatchAsync(IEnumerable<Player> players, CancellationToken ct)
    {
        var result = new Dictionary<int, string?>();
        foreach (var p in players.Where(p => string.IsNullOrEmpty(p.PhotoUrl) && p.UserId is not null))
        {
            var photo = await UserPhotoFallbackAsync(p, ct);
            if (photo is not null) result[p.Id] = photo;
        }
        return result;
    }

    public async Task<PagedResult<PlayerListItemDto>> GetPagedAsync(
        int page, int pageSize, int? ageGroupId, PlayerStatus? status, string? search, CancellationToken ct = default)
    {
        var query = _db.Players.Include(p => p.AgeGroup).AsQueryable();

        if (ageGroupId is not null) query = query.Where(p => p.AgeGroupId == ageGroupId);
        if (status is not null) query = query.Where(p => p.Status == status);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(p => p.FirstName.Contains(search) || p.LastName.Contains(search));

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderBy(p => p.LastName).ThenBy(p => p.FirstName)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);

        var fallbacks = await UserPhotoFallbackBatchAsync(items, ct);

        return new PagedResult<PlayerListItemDto>
        {
            Items = items.Select(p => p.ToListItem(fallbacks.GetValueOrDefault(p.Id))).ToList(),
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<PlayerDto?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var p = await _db.Players.Include(x => x.AgeGroup).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return null;
        return p.ToDto(await UserPhotoFallbackAsync(p, ct));
    }

    public async Task<List<PlayerDto>> GetByParentAsync(string parentUserId, CancellationToken ct = default)
    {
        var players = await _db.Players.Include(p => p.AgeGroup)
            .Where(p => p.ParentUserId == parentUserId)
            .ToListAsync(ct);
        var fallbacks = await UserPhotoFallbackBatchAsync(players, ct);
        return players.Select(p => p.ToDto(fallbacks.GetValueOrDefault(p.Id))).ToList();
    }

    /// <summary>Kthehen profili i lojtarit që ka UserId = userId (llogaria e lojtarit).</summary>
    public async Task<PlayerDto?> GetByUserIdAsync(string userId, CancellationToken ct = default)
    {
        var p = await _db.Players.Include(x => x.AgeGroup)
            .FirstOrDefaultAsync(x => x.UserId == userId, ct);
        if (p is null) return null;
        return p.ToDto(await UserPhotoFallbackAsync(p, ct));
    }

    public async Task<PlayerDto> CreateAsync(CreatePlayerRequest req, CancellationToken ct = default)
    {
        var player = new Player
        {
            FirstName = req.FirstName,
            LastName = req.LastName,
            DateOfBirth = req.DateOfBirth,
            Position = req.Position,
            DominantFoot = req.DominantFoot,
            AgeGroupId = req.AgeGroupId,
            JerseyNumber = req.JerseyNumber,
            Nationality = req.Nationality,
            ParentUserId = req.ParentUserId,
            Status = PlayerStatus.Active,
            JoinDate = DateTime.UtcNow
        };
        _db.Players.Add(player);
        await _db.SaveChangesAsync(ct);

        _db.PlayerHistories.Add(new PlayerHistory
        {
            PlayerId = player.Id,
            EventType = "Joined",
            Description = "Lojtari u shtua në akademi.",
            ToAgeGroupId = player.AgeGroupId
        });
        await _db.SaveChangesAsync(ct);

        return (await GetByIdAsync(player.Id, ct))!;
    }

    public async Task<bool> UpdatePlayerPicture(string blobUrl, int playerId)
    {
        var player = await _db.Players.FirstOrDefaultAsync(p => p.Id == playerId);

        player.PhotoUrl = blobUrl;

        await _db.SaveChangesAsync();

        return true;
    }

    public async Task<bool> UpdateAsync(int id, UpdatePlayerRequest req, CancellationToken ct = default)
    {
        var player = await _db.Players.FindAsync(new object[] { id }, ct);
        if (player is null) return false;

        var statusChanged = player.Status != req.Status;

        player.FirstName = req.FirstName;
        player.LastName = req.LastName;
        player.DateOfBirth = req.DateOfBirth;
        player.Position = req.Position;
        player.DominantFoot = req.DominantFoot;
        player.Status = req.Status;
        player.AgeGroupId = req.AgeGroupId;
        player.JerseyNumber = req.JerseyNumber;
        player.Nationality = req.Nationality;
        player.HeightCm = req.HeightCm;
        player.WeightKg = req.WeightKg;
        player.Notes = req.Notes;

        if (statusChanged)
        {
            _db.PlayerHistories.Add(new PlayerHistory
            {
                PlayerId = player.Id,
                EventType = "StatusChange",
                Description = $"Statusi u ndryshua në {req.Status}."
            });
        }

        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> SetPhotoAsync(int id, string photoUrl, CancellationToken ct = default)
    {
        var player = await _db.Players.FindAsync(new object[] { id }, ct);
        if (player is null) return false;
        player.PhotoUrl = photoUrl;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> TransferAsync(int id, TransferPlayerRequest req, string? performedByUserId, CancellationToken ct = default)
    {
        var player = await _db.Players.FindAsync(new object[] { id }, ct);
        if (player is null) return false;

        if (player.AgeGroupId == req.ToAgeGroupId)
            throw new InvalidOperationException("Lojtari është tashmë në këtë grupmoshë.");

        var fromId = player.AgeGroupId;
        var movedUserId = player.ParentUserId ?? player.UserId;
        var fromName = (await _db.AgeGroups.FindAsync(new object[] { fromId }, ct))?.Name ?? fromId.ToString();
        var toGroup  = await _db.AgeGroups.FindAsync(new object[] { req.ToAgeGroupId }, ct);
        if (toGroup is null)
            throw new InvalidOperationException("Grupmosha e destinacionit nuk ekziston.");

        player.AgeGroupId = req.ToAgeGroupId;

        var desc = $"Transferim nga {fromName} → {toGroup.Name}.";
        if (!string.IsNullOrWhiteSpace(req.Reason))
            desc += $" Arsyeja: {req.Reason}";

        _db.PlayerHistories.Add(new PlayerHistory
        {
            PlayerId             = player.Id,
            EventType            = "AgeGroupTransfer",
            Description          = desc,
            EventDate            = DateTime.UtcNow,
            FromAgeGroupId       = fromId,
            ToAgeGroupId         = req.ToAgeGroupId,
            RecordedByUserId     = performedByUserId
        });
        await _db.SaveChangesAsync(ct);
        await SyncTransferredUserToGroupChatsAsync(fromId, req.ToAgeGroupId, movedUserId, ct);
        return true;
    }

    private async Task SyncTransferredUserToGroupChatsAsync(int fromAgeGroupId, int toAgeGroupId, string? movedUserId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(movedUserId)) return;

        var toGroup = await _db.AgeGroups.FirstOrDefaultAsync(g => g.Id == toAgeGroupId, ct);
        if (toGroup is null) return;

        var toConversation = await _db.Conversations
            .Include(c => c.Participants)
            .FirstOrDefaultAsync(c => c.AgeGroupId == toAgeGroupId && c.Type == ConversationType.Group, ct);

        if (toConversation is null)
        {
            toConversation = new Conversation
            {
                Title = $"Grupi - {toGroup.Name}",
                Type = ConversationType.Group,
                AgeGroupId = toAgeGroupId,
                CreatedByUserId = toGroup.HeadCoachUserId
            };
            _db.Conversations.Add(toConversation);
        }

        var hasInNew = toConversation.Participants.Any(p => p.UserId == movedUserId);
        if (!hasInNew)
        {
            toConversation.Participants.Add(new ConversationParticipant
            {
                UserId = movedUserId,
                IsAdmin = movedUserId == toGroup.HeadCoachUserId
            });
        }

        var fromConversation = await _db.Conversations
            .Include(c => c.Participants)
            .FirstOrDefaultAsync(c => c.AgeGroupId == fromAgeGroupId && c.Type == ConversationType.Group, ct);

        if (fromConversation is not null)
        {
            var shouldStayInOld = await _db.Players.AnyAsync(
                p => p.Status == PlayerStatus.Active
                     && p.AgeGroupId == fromAgeGroupId
                     && (p.ParentUserId == movedUserId || p.UserId == movedUserId), ct);

            if (!shouldStayInOld)
            {
                var oldParticipant = fromConversation.Participants.FirstOrDefault(p => p.UserId == movedUserId);
                if (oldParticipant is not null)
                    fromConversation.Participants.Remove(oldParticipant);
            }
        }

        await _db.SaveChangesAsync(ct);
    }

    public async Task<List<PlayerHistoryDto>> GetHistoryAsync(int id, CancellationToken ct = default) =>
        await _db.PlayerHistories
            .Where(h => h.PlayerId == id)
            .OrderByDescending(h => h.EventDate)
            .Select(h => new PlayerHistoryDto(h.Id, h.EventType, h.Description, h.EventDate))
            .ToListAsync(ct);

    /// <summary>Aggregated statistics for a player, optionally filtered by season.</summary>
    public async Task<PlayerStatsDto?> GetStatsAsync(int id, int? seasonId = null, CancellationToken ct = default)
    {
        var player = await _db.Players.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (player is null) return null;
        var joinDate = player.JoinDate;

        DateTime? seasonStart = null;
        DateTime? seasonEnd = null;
        if (seasonId.HasValue)
        {
            var season = await _db.Seasons.FirstOrDefaultAsync(s => s.Id == seasonId.Value, ct);
            if (season is not null)
            {
                // Football season window: 1 Jul (StartYear) -> 30 Jun (EndYear).
                seasonStart = new DateTime(season.StartYear, 7, 1, 0, 0, 0, DateTimeKind.Utc);
                seasonEnd = new DateTime(season.EndYear, 6, 30, 23, 59, 59, DateTimeKind.Utc);
            }
        }

        IQueryable<MatchAppearance> appsQuery = _db.MatchAppearances.Where(a => a.PlayerId == id && a.MinutesPlayed >= 0 && a.Match!.KickOff >= joinDate);

        if (seasonId.HasValue)
        {
            var seasonMatchIds = await _db.Matches
                .Where(m => m.SeasonId == seasonId)
                .Select(m => m.Id)
                .ToListAsync(ct);
            appsQuery = appsQuery.Where(a => seasonMatchIds.Contains(a.MatchId));
        }

        var apps = await appsQuery.ToListAsync(ct);
        var played = apps.Where(a => a.MinutesPlayed > 0 || a.IsStarter).ToList();

        var attendanceQuery = _db.AttendanceRecords.Where(a => a.PlayerId == id && !a.TrainingSession!.IsCancelled && a.TrainingSession!.StartTime >= joinDate);
        if (seasonStart.HasValue && seasonEnd.HasValue)
            attendanceQuery = attendanceQuery.Where(a => a.TrainingSession!.StartTime >= seasonStart.Value && a.TrainingSession!.StartTime <= seasonEnd.Value);

        var attendance = await attendanceQuery.ToListAsync(ct);
        var present = attendance.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late);
        var attendancePct = attendance.Count > 0 ? Math.Round(present * 100.0 / attendance.Count, 1) : 0;

        var evals = await _db.Evaluations.Where(e => e.PlayerId == id && e.EvaluationDate >= joinDate).ToListAsync(ct);
        var avgEval = evals.Count > 0
            ? Math.Round(evals.Average(e => (e.Technique + e.Physical + e.Discipline + e.Mentality) / 4.0), 1)
            : 0;

        var ratings = played.Where(a => a.CoachRating.HasValue).Select(a => a.CoachRating!.Value).ToList();

        return new PlayerStatsDto(
            player.Id, player.FullName,
            Appearances: played.Count,
            Goals: apps.Sum(a => a.Goals),
            Assists: apps.Sum(a => a.Assists),
            TotalMinutes: apps.Sum(a => a.MinutesPlayed),
            YellowCards: apps.Count(a => a.Card == CardType.Yellow || a.Card == CardType.SecondYellow),
            RedCards: apps.Count(a => a.Card == CardType.Red || a.Card == CardType.SecondYellow),
            AverageRating: ratings.Count > 0 ? Math.Round(ratings.Average(), 1) : 0,
            TotalTrainings: attendance.Count,
            PresentTrainings: present,
            AttendancePercentage: attendancePct,
            AverageEvaluation: avgEval);
    }

    public async Task<List<UserDto>> GetCoachesForPlayer()
    {
        return await _identity.GetUsersInRoleAsync("Trainer");
    }
}
