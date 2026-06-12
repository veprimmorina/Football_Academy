using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class BadgesController : ApiControllerBase
{
    private readonly BadgeService _service;
    public BadgesController(BadgeService service) => _service = service;

    [HttpGet("catalog")]
    public async Task<IActionResult> Catalog(CancellationToken ct) => Ok(await _service.GetCatalogAsync(ct));

    [HttpGet("player/{playerId:int}")]
    public async Task<IActionResult> ForPlayer(int playerId, CancellationToken ct)
        => Ok(await _service.GetForPlayerAsync(playerId, ct));

    [HttpPost("award")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Award(AwardBadgeRequest request, CancellationToken ct)
    {
        var result = await _service.AwardAsync(request, CurrentUserId, ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpDelete("{playerBadgeId:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Revoke(int playerBadgeId, CancellationToken ct)
        => await _service.RevokeAsync(playerBadgeId, ct) ? NoContent() : NotFound();
}
