using FootballAcademy.Application.Common.Models;
using FootballAcademy.Application.DTOs;

namespace FootballAcademy.Application.Common.Interfaces;

/// <summary>
/// Abstraction over ASP.NET Identity so the Application layer can create users,
/// sign them in and issue tokens without referencing Infrastructure.
/// </summary>
public interface IIdentityService
{
    Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request, string role);
    Task<Result<AuthResponse>> LoginAsync(LoginRequest request);
    Task<Result<string>> CreateUserAsync(string email, string password, string fullName, string role);
    Task<bool> UserExistsAsync(string email);
    Task<string?> GetUserIdByEmailAsync(string email);
    Task<bool> AddRoleToUserAsync(string userId, string role);
    Task<Result<bool>> ChangePasswordAsync(string userId, string currentPassword, string newPassword);
    Task<bool> UpdatePhotoAsync(string userId, string photoUrl);
    Task<UserDto?> GetUserAsync(string userId);
    Task<List<UserDto>> GetUsersInRoleAsync(string role);
}
