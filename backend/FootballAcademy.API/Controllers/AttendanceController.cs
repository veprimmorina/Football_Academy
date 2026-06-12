using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class AttendanceController : ApiControllerBase
{
    private readonly AttendanceService _service;
    public AttendanceController(AttendanceService service) => _service = service;

    /// <summary>Record attendance for a whole session in one call (feature 4).</summary>
    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Record(RecordAttendanceRequest request, CancellationToken ct)
        => await _service.RecordAsync(request, CurrentUserId, ct) ? NoContent() : NotFound();

    [HttpGet("session/{sessionId:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Session(int sessionId, CancellationToken ct)
        => Ok(await _service.GetForSessionAsync(sessionId, ct));

    [HttpGet("player/{playerId:int}")]
    public async Task<IActionResult> Player(int playerId, CancellationToken ct)
        => Ok(await _service.GetForPlayerAsync(playerId, ct));

    /// <summary>Monthly attendance summary for a player (feature 4 report).</summary>
    [HttpGet("player/{playerId:int}/summary")]
    public async Task<IActionResult> Summary(int playerId, [FromQuery] int? year, [FromQuery] int? month, CancellationToken ct)
    {
        var summary = await _service.GetSummaryAsync(playerId, year, month, ct);
        return summary is null ? NotFound() : Ok(summary);
    }
}
