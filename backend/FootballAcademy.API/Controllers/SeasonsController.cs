using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class SeasonsController : ApiControllerBase
{
    private readonly SeasonService _service;
    public SeasonsController(SeasonService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
        => Ok(await _service.GetAllAsync(ct));

    [HttpGet("active")]
    public async Task<IActionResult> GetActive(CancellationToken ct)
    {
        var s = await _service.GetActiveAsync(ct);
        return s is null ? NotFound() : Ok(s);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Create(CreateSeasonRequest request, CancellationToken ct)
    {
        var season = await _service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { }, season);
    }

    [HttpPut("{id:int}/activate")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Activate(int id, CancellationToken ct)
        => await _service.SetActiveAsync(id, ct) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var ok = await _service.DeleteAsync(id, ct);
        if (!ok) return BadRequest(new { error = "Sezoni nuk mund të fshihet (aktiv ose nuk ekziston)." });
        return NoContent();
    }
}
