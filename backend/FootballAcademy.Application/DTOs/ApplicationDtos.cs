using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Application.DTOs;

/// <summary>Public submission from the landing page (feature 2).</summary>
public record SubmitApplicationRequest(
    string ChildFirstName,
    string ChildLastName,
    DateTime ChildDateOfBirth,
    string? PreferredPosition,
    string? DominantFoot,
    string? PreviousClub,
    string ParentFullName,
    string ParentEmail,
    string ParentPhone,
    string? Address,
    string? City,
    string? Message);

public record ApplicationDto(
    int Id,
    string ChildFirstName,
    string ChildLastName,
    DateTime ChildDateOfBirth,
    int ChildAge,
    string? PreferredPosition,
    string? DominantFoot,
    string? PreviousClub,
    string ParentFullName,
    string ParentEmail,
    string ParentPhone,
    string? Address,
    string? City,
    string? Message,
    ApplicationStatus Status,
    string? ReviewNotes,
    DateTime? ReviewedAt,
    int? SuggestedAgeGroupId,
    int? CreatedPlayerId,
    DateTime CreatedAt);

/// <summary>Admin/trainer decision on an application.</summary>
public record ReviewApplicationRequest(
    ApplicationStatus Status,
    int? AgeGroupId,
    int? JerseyNumber,
    string? ReviewNotes);
