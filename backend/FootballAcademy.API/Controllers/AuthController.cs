using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

public class AuthController : ApiControllerBase
{
    private readonly IIdentityService _identity;
    public AuthController(IIdentityService identity) => _identity = identity;

    /// <summary>Public self-registration as a Parent.</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var result = await _identity.RegisterAsync(request, Roles.Parent);
        return result.Succeeded ? Ok(result.Data) : BadRequest(new { error = result.Error });
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var result = await _identity.LoginAsync(request);
        return result.Succeeded ? Ok(result.Data) : Unauthorized(new { error = result.Error });
    }

    /// <summary>Admin-only creation of trainer / admin / parent accounts.</summary>
    [HttpPost("users")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest request)
    {
        var result = await _identity.RegisterAsync(
            new RegisterRequest(request.Email, request.Password, request.FullName, request.Phone), request.Role);
        return result.Succeeded ? Ok(result.Data) : BadRequest(new { error = result.Error });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var user = await _identity.GetUserAsync(CurrentUserId);
        return user is null ? NotFound() : Ok(user);
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        if (request.NewPassword != request.ConfirmNewPassword)
            return BadRequest(new { error = "Fjalëkalimi i ri nuk përputhet me konfirmimin." });

        var result = await _identity.ChangePasswordAsync(CurrentUserId, request.CurrentPassword, request.NewPassword);
        return result.Succeeded ? Ok(new { message = "Fjalëkalimi u ndryshua me sukses." }) : BadRequest(new { error = result.Error });
    }

    /// <summary>Admin ngarkon foto profili për çdo përdorues.</summary>
    [HttpPost("users/{userId}/photo")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> UploadUserPhoto(
        string userId,
        IFormFile file,
        [FromServices] Application.Common.Interfaces.IFileStorageService files,
        CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { error = "Skedari mungon." });
        var target = await _identity.GetUserAsync(userId);
        if (target is null) return NotFound();
        await using var stream = file.OpenReadStream();
        var url = await files.SaveAsync(stream, file.FileName, "profiles", ct);
        await _identity.UpdatePhotoAsync(userId, url);
        return Ok(new { photoUrl = url });
    }
}

public record CreateUserRequest(string Email, string Password, string FullName, string? Phone, string Role);
public record ChangePasswordRequest(string CurrentPassword, string NewPassword, string ConfirmNewPassword);
