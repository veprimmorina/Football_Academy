using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using FootballAcademy.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class ApplicationsController : ApiControllerBase
{
    private readonly ApplicationService _service;
    public ApplicationsController(ApplicationService service) => _service = service;

    /// <summary>Public application form from the landing page (feature 2).</summary>
    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Submit(SubmitApplicationRequest request, CancellationToken ct)
        => Ok(await _service.SubmitAsync(request, ct));

    [HttpGet]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> GetPaged(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20,
        [FromQuery] ApplicationStatus? status = null, CancellationToken ct = default)
        => Ok(await _service.GetPagedAsync(page, pageSize, status, ct));

    [HttpGet("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var app = await _service.GetByIdAsync(id, ct);
        return app is null ? NotFound() : Ok(app);
    }

    /// <summary>Approve / reject / waitlist an application (feature 2).</summary>
    [HttpPost("{id:int}/review")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Review(int id, ReviewApplicationRequest request, CancellationToken ct)
    {
        var result = await _service.ReviewAsync(id, request, CurrentUserId, ct);
        return result.Succeeded
            ? Ok(new { tempPassword = result.Data })
            : BadRequest(new { error = result.Error });
    }
}
