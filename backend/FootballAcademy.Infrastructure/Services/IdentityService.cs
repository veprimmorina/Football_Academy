using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Models;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;

namespace FootballAcademy.Infrastructure.Services;

public class IdentityService : IIdentityService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IJwtTokenService _jwt;

    public IdentityService(UserManager<ApplicationUser> userManager, IJwtTokenService jwt)
    {
        _userManager = userManager;
        _jwt = jwt;
    }

    public async Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request, string role)
    {
        if (await _userManager.FindByEmailAsync(request.Email) is not null)
            return Result<AuthResponse>.Failure("Një llogari me këtë email ekziston tashmë.");

        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            FullName = request.FullName,
            PhoneNumber = request.Phone,
            EmailConfirmed = true
        };

        var created = await _userManager.CreateAsync(user, request.Password);
        if (!created.Succeeded)
            return Result<AuthResponse>.Failure(string.Join("; ", created.Errors.Select(e => e.Description)));

        await _userManager.AddToRoleAsync(user, role);
        return Result<AuthResponse>.Success(await BuildAuthResponse(user));
    }

    public async Task<Result<AuthResponse>> LoginAsync(LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null || !await _userManager.CheckPasswordAsync(user, request.Password))
            return Result<AuthResponse>.Failure("Email ose fjalëkalim i pasaktë.");

        if (!user.IsActive)
            return Result<AuthResponse>.Failure("Llogaria juaj është çaktivizuar.");

        return Result<AuthResponse>.Success(await BuildAuthResponse(user));
    }

    public async Task<Result<string>> CreateUserAsync(string email, string password, string fullName, string role)
    {
        if (await _userManager.FindByEmailAsync(email) is { } existing)
            return Result<string>.Success(existing.Id);   // idempotent: reuse existing

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FullName = fullName,
            EmailConfirmed = true
        };
        var created = await _userManager.CreateAsync(user, password);
        if (!created.Succeeded)
            return Result<string>.Failure(string.Join("; ", created.Errors.Select(e => e.Description)));

        await _userManager.AddToRoleAsync(user, role);
        return Result<string>.Success(user.Id);
    }

    public async Task<bool> UserExistsAsync(string email) =>
        await _userManager.FindByEmailAsync(email) is not null;

    public async Task<string?> GetUserIdByEmailAsync(string email) =>
        (await _userManager.FindByEmailAsync(email))?.Id;

    public async Task<bool> AddRoleToUserAsync(string userId, string role)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return false;
        if (await _userManager.IsInRoleAsync(user, role)) return true;
        var result = await _userManager.AddToRoleAsync(user, role);
        return result.Succeeded;
    }

    public async Task<ApplicationUser> GetUserById(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId);

        return user;
    }

    public async Task<Result<bool>> ChangePasswordAsync(string userId, string currentPassword, string newPassword)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return Result<bool>.Failure("Përdoruesi nuk u gjet.");

        var changed = await _userManager.ChangePasswordAsync(user, currentPassword, newPassword);
        if (!changed.Succeeded)
            return Result<bool>.Failure(string.Join("; ", changed.Errors.Select(e => e.Description)));

        return Result<bool>.Success(true);
    }

    public async Task<bool> UpdatePhotoAsync(string userId, string photoUrl)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return false;
        user.PhotoUrl = photoUrl;
        await _userManager.UpdateAsync(user);
        return true;
    }

    public async Task<UserDto?> GetUserAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return null;
        var roles = await _userManager.GetRolesAsync(user);
        return new UserDto(user.Id, user.Email!, user.FullName, user.PhoneNumber, roles.ToList(), user.IsActive, user.PhotoUrl);
    }

    public async Task<List<UserDto>> GetUsersInRoleAsync(string role)
    {
        var users = await _userManager.GetUsersInRoleAsync(role);
        return users.Select(u => new UserDto(u.Id, u.Email!, u.FullName, u.PhoneNumber, new[] { role }, u.IsActive, u.PhotoUrl)).ToList();
    }

    private async Task<AuthResponse> BuildAuthResponse(ApplicationUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var token = _jwt.CreateToken(user.Id, user.Email!, user.FullName, roles);
        return new AuthResponse(token, user.Id, user.Email!, user.FullName, roles.ToList(), user.PhotoUrl);
    }
}
