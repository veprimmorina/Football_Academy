using Azure.Identity;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using FootballAcademy.Application;
using FootballAcademy.Application.Services;

namespace FootballAcademy.Infrastructure.Services;

public class BlobStorageService : IBlobStorageService
{
    private readonly PlayerService playerService;
    private readonly BlobServiceClient _blobServiceClient;

    public BlobStorageService(PlayerService _playerService)
    {
        playerService = _playerService;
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

    public async Task<string> UploadAsync(int playerId, Stream stream, string fileName, string contentType)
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

        await playerService.UpdatePlayerPicture(blob.Uri.ToString(), playerId);

        return blob.Uri.ToString();
    }

    public async Task DeleteAsync(string fileName)
    {
        var container = _blobServiceClient.GetBlobContainerClient("images");

        var blob = container.GetBlobClient(fileName);

        await blob.DeleteIfExistsAsync();
    }
}