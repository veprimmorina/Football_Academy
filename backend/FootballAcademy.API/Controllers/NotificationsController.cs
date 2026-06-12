using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class NotificationsController : ApiControllerBase
{
    private readonly NotificationQueryService _service;
    public NotificationsController(NotificationQueryService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] bool unreadOnly = false, CancellationToken ct = default)
        => Ok(await _service.GetForUserAsync(CurrentUserId, unreadOnly, ct));

    [HttpGet("unread-count")]
    public async Task<IActionResult> UnreadCount(CancellationToken ct)
        => Ok(new { count = await _service.GetUnreadCountAsync(CurrentUserId, ct) });

    [HttpPost("{id:int}/read")]
    public async Task<IActionResult> MarkRead(int id, CancellationToken ct)
    {
        await _service.MarkReadAsync(id, CurrentUserId, ct);
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        await _service.MarkAllReadAsync(CurrentUserId, ct);
        return NoContent();
    }

    /// <summary>Broadcast a notification (feature 8).</summary>
    [HttpPost("send")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
    public async Task<IActionResult> Send(SendNotificationRequest request, CancellationToken ct)
    {
        await _service.SendAsync(request, CurrentUserId, ct);
        return NoContent();
    }
}
