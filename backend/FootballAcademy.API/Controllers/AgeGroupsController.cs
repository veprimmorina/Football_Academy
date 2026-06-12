using Microsoft.AspNetCore.Mvc;
using FootballAcademy.Application.DTOs;
using Microsoft.AspNetCore.Authorization;
using FootballAcademy.Application.Services;
using FootballAcademy.Application.Common.Constants;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class AgeGroupsController : ApiControllerBase
{
    private readonly AgeGroupService _service;
    public AgeGroupsController(AgeGroupService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) => Ok(await _service.GetAllAsync(ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var g = await _service.GetByIdAsync(id, ct);
        return g is null ? NotFound() : Ok(g);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Create(CreateAgeGroupRequest request, CancellationToken ct)
    {
        var g = await _service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = g.Id }, g);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Update(int id, CreateAgeGroupRequest request, CancellationToken ct)
        => await _service.UpdateAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        try { return await _service.DeleteAsync(id, ct) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return BadRequest(new { error = ex.Message }); }
    }

    /// <summary>Cakton trajnerin kryesor për grupmoshën (Admin).</summary>
    [HttpPut("{id:int}/trainer")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> AssignTrainer(int id, [FromBody] AssignTrainerRequest request, CancellationToken ct)
        => await _service.AssignTrainerAsync(id, request.TrainerUserId, ct) ? NoContent() : NotFound();

    /// <summary>Grupmoshat e caktuara tek trajneri i kyçur.</summary>
    [HttpGet("mine")]
    [Authorize(Roles = Roles.Trainer)]
    public async Task<IActionResult> Mine(CancellationToken ct)
        => Ok(await _service.GetByTrainerAsync(CurrentUserId, ct));
}

public record AssignTrainerRequest(string? TrainerUserId);
