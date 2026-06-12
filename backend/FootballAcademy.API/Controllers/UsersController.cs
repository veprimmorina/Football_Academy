using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize(Roles = $"{Roles.Admin},{Roles.Trainer}")]
public class UsersController : ApiControllerBase
{
    private readonly IIdentityService _identity;
    public UsersController(IIdentityService identity) => _identity = identity;

    /// <summary>List users in a role (e.g. trainers, parents) for assignment dropdowns.</summary>
    [HttpGet]
    public async Task<IActionResult> GetByRole([FromQuery] string role, CancellationToken ct)
    {
        if (!Roles.All.Contains(role)) return BadRequest(new { error = "Rol i panjohur." });
        return Ok(await _identity.GetUsersInRoleAsync(role));
    }
}
