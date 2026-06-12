using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// Public application submitted from the landing page for a child to join the
/// academy (feature 2). Reviewed by an admin/trainer; on approval it becomes a
/// <see cref="Player"/> and a parent account.
/// </summary>
public class PlayerApplication : BaseEntity
{
    // Child
    public string ChildFirstName { get; set; } = string.Empty;
    public string ChildLastName { get; set; } = string.Empty;
    public DateTime ChildDateOfBirth { get; set; }
    public string? PreferredPosition { get; set; }
    public string? DominantFoot { get; set; }
    public string? PreviousClub { get; set; }

    // Parent / guardian
    public string ParentFullName { get; set; } = string.Empty;
    public string ParentEmail { get; set; } = string.Empty;
    public string ParentPhone { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? City { get; set; }

    public string? Message { get; set; }

    // Review workflow
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Pending;
    public string? ReviewNotes { get; set; }
    public string? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAt { get; set; }

    // Suggested age group on approval
    public int? SuggestedAgeGroupId { get; set; }

    // Set once the application is converted into a player.
    public int? CreatedPlayerId { get; set; }
}
