using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class VideoAnalysisService
{
    private readonly IApplicationDbContext _db;

    public VideoAnalysisService(IApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<VideoDto> CreateVideoAsync(CreateVideoRequest request, CancellationToken ct = default)
    {
        if (request.Duration < 0)
            throw new ArgumentException("Duration must be >= 0.");

        var video = new Video
        {
            Title = request.Title.Trim(),
            VideoUrl = request.VideoUrl,
            Duration = ToDecimalSeconds(request.Duration),
        };

        _db.Videos.Add(video);
        await _db.SaveChangesAsync(ct);

        return new VideoDto(
            video.Id,
            video.MatchId,
            video.Title,
            video.VideoUrl,
            ToDoubleSeconds(video.Duration),
            video.CreatedAt);
    }

    public async Task<List<VideoDto>> GetVideosAsync(CancellationToken ct = default)
    {
        var videos = await _db.Videos
            .AsNoTracking()
            .OrderByDescending(v => v.CreatedAt)
            .Select(v => new VideoDto(
                v.Id,
                v.MatchId,
                v.Title,
                v.VideoUrl,
                ToDoubleSeconds(v.Duration),
                v.CreatedAt))
            .ToListAsync(ct);

        return videos;
    }

    public async Task<VideoClipDto> CreateClipAsync(CreateVideoClipRequest request, CancellationToken ct = default)
    {
        if (request.TimestampStart < 0 || request.TimestampEnd <= request.TimestampStart)
            throw new ArgumentException("Invalid clip timestamps.");

        var videoExists = await _db.Videos.AnyAsync(v => v.Id == request.VideoId, ct);
        if (!videoExists) throw new KeyNotFoundException("Video not found.");

        var player = await _db.Players
            .Where(p => p.Id == request.PlayerId)
            .Select(p => new { p.Id, FullName = p.FirstName + " " + p.LastName })
            .FirstOrDefaultAsync(ct);
        if (player is null) throw new KeyNotFoundException("Player not found.");

        var clip = new VideoClip
        {
            VideoId = request.VideoId,
            PlayerId = request.PlayerId,
            TagType = request.TagType.Trim(),
            TimestampStart = ToDecimalSeconds(request.TimestampStart),
            TimestampEnd = ToDecimalSeconds(request.TimestampEnd),
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
        };

        _db.VideoClips.Add(clip);
        await _db.SaveChangesAsync(ct);

        return new VideoClipDto(
            clip.Id,
            clip.VideoId,
            clip.PlayerId,
            player.FullName,
            clip.TagType,
            ToDoubleSeconds(clip.TimestampStart),
            ToDoubleSeconds(clip.TimestampEnd),
            clip.Notes,
            clip.CreatedAt);
    }

    public async Task<VideoTimelineDto?> GetTimelineAsync(int videoId, CancellationToken ct = default)
    {
        var video = await _db.Videos
            .AsNoTracking()
            .Where(v => v.Id == videoId)
            .Select(v => new
            {
                v.Id,
                v.Title,
                v.VideoUrl,
                v.Duration,
                Clips = v.Clips
                    .OrderBy(c => c.TimestampStart)
                    .Select(c => new
                    {
                        c.Id,
                        c.PlayerId,
                        PlayerName = c.Player != null ? c.Player.FirstName + " " + c.Player.LastName : null,
                        c.TagType,
                        c.TimestampStart,
                        c.TimestampEnd,
                        c.Notes,
                        Overlays = c.Overlays
                            .OrderBy(o => o.FrameTimestamp)
                            .Select(o => new VideoOverlayDto(
                                o.Id,
                                o.ClipId,
                                ToDoubleSeconds(o.FrameTimestamp),
                                o.JsonCanvasData,
                                o.CreatedAt))
                            .ToList(),
                    })
                    .ToList(),
            })
            .FirstOrDefaultAsync(ct);

        if (video is null) return null;

        return new VideoTimelineDto(
            video.Id,
            video.Title,
            video.VideoUrl,
            ToDoubleSeconds(video.Duration),
            video.Clips.Select(c => new VideoTimelineClipDto(
                c.Id,
                c.PlayerId,
                c.PlayerName,
                c.TagType,
                ToDoubleSeconds(c.TimestampStart),
                ToDoubleSeconds(c.TimestampEnd),
                c.Notes,
                c.Overlays)).ToList());
    }

    public async Task<List<VideoClipDto>> SearchClipsAsync(int? playerId, string? tagType, int? groupAgeId, CancellationToken ct = default)
    {
        var query = _db.VideoClips
            .AsNoTracking()
            .Include(c => c.Player)
            .AsQueryable();

        if (playerId.HasValue)
            query = query.Where(c => c.PlayerId == playerId.Value);

        if (!string.IsNullOrWhiteSpace(tagType))
        {
            var normalizedTag = tagType.Trim().ToLower();
            query = query.Where(c => c.TagType.ToLower() == normalizedTag);
        }

        if (groupAgeId.HasValue)
            query = query.Where(c => c.Player != null && c.Player.AgeGroupId == groupAgeId.Value);

        var clips = await query
            .OrderBy(c => c.TimestampStart)
            .ToListAsync(ct);

        return clips.Select(c => new VideoClipDto(
            c.Id,
            c.VideoId,
            c.PlayerId,
            c.Player is null ? null : c.Player.FirstName + " " + c.Player.LastName,
            c.TagType,
            ToDoubleSeconds(c.TimestampStart),
            ToDoubleSeconds(c.TimestampEnd),
            c.Notes,
            c.CreatedAt)).ToList();
    }

    public async Task<VideoOverlayDto> CreateOverlayAsync(CreateVideoOverlayRequest request, CancellationToken ct = default)
    {
        if (request.FrameTimestamp < 0)
            throw new ArgumentException("Frame timestamp must be >= 0.");
        if (string.IsNullOrWhiteSpace(request.JsonCanvasData))
            throw new ArgumentException("JsonCanvasData is required.");

        var clipExists = await _db.VideoClips.AnyAsync(c => c.Id == request.ClipId, ct);
        if (!clipExists) throw new KeyNotFoundException("Clip not found.");

        var overlay = new VideoOverlay
        {
            ClipId = request.ClipId,
            FrameTimestamp = ToDecimalSeconds(request.FrameTimestamp),
            JsonCanvasData = request.JsonCanvasData,
        };

        _db.VideoOverlays.Add(overlay);
        await _db.SaveChangesAsync(ct);

        return new VideoOverlayDto(
            overlay.Id,
            overlay.ClipId,
            ToDoubleSeconds(overlay.FrameTimestamp),
            overlay.JsonCanvasData,
            overlay.CreatedAt);
    }

    private static decimal ToDecimalSeconds(double seconds)
        => Math.Round((decimal)seconds, 3, MidpointRounding.AwayFromZero);

    private static double ToDoubleSeconds(decimal seconds)
        => (double)seconds;
}
