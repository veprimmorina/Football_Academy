using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public abstract class ApiControllerBase : ControllerBase
{
    protected string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("Përdoruesi nuk është i autentikuar.");

    protected string? CurrentUserIdOrNull => User.FindFirstValue(ClaimTypes.NameIdentifier);
}
