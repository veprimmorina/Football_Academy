using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
[Route("api/trainings")]
public class TrainingController : ApiControllerBase
{
    private readonly TrainingService _service;
    public TrainingController(TrainingService service) => _service = service;

    [HttpGet("upcoming")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Upcoming([FromQuery] int? ageGroupId, [FromQuery] string status = "upcoming", CancellationToken ct = default)
        => Ok(await _service.GetUpcomingAsync(ageGroupId, status, ct));

    /// <summary>Stërvitjet e ardhshme për grupmoshën e fëmijës (Parent/Player).</summary>
    [HttpGet("mine")]
    [Authorize(Roles = $"{Roles.Parent},{Roles.Player}")]
    public async Task<IActionResult> Mine([FromQuery] string status = "upcoming", CancellationToken ct = default)
        => Ok(await _service.GetForParentAsync(CurrentUserId, status, ct));

    /// <summary>Stërvitjet e ardhshme të grupmoshave të trajnerit.</summary>
    [HttpGet("my-groups")]
    [Authorize(Roles = Roles.Trainer)]
    public async Task<IActionResult> MyGroups([FromQuery] string status = "upcoming", CancellationToken ct = default)
        => Ok(await _service.GetForTrainerAsync(CurrentUserId, status, ct));

    [HttpGet]
    public async Task<IActionResult> Range([FromQuery] DateTime from, [FromQuery] DateTime to, [FromQuery] int? ageGroupId, CancellationToken ct)
        => Ok(await _service.GetByRangeAsync(from, to, ageGroupId, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var s = await _service.GetByIdAsync(id, ct);
        return s is null ? NotFound() : Ok(s);
    }

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreateTrainingRequest request, CancellationToken ct)
    {
        var s = await _service.CreateAsync(request, CurrentUserId, ct);
        return CreatedAtAction(nameof(Get), new { id = s.Id }, s);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Update(int id, UpdateTrainingRequest request, CancellationToken ct)
        => await _service.UpdateAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await _service.DeleteAsync(id, ct) ? NoContent() : NotFound();

    /// <summary>
    /// Player/parent RSVP — lejohet vetëm para fillimit të stërvitjes.
    /// Pas orës së fillimit, RSVP bllokohet (konfirmimi nuk ka kuptim pasi ka nisur).
    /// </summary>
    [HttpPost("{id:int}/confirm")]
    public async Task<IActionResult> Confirm(int id, ConfirmTrainingRequest request, CancellationToken ct)
    {
        var session = await _service.GetByIdAsync(id, ct);
        if (session is null) return NotFound();
        if (session.IsCancelled)
            return BadRequest(new { error = "Kjo stërvitje është e anuluar — RSVP nuk lejohet." });
        if (session.StartTime <= DateTime.UtcNow)
            return BadRequest(new { error = "Stërvitja ka filluar ose ka mbaruar — RSVP nuk lejohet më." });
        if (session.IsClosed)
            return BadRequest(new { error = "Trajneri e ka mbyllur këtë stërvitje — RSVP nuk lejohet më." });
        return await _service.ConfirmAsync(id, request, ct) ? NoContent() : NotFound();
    }

    [HttpGet("{id:int}/confirmations")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Confirmations(int id, CancellationToken ct)
        => Ok(await _service.GetConfirmationsAsync(id, ct));

    /// <summary>
    /// Ruan attendance + shënimet e trajnerit njëkohësisht (buton "Ruaj të gjitha").
    /// Mund të thirret shumë herë — ndryshimet mbivëndosen.
    /// </summary>
    [HttpPost("{id:int}/summary")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> SaveSummary(int id, SaveSessionSummaryRequest request, CancellationToken ct)
    {
        var result = await _service.SaveSessionSummaryAsync(id, request, CurrentUserId, ct);
        return result is null ? NotFound() : Ok(result);
    }
}
