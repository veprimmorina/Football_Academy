using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class MatchesController : ApiControllerBase
{
    private readonly MatchService _service;
    public MatchesController(MatchService service) => _service = service;

    [HttpGet]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Get([FromQuery] int? ageGroupId, [FromQuery] bool upcomingOnly = false, [FromQuery] int? seasonId = null, [FromQuery] string status = "upcoming", CancellationToken ct = default)
        => Ok(await _service.GetAsync(ageGroupId, upcomingOnly, seasonId, status, ct));

    /// <summary>Ndeshjet e grupmoshës së fëmijës (Parent/Player).</summary>
    [HttpGet("mine")]
    [Authorize(Roles = $"{Roles.Parent},{Roles.Player}")]
    public async Task<IActionResult> Mine([FromQuery] int? seasonId = null, [FromQuery] string status = "upcoming", CancellationToken ct = default)
        => Ok(await _service.GetForParentAsync(CurrentUserId, seasonId, status, ct));

    /// <summary>Ndeshjet e grupmoshave të trajnerit.</summary>
    [HttpGet("my-groups")]
    [Authorize(Roles = Roles.Trainer)]
    public async Task<IActionResult> MyGroups([FromQuery] int? seasonId = null, [FromQuery] string status = "upcoming", CancellationToken ct = default)
        => Ok(await _service.GetForTrainerAsync(CurrentUserId, seasonId, status, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var m = await _service.GetByIdAsync(id, ct);
        return m is null ? NotFound() : Ok(m);
    }

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreateMatchRequest request, CancellationToken ct)
    {
        var m = await _service.CreateAsync(request, CurrentUserId, ct);
        return CreatedAtAction(nameof(GetById), new { id = m.Id }, m);
    }

    [HttpPut("{id:int}/result")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> UpdateResult(int id, UpdateMatchResultRequest request, CancellationToken ct)
        => await _service.UpdateResultAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await _service.DeleteAsync(id, ct) ? NoContent() : NotFound();

    /// <summary>Save lineup + per-player match stats (features 5 &amp; 6).</summary>
    [HttpPost("{id:int}/lineup")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> SaveLineup(int id, SaveLineupRequest request, CancellationToken ct)
    {
        if (request.MatchId != id) return BadRequest(new { error = "MatchId nuk përputhet." });
        return await _service.SaveLineupAsync(request, ct) ? NoContent() : NotFound();
    }

    [HttpGet("{id:int}/lineup")]
    public async Task<IActionResult> GetLineup(int id, CancellationToken ct)
        => Ok(await _service.GetLineupAsync(id, ct));

    /// <summary>
    /// RSVP i prindërit/lojtarëve — lejohet vetëm PARA kickoff.
    /// Pas kickoff, butoni fshihet edhe në frontend, por API gjithashtu refuzon.
    /// </summary>
    [HttpPost("{id:int}/confirm-attendance")]
    [Authorize(Roles = $"{Roles.Parent},{Roles.Player}")]
    public async Task<IActionResult> ConfirmAttendance(int id, ConfirmMatchAttendanceRequest request, CancellationToken ct)
    {
        var match = await _service.GetByIdAsync(id, ct);
        if (match is null) return NotFound();

        var allowed = await _service.CanParentOrPlayerConfirmAttendanceAsync(id, request.PlayerId, CurrentUserId, ct);
        if (!allowed)
            return BadRequest(new { error = "Ky futbollist nuk është i thirrur ose nuk lidhet me llogarinë tuaj." });

        return Ok(new { message = "Konfirmimi i pranoi." });
    }
}

public record ConfirmMatchAttendanceRequest(int PlayerId, bool IsAttending);
