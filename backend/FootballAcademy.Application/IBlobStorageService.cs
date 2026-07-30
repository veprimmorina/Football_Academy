namespace FootballAcademy.Application
{
    public interface IBlobStorageService
    {
        Task<string> UploadAsync(int playerId, Stream stream, string fileName, string contentType);
        Task DeleteAsync(string fileName);
    }
}
