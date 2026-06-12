using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using FootballAcademy.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class MediaController : ApiControllerBase
{
    private readonly MediaService _service;
    private readonly IFileStorageService _files;

    public MediaController(MediaService service, IFileStorageService files)
    {
        _service = service;
        _files = files;
    }

    // ── Folders ───────────────────────────────────────────────────────────────

    /// <summary>List folders at a given level (root when parentFolderId is null).</summary>
    [HttpGet("folders")]
    public async Task<IActionResult> GetFolders([FromQuery] int? parentFolderId, CancellationToken ct)
        => Ok(await _service.GetFoldersAsync(parentFolderId, ct));

    /// <summary>Breadcrumb chain from root to the given folder.</summary>
    [HttpGet("folders/{id:int}/breadcrumb")]
    public async Task<IActionResult> GetBreadcrumb(int id, CancellationToken ct)
        => Ok(await _service.GetBreadcrumbAsync(id, ct));

    [HttpPost("folders")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> CreateFolder(CreateFolderRequest request, CancellationToken ct)
    {
        var folder = await _service.CreateFolderAsync(request, CurrentUserId, ct);
        return Ok(folder);
    }

    [HttpDelete("folders/{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> DeleteFolder(int id, CancellationToken ct)
    {
        try
        {
            return await _service.DeleteFolderAsync(id, ct) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    // ── Media items ───────────────────────────────────────────────────────────

    [HttpGet]
    public async Task<IActionResult> Get(
        [FromQuery] int? ageGroupId, [FromQuery] int? playerId,
        [FromQuery] MediaType? type, [FromQuery] string? season,
        [FromQuery] int? folderId, [FromQuery] bool noFolder = false, CancellationToken ct = default)
        => Ok(await _service.GetAsync(ageGroupId, playerId, type, season, folderId, noFolder, ct));

    /// <summary>Upload a photo/video file to the gallery.</summary>
    [HttpPost("upload")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    [RequestSizeLimit(200_000_000)]
    public async Task<IActionResult> Upload([FromForm] MediaUploadForm form, CancellationToken ct)
    {
        if (form.File is null || form.File.Length == 0) return BadRequest(new { error = "Skedari mungon." });
        await using var stream = form.File.OpenReadStream();
        var url = await _files.SaveAsync(stream, form.File.FileName, "media", ct);

        var dto = await _service.CreateAsync(new CreateMediaRequest(
            form.Title, form.Description, form.Type, url, null, form.Season,
            form.AgeGroupId, form.PlayerId, form.MatchId, form.FolderId), CurrentUserId, ct);
        return Ok(dto);
    }

    /// <summary>Register media at an external URL (e.g. YouTube).</summary>
    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreateMediaRequest request, CancellationToken ct)
        => Ok(await _service.CreateAsync(request, CurrentUserId, ct));

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await _service.DeleteAsync(id, ct) ? NoContent() : NotFound();

    /// <summary>Move a media item to a different folder (or to root with null).</summary>
    [HttpPut("{id:int}/move")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Move(int id, [FromBody] MoveMediaRequest request, CancellationToken ct)
        => await _service.MoveToFolderAsync(id, request.FolderId, ct) ? NoContent() : NotFound();
}

public class MediaUploadForm
{
    public IFormFile? File { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public MediaType Type { get; set; } = MediaType.Photo;
    public string? Season { get; set; }
    public int? AgeGroupId { get; set; }
    public int? PlayerId { get; set; }
    public int? MatchId { get; set; }
    public int? FolderId { get; set; }
}

public record MoveMediaRequest(int? FolderId);
