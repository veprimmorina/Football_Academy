using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using FootballAcademy.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class PlayersController : ApiControllerBase
{
    private readonly PlayerService _players;
    private readonly IFileStorageService _files;
    private readonly AgeGroupService _ageGroups;

    public PlayersController(PlayerService players, IFileStorageService files, AgeGroupService ageGroups)
    {
        _players  = players;
        _files    = files;
        _ageGroups = ageGroups;
    }

    [HttpGet]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> GetPaged(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 200,
        [FromQuery] int? ageGroupId = null, [FromQuery] PlayerStatus? status = null,
        [FromQuery] string? search = null, CancellationToken ct = default)
    {
        // Trajneri sheh vetëm lojtarët e grupmoshave të tij.
        if (User.IsInRole(Roles.Trainer) && !User.IsInRole(Roles.Admin))
        {
            var myGroups = await _ageGroups.GetByTrainerAsync(CurrentUserId, ct);
            if (!myGroups.Any()) return Ok(new { items = Array.Empty<object>(), totalCount = 0, page, pageSize });

            // Nëse kërkon grupmoshë tjetër, refuzo.
            if (ageGroupId.HasValue && myGroups.All(g => g.Id != ageGroupId.Value))
                return Ok(new { items = Array.Empty<object>(), totalCount = 0, page, pageSize });

            // Nëse nuk ka filter grupmoshe, shto filtrin e parë grupmoshë të trajnerit.
            // (Paged query mbështet vetëm 1 grupmoshë; nëse trajneri ka shumë, bëj loop)
            if (!ageGroupId.HasValue)
            {
                var allItems = new System.Collections.Generic.List<object>();
                foreach (var g in myGroups)
                {
                    var r = await _players.GetPagedAsync(1, 9999, g.Id, status, search, ct);
                    allItems.AddRange(r.Items.Cast<object>());
                }
                return Ok(new { items = allItems, totalCount = allItems.Count, page = 1, pageSize = allItems.Count });
            }
        }

        return Ok(await _players.GetPagedAsync(page, pageSize, ageGroupId, status, search, ct));
    }

    [HttpGet("chat-coach")]
    public async Task<IActionResult> GetCoachToMessage()
    {
        return Ok(await _players.GetCoachesForPlayer());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var player = await _players.GetByIdAsync(id, ct);
        return player is null ? NotFound() : Ok(player);
    }

    /// <summary>Players belonging to the signed-in parent (feature 11).</summary>
    [HttpGet("my-children")]
    [Authorize(Roles = Roles.Parent)]
    public async Task<IActionResult> MyChildren(CancellationToken ct)
        => Ok(await _players.GetByParentAsync(CurrentUserId, ct));

    /// <summary>Profili i lojtarit të vet — për hyrjet me rol Player.</summary>
    [HttpGet("my-profile")]
    [Authorize(Roles = $"{Roles.Player},{Roles.Parent}")]
    public async Task<IActionResult> MyProfile(CancellationToken ct)
    {
        // Player → profili i vet direkt.
        var player = await _players.GetByUserIdAsync(CurrentUserId, ct);
        if (player is not null) return Ok(player);

        // Parent → fëmija i parë aktiv.
        var children = await _players.GetByParentAsync(CurrentUserId, ct);
        var first = children.FirstOrDefault();
        return first is null ? NotFound() : Ok(first);
    }

    /// <summary>Statistikat e lojtarit të vet, me filtër opsional sezoni.</summary>
    [HttpGet("my-stats")]
    [Authorize(Roles = $"{Roles.Player},{Roles.Parent}")]
    public async Task<IActionResult> MyStats([FromQuery] int? seasonId = null, CancellationToken ct = default)
    {
        var player = await _players.GetByUserIdAsync(CurrentUserId, ct);
        if (player is null)
        {
            var children = await _players.GetByParentAsync(CurrentUserId, ct);
            player = children.FirstOrDefault();
        }
        if (player is null) return NotFound();
        var stats = await _players.GetStatsAsync(player.Id, seasonId, ct);
        return stats is null ? NotFound() : Ok(stats);
    }

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreatePlayerRequest request, CancellationToken ct)
    {
        var player = await _players.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = player.Id }, player);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Update(int id, UpdatePlayerRequest request, CancellationToken ct)
        => await _players.UpdateAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpPost("{id:int}/photo")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> UploadPhoto(int id, IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { error = "Skedari mungon." });
        await using var stream = file.OpenReadStream();
        var url = await _files.SaveAsync(stream, file.FileName, "players", ct);
        await _players.SetPhotoAsync(id, url, ct);
        return Ok(new { url });
    }

    [HttpPost("{id:int}/transfer")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Transfer(int id, TransferPlayerRequest request, CancellationToken ct)
    {
        try
        {
            return await _players.TransferAsync(id, request, CurrentUserId, ct) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpGet("{id:int}/history")]
    public async Task<IActionResult> History(int id, CancellationToken ct)
        => Ok(await _players.GetHistoryAsync(id, ct));

    [HttpGet("{id:int}/stats")]
    public async Task<IActionResult> Stats(int id, [FromQuery] int? seasonId = null, CancellationToken ct = default)
    {
        var stats = await _players.GetStatsAsync(id, seasonId, ct);
        return stats is null ? NotFound() : Ok(stats);
    }
}
