using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
public class DashboardController : ApiControllerBase
{
    private readonly DashboardService _service;
    public DashboardController(DashboardService service) => _service = service;

    /// <summary>Headline club statistics (feature 15).</summary>
    [HttpGet("stats")]
    public async Task<IActionResult> Stats(CancellationToken ct) => Ok(await _service.GetStatsAsync(ct));

    [HttpGet("age-groups")]
    public async Task<IActionResult> AgeGroups(CancellationToken ct) => Ok(await _service.GetAgeGroupStatsAsync(ct));

    [HttpGet("top-scorers")]
    public async Task<IActionResult> TopScorers([FromQuery] int take = 10, CancellationToken ct = default)
        => Ok(await _service.GetTopScorersAsync(take, ct));

    [HttpGet("recent-matches")]
    public async Task<IActionResult> RecentMatches([FromQuery] int take = 6, CancellationToken ct = default)
        => Ok(await _service.GetRecentMatchesAsync(take, ct));

    [HttpGet("recent-players")]
    public async Task<IActionResult> RecentPlayers([FromQuery] int take = 6, CancellationToken ct = default)
        => Ok(await _service.GetRecentPlayersAsync(take, ct));

    [HttpGet("position-distribution")]
    public async Task<IActionResult> PositionDistribution(CancellationToken ct)
        => Ok(await _service.GetPositionDistributionAsync(ct));
}
