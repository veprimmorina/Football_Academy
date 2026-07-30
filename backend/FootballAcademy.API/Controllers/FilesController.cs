using FootballAcademy.Application;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[ApiController]
[Route("api/files")]
public class FilesController : ControllerBase
{
    private readonly IBlobStorageService _blobStorageService;

    public FilesController(IBlobStorageService blobStorageService)
    {
        _blobStorageService = blobStorageService;
    }

    [HttpPost("upload")]
    public async Task<IActionResult> Upload(IFormFile file, [FromQuery] int? playerId, [FromQuery] Guid? coachId)
    {
        if (file == null || file.Length == 0)
            return BadRequest("File is empty");

        var fileName = $"{Guid.NewGuid()}_{file.FileName}";

        await using var stream = file.OpenReadStream();

        var url = await _blobStorageService.UploadAsync(
            playerId,
            stream,
            fileName,
            file.ContentType,
            coachId);

        return Ok(new
        {
            url
        });
    }
}