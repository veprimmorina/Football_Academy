using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class PushNotificationsController : ApiControllerBase
{
    private readonly PushSubscriptionService _service;

    public PushNotificationsController(PushSubscriptionService service) => _service = service;

    [AllowAnonymous]
    [HttpGet("public-key")]
    public async Task<IActionResult> PublicKey(CancellationToken ct)
        => Ok(await _service.GetPublicKeyAsync(ct));

    [HttpPost("subscribe")]
    public async Task<IActionResult> Subscribe(PushSubscriptionRequest request, CancellationToken ct)
    {
        await _service.SubscribeAsync(CurrentUserId, request, Request.Headers["User-Agent"].ToString(), ct);
        return NoContent();
    }

    [HttpPost("unsubscribe")]
    public async Task<IActionResult> Unsubscribe(PushSubscriptionRequest request, CancellationToken ct)
    {
        await _service.UnsubscribeAsync(CurrentUserId, request.Endpoint, ct);
        return NoContent();
    }
}