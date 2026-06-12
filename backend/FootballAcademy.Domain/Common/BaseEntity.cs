namespace FootballAcademy.Domain.Common;

/// <summary>
/// Base for all persisted entities. Provides an identity and audit timestamps.
/// </summary>
public abstract class BaseEntity
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
