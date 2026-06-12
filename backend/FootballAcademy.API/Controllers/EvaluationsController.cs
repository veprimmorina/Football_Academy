using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class EvaluationsController : ApiControllerBase
{
    private readonly EvaluationService _service;
    public EvaluationsController(EvaluationService service) => _service = service;

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreateEvaluationRequest request, CancellationToken ct)
        => Ok(await _service.CreateAsync(request, CurrentUserId, ct));

    [HttpGet("player/{playerId:int}")]
    public async Task<IActionResult> ForPlayer(int playerId, CancellationToken ct)
        => Ok(await _service.GetForPlayerAsync(playerId, ct));

    /// <summary>Score trend for development charts (features 7 &amp; 12).</summary>
    [HttpGet("player/{playerId:int}/trend")]
    public async Task<IActionResult> Trend(int playerId, CancellationToken ct)
        => Ok(await _service.GetTrendAsync(playerId, ct));

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await _service.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
