using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using FootballAcademy.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class VideoSessionsController : ApiControllerBase
{
    private readonly VideoSessionService _service;
    public VideoSessionsController(VideoSessionService service) => _service = service;

    /// <summary>Admin: all sessions.</summary>
    [HttpGet]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> GetAll(CancellationToken ct)
        => Ok(await _service.GetAllAsync(ct));

    /// <summary>Trainer: sessions for their age groups.</summary>
    [HttpGet("mine")]
    [Authorize(Roles = Roles.Trainer)]
    public async Task<IActionResult> Mine(CancellationToken ct)
        => Ok(await _service.GetForTrainerAsync(CurrentUserId, ct));

    /// <summary>Parent/Player: sessions for their children's groups.</summary>
    [HttpGet("my-groups")]
    [Authorize(Roles = $"{Roles.Parent},{Roles.Player}")]
    public async Task<IActionResult> MyGroups(CancellationToken ct)
        => Ok(await _service.GetForParentAsync(CurrentUserId, ct));

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreateVideoSessionRequest req, CancellationToken ct)
    {
        var dto = await _service.CreateAsync(req, CurrentUserId, ct);
        return CreatedAtAction(nameof(GetAll), new { id = dto.Id }, dto);
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> SetStatus(int id, [FromBody] string status, CancellationToken ct)
    {
        if (!Enum.TryParse<VideoSessionStatus>(status, true, out var parsed))
            return BadRequest(new { error = "Status i pavlefshëm." });
        return await _service.SetStatusAsync(id, parsed, CurrentUserId, ct) ? NoContent() : NotFound();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await _service.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
