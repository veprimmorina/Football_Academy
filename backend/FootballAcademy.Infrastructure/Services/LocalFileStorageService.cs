using FootballAcademy.Application.Common.Interfaces;
using Microsoft.AspNetCore.Hosting;

namespace FootballAcademy.Infrastructure.Services;

/// <summary>
/// Stores uploads under wwwroot/uploads and returns a web-relative URL.
/// Suitable for a single-server deployment; swap for blob storage at scale.
/// </summary>
public class LocalFileStorageService : IFileStorageService
{
    private readonly IWebHostEnvironment _env;

    public LocalFileStorageService(IWebHostEnvironment env) => _env = env;

    public async Task<string> SaveAsync(Stream content, string fileName, string folder, CancellationToken ct = default)
    {
        var root = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
        var dir = Path.Combine(root, "uploads", folder);
        Directory.CreateDirectory(dir);

        var ext = Path.GetExtension(fileName);
        var safeName = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(dir, safeName);

        await using (var fs = new FileStream(fullPath, FileMode.Create))
            await content.CopyToAsync(fs, ct);

        return $"/uploads/{folder}/{safeName}";
    }

    public Task DeleteAsync(string url, CancellationToken ct = default)
    {
        var root = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
        var relative = url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var fullPath = Path.Combine(root, relative);
        if (File.Exists(fullPath)) File.Delete(fullPath);
        return Task.CompletedTask;
    }
}
