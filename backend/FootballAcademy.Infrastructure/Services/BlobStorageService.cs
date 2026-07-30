using Azure.Identity;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using FootballAcademy.Application;
using FootballAcademy.Application.Services;
using FootballAcademy.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;

namespace FootballAcademy.Infrastructure.Services;

public class BlobStorageService : IBlobStorageService
{
    private readonly PlayerService playerService;
    private readonly BlobServiceClient _blobServiceClient;
    private readonly UserManager<ApplicationUser> _userManager;

    public BlobStorageService(PlayerService _playerService, UserManager<ApplicationUser> userManager)
    {
        playerService = _playerService;
        _userManager = userManager;
        _blobServiceClient = new BlobServiceClient(
            new Uri("https://footballacademystorage.blob.core.windows.net"),
            new DefaultAzureCredential());
    }

    public BlobStorageService()
    {
        _blobServiceClient = new BlobServiceClient(
            new Uri("https://footballacademystorage.blob.core.windows.net"),
            new DefaultAzureCredential());
    }

    public async Task<string> UploadAsync(int? id, Stream stream, string fileName, string contentType, Guid? coachId)
    {
        var container = _blobServiceClient.GetBlobContainerClient("images");

        await container.CreateIfNotExistsAsync();

        var blob = container.GetBlobClient(fileName);

        await blob.UploadAsync(
            stream,
            new BlobHttpHeaders
            {
                ContentType = contentType
            });

        if(id != null && coachId != null)
        {
            return "";
        }
        else if(id != null)
        {
            await playerService.UpdatePlayerPicture(blob.Uri.ToString(), id.Value);
        }
        else if (coachId != null)
        {
            var coach = await _userManager.FindByIdAsync(coachId.ToString());

            coach.PhotoUrl = blob.Uri.ToString();

            await playerService.SaveChangesAsync();
        }

        return blob.Uri.ToString();
    }

    public async Task DeleteAsync(string fileName)
    {
        var container = _blobServiceClient.GetBlobContainerClient("images");

        var blob = container.GetBlobClient(fileName);

        await blob.DeleteIfExistsAsync();
    }
}