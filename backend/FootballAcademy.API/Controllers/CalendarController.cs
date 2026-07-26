using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class CalendarController : ApiControllerBase
{
    private readonly CalendarService _service;
    public CalendarController(CalendarService service) => _service = service;

    /// <summary>Unified feed of events, trainings and matches (feature 9).</summary>
    [HttpGet]
    public async Task<IActionResult> Feed([FromQuery] DateTime from, [FromQuery] DateTime to, [FromQuery] int? ageGroupId, CancellationToken ct)
    {
        var userId = User.IsInRole(Roles.Admin) || User.IsInRole(Roles.Trainer) ? null : CurrentUserId;
        return Ok(await _service.GetFeedAsync(from, to, ageGroupId, userId, ct));
    }

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Create(CreateCalendarEventRequest request, CancellationToken ct)
        => Ok(await _service.CreateAsync(request, CurrentUserId, ct));

    [HttpDelete("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await _service.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
