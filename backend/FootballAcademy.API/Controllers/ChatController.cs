using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class ChatController : ApiControllerBase
{
    private readonly ChatService _service;
    public ChatController(ChatService service) => _service = service;

    [HttpGet("conversations")]
    public async Task<IActionResult> Conversations(CancellationToken ct)
        => Ok(await _service.GetForUserAsync(CurrentUserId, ct));

    [HttpPost("conversations")]
    public async Task<IActionResult> Start(StartConversationRequest request, CancellationToken ct)
        => Ok(await _service.StartAsync(request, CurrentUserId, ct));

    [HttpGet("conversations/{id:int}/messages")]
    public async Task<IActionResult> Messages(int id, CancellationToken ct)
        => Ok(await _service.GetMessagesAsync(id, CurrentUserId, ct));

    [HttpPost("messages")]
    public async Task<IActionResult> Send(SendMessageRequest request, CancellationToken ct)
    {
        var msg = await _service.SendAsync(request, CurrentUserId, ct);
        return msg is null ? Forbid() : Ok(msg);
    }

    /// <summary>
    /// Gjen ose krijon bisedën direkte me trajnerin e grupmoshës së fëmijës.
    /// Thirret nga prindi me një klikim — nuk kërkon parametra.
    /// </summary>
    [HttpPost("conversations/with-trainer")]
    [Authorize(Roles = $"{Roles.Parent},{Roles.Player}")]
    public async Task<IActionResult> WithTrainer(CancellationToken ct)
    {
        var convo = await _service.GetOrCreateWithTrainerAsync(CurrentUserId, ct);
        if (convo is null)
            return BadRequest(new { error = "Grupmoshës tënde nuk i është caktuar ndonjë trajner ende. Kontakto administratorin." });
        return Ok(convo);
    }
}
