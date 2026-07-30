namespace FootballAcademy.Application
{
    public interface IBlobStorageService
    {
        Task<string> UploadAsync(int? id, Stream stream, string fileName, string contentType, Guid? coachId);
        Task DeleteAsync(string fileName);
    }
}
