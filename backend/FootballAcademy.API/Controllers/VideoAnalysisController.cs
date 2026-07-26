using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class VideoAnalysisController : ApiControllerBase
{
    private readonly VideoAnalysisService _service;
    private readonly IFileStorageService _files;

    public VideoAnalysisController(VideoAnalysisService service, IFileStorageService files)
    {
        _service = service;
        _files = files;
    }

    [HttpPost("/api/video-analysis/videos/upload")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    [RequestSizeLimit(500_000_000)]
    public async Task<IActionResult> UploadVideo([FromForm] UploadVideoForm form, CancellationToken ct)
    {
        if (form.File is null || form.File.Length == 0)
            return BadRequest(new { error = "Video file is required." });

        try
        {
            await using var stream = form.File.OpenReadStream();
            var url = await _files.SaveAsync(stream, form.File.FileName, "video-analysis", ct);

            var video = await _service.CreateVideoAsync(new CreateVideoRequest(
                form.Title,
                url,
                form.Duration), ct);

            return Ok(video);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    [HttpGet("/api/video-analysis/videos")]
    public async Task<IActionResult> GetVideos(CancellationToken ct)
        => Ok(await _service.GetVideosAsync(ct));

    [HttpPost("/api/video-analysis/clips")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> CreateClip([FromBody] CreateVideoClipRequest request, CancellationToken ct)
    {
        try
        {
            var clip = await _service.CreateClipAsync(request, ct);
            return Ok(clip);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    [HttpGet("/api/video-analysis/videos/{videoId:int}/timeline")]
    public async Task<IActionResult> GetTimeline(int videoId, CancellationToken ct)
    {
        var timeline = await _service.GetTimelineAsync(videoId, ct);
        return timeline is null ? NotFound() : Ok(timeline);
    }

    [HttpGet("/api/video-analysis/clips/search")]
    public async Task<IActionResult> SearchClips(
        [FromQuery] int? playerId,
        [FromQuery] string? tagType,
        [FromQuery] int? groupAgeId,
        CancellationToken ct)
        => Ok(await _service.SearchClipsAsync(playerId, tagType, groupAgeId, ct));

    [HttpPost("/api/video-analysis/overlays")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> CreateOverlay([FromBody] CreateVideoOverlayRequest request, CancellationToken ct)
    {
        try
        {
            var overlay = await _service.CreateOverlayAsync(request, ct);
            return Ok(overlay);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }
}

public class UploadVideoForm
{
    public IFormFile? File { get; set; }
    public string Title { get; set; } = string.Empty;
    public double Duration { get; set; }
}
