using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class AgeGroupService
{
    private readonly IApplicationDbContext _db;
    public AgeGroupService(IApplicationDbContext db) => _db = db;

    public async Task<List<AgeGroupDto>> GetAllAsync(CancellationToken ct = default) =>
        await _db.AgeGroups
            .OrderBy(g => g.Name)
            .Select(g => new AgeGroupDto(g.Id, g.Name, g.MinBirthYear, g.MaxBirthYear,
                g.Description, g.HeadCoachUserId, g.Players.Count))
            .ToListAsync(ct);

    public async Task<AgeGroupDto?> GetByIdAsync(int id, CancellationToken ct = default) =>
        await _db.AgeGroups.Where(g => g.Id == id)
            .Select(g => new AgeGroupDto(g.Id, g.Name, g.MinBirthYear, g.MaxBirthYear,
                g.Description, g.HeadCoachUserId, g.Players.Count))
            .FirstOrDefaultAsync(ct);

    public async Task<AgeGroupDto> CreateAsync(CreateAgeGroupRequest req, CancellationToken ct = default)
    {
        var group = new AgeGroup
        {
            Name = req.Name,
            MinBirthYear = req.MinBirthYear,
            MaxBirthYear = req.MaxBirthYear,
            Description = req.Description,
            HeadCoachUserId = req.HeadCoachUserId
        };
        _db.AgeGroups.Add(group);
        await _db.SaveChangesAsync(ct);
        await EnsureGroupConversationAsync(group.Id, group.Name, group.HeadCoachUserId, ct);
        return new AgeGroupDto(group.Id, group.Name, group.MinBirthYear, group.MaxBirthYear,
            group.Description, group.HeadCoachUserId, 0);
    }

    public async Task<bool> UpdateAsync(int id, CreateAgeGroupRequest req, CancellationToken ct = default)
    {
        var group = await _db.AgeGroups.FindAsync(new object[] { id }, ct);
        if (group is null) return false;
        group.Name = req.Name;
        group.MinBirthYear = req.MinBirthYear;
        group.MaxBirthYear = req.MaxBirthYear;
        group.Description = req.Description;
        group.HeadCoachUserId = req.HeadCoachUserId;
        await _db.SaveChangesAsync(ct);
        await EnsureGroupConversationAsync(group.Id, group.Name, group.HeadCoachUserId, ct);
        return true;
    }

    /// <summary>Cakton trajnerin kryesor për një grupmoshë.</summary>
    public async Task<bool> AssignTrainerAsync(int id, string? trainerUserId, CancellationToken ct = default)
    {
        var group = await _db.AgeGroups.FindAsync(new object[] { id }, ct);
        if (group is null) return false;
        group.HeadCoachUserId = trainerUserId;
        await _db.SaveChangesAsync(ct);
        await EnsureGroupConversationAsync(id, group.Name, trainerUserId, ct);
        return true;
    }

    /// <summary>Kthen grupmoshat ku trajneri është i caktuar si kryesor.</summary>
    public async Task<List<AgeGroupDto>> GetByTrainerAsync(string trainerUserId, CancellationToken ct = default) =>
        await _db.AgeGroups
            .Where(g => g.HeadCoachUserId == trainerUserId)
            .OrderBy(g => g.Name)
            .Select(g => new AgeGroupDto(g.Id, g.Name, g.MinBirthYear, g.MaxBirthYear,
                g.Description, g.HeadCoachUserId, g.Players.Count))
            .ToListAsync(ct);

    /// <summary>Kthen grupmoshat e fëmijëve të një prindi.</summary>
    public async Task<List<int>> GetAgeGroupIdsForParentAsync(string parentUserId, CancellationToken ct = default) =>
        await _db.Players
            .Where(p => p.ParentUserId == parentUserId && p.Status == Domain.Enums.PlayerStatus.Active)
            .Select(p => p.AgeGroupId)
            .Distinct()
            .ToListAsync(ct);

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var group = await _db.AgeGroups.FindAsync(new object[] { id }, ct);
        if (group is null) return false;
        if (await _db.Players.AnyAsync(p => p.AgeGroupId == id, ct))
            throw new InvalidOperationException("Grupmosha ka lojtarë dhe nuk mund të fshihet.");
        _db.AgeGroups.Remove(group);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    private async Task EnsureGroupConversationAsync(int ageGroupId, string groupName, string? headCoachUserId, CancellationToken ct)
    {
        var conversation = await _db.Conversations
            .Include(c => c.Participants)
            .FirstOrDefaultAsync(c => c.AgeGroupId == ageGroupId && c.Type == ConversationType.Group, ct);

        if (conversation is null)
        {
            conversation = new Conversation
            {
                Title = $"Grupi - {groupName}",
                Type = ConversationType.Group,
                AgeGroupId = ageGroupId,
                CreatedByUserId = headCoachUserId
            };
            _db.Conversations.Add(conversation);
        }
        else
        {
            conversation.Title = $"Grupi - {groupName}";
        }

        var participantIds = await _db.Players
            .Where(p => p.AgeGroupId == ageGroupId && p.Status == PlayerStatus.Active)
            .Select(p => p.ParentUserId ?? p.UserId)
            .Where(id => id != null)
            .Distinct()
            .Select(id => id!)
            .ToListAsync(ct);

        if (!string.IsNullOrWhiteSpace(headCoachUserId))
            participantIds.Add(headCoachUserId);

        var existing = conversation.Participants.Select(p => p.UserId).ToHashSet();
        foreach (var userId in participantIds.Distinct().Where(id => !existing.Contains(id)))
        {
            conversation.Participants.Add(new ConversationParticipant
            {
                UserId = userId,
                IsAdmin = userId == headCoachUserId
            });
        }

        await _db.SaveChangesAsync(ct);
    }
}
