using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>Gallery / season archive of photos and videos (feature 13).</summary>
public class MediaService
{
    private readonly IApplicationDbContext _db;
    public MediaService(IApplicationDbContext db) => _db = db;

    // ── Folders ──────────────────────────────────────────────────────────────

    public async Task<List<MediaFolderDto>> GetFoldersAsync(int? parentFolderId, CancellationToken ct = default)
    {
        var folders = await _db.MediaFolders
            .Where(f => f.ParentFolderId == parentFolderId)
            .Include(f => f.ParentFolder)
            .OrderBy(f => f.Name)
            .ToListAsync(ct);

        var folderIds = folders.Select(f => f.Id).ToList();

        var subCounts = await _db.MediaFolders
            .Where(f => f.ParentFolderId != null && folderIds.Contains(f.ParentFolderId!.Value))
            .GroupBy(f => f.ParentFolderId!.Value)
            .Select(g => new { FolderId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.FolderId, x => x.Count, ct);

        var itemCounts = await _db.MediaItems
            .Where(m => m.FolderId != null && folderIds.Contains(m.FolderId!.Value))
            .GroupBy(m => m.FolderId!.Value)
            .Select(g => new { FolderId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.FolderId, x => x.Count, ct);

        return folders.Select(f => new MediaFolderDto(
            f.Id, f.Name, f.Description, f.ParentFolderId, f.ParentFolder?.Name,
            subCounts.GetValueOrDefault(f.Id, 0),
            itemCounts.GetValueOrDefault(f.Id, 0),
            f.CreatedAt
        )).ToList();
    }

    public async Task<MediaFolderDto?> GetFolderAsync(int id, CancellationToken ct = default)
    {
        var f = await _db.MediaFolders.Include(x => x.ParentFolder).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (f is null) return null;
        var subCount = await _db.MediaFolders.CountAsync(x => x.ParentFolderId == id, ct);
        var itemCount = await _db.MediaItems.CountAsync(x => x.FolderId == id, ct);
        return new MediaFolderDto(f.Id, f.Name, f.Description, f.ParentFolderId, f.ParentFolder?.Name, subCount, itemCount, f.CreatedAt);
    }

    public async Task<MediaFolderDto> CreateFolderAsync(CreateFolderRequest req, string? userId, CancellationToken ct = default)
    {
        var folder = new MediaFolder
        {
            Name = req.Name,
            Description = req.Description,
            ParentFolderId = req.ParentFolderId,
            CreatedByUserId = userId
        };
        _db.MediaFolders.Add(folder);
        await _db.SaveChangesAsync(ct);
        return (await GetFolderAsync(folder.Id, ct))!;
    }

    public async Task<bool> DeleteFolderAsync(int id, CancellationToken ct = default)
    {
        var folder = await _db.MediaFolders.FindAsync(new object[] { id }, ct);
        if (folder is null) return false;

        var hasChildren = await _db.MediaFolders.AnyAsync(f => f.ParentFolderId == id, ct);
        var hasItems    = await _db.MediaItems.AnyAsync(m => m.FolderId == id, ct);
        if (hasChildren || hasItems)
            throw new InvalidOperationException("Folderi nuk mund të fshihet sepse ka nën-foldera ose foto brenda.");

        _db.MediaFolders.Remove(folder);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>Returns the ancestor chain [root … parent] for breadcrumb display.</summary>
    public async Task<List<MediaFolderDto>> GetBreadcrumbAsync(int folderId, CancellationToken ct = default)
    {
        var chain = new List<MediaFolderDto>();
        int? current = folderId;
        while (current.HasValue)
        {
            var f = await _db.MediaFolders.Include(x => x.ParentFolder).FirstOrDefaultAsync(x => x.Id == current, ct);
            if (f is null) break;
            chain.Insert(0, new MediaFolderDto(f.Id, f.Name, f.Description, f.ParentFolderId, f.ParentFolder?.Name, 0, 0, f.CreatedAt));
            current = f.ParentFolderId;
        }
        return chain;
    }

    // ── Media items ───────────────────────────────────────────────────────────

    public async Task<List<MediaItemDto>> GetAsync(int? ageGroupId, int? playerId, MediaType? type, string? season, int? folderId, bool noFolder = false, CancellationToken ct = default)
    {
        var query = _db.MediaItems.Include(m => m.Folder).AsQueryable();
        if (ageGroupId is not null) query = query.Where(m => m.AgeGroupId == ageGroupId);
        if (playerId is not null)   query = query.Where(m => m.PlayerId == playerId);
        if (type is not null)       query = query.Where(m => m.Type == type);
        if (!string.IsNullOrWhiteSpace(season)) query = query.Where(m => m.Season == season);
        if (folderId.HasValue)      query = query.Where(m => m.FolderId == folderId);
        else if (noFolder)          query = query.Where(m => m.FolderId == null);

        return await query.OrderByDescending(m => m.CreatedAt)
            .Select(m => m.ToDto()).ToListAsync(ct);
    }

    public async Task<MediaItemDto> CreateAsync(CreateMediaRequest req, string? userId, CancellationToken ct = default)
    {
        var media = new MediaItem
        {
            Title = req.Title,
            Description = req.Description,
            Type = req.Type,
            Url = req.Url,
            ThumbnailUrl = req.ThumbnailUrl,
            Season = req.Season,
            AgeGroupId = req.AgeGroupId,
            PlayerId = req.PlayerId,
            MatchId = req.MatchId,
            FolderId = req.FolderId,
            UploadedByUserId = userId
        };
        _db.MediaItems.Add(media);
        await _db.SaveChangesAsync(ct);

        await _db.MediaItems.Entry(media).Reference(m => m.Folder).LoadAsync(ct);
        return media.ToDto();
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var media = await _db.MediaItems.FindAsync(new object[] { id }, ct);
        if (media is null) return false;
        _db.MediaItems.Remove(media);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> MoveToFolderAsync(int itemId, int? targetFolderId, CancellationToken ct = default)
    {
        var item = await _db.MediaItems.FindAsync(new object[] { itemId }, ct);
        if (item is null) return false;
        item.FolderId = targetFolderId;
        await _db.SaveChangesAsync(ct);
        return true;
    }
}
