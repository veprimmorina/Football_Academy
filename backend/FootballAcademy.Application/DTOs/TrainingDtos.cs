using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Application.DTOs;

public record TrainingSessionDto(
    int Id,
    string Title,
    string? Description,
    DateTime StartTime,
    DateTime EndTime,
    string Location,
    string? Focus,
    int AgeGroupId,
    string? AgeGroupName,
    string? TrainerUserId,
    bool IsCancelled,
    bool IsClosed,
    int ConfirmedCount,
    int DeclinedCount,
    string? TrainerNotes);     // shënimet e trajnerit pas stërvitjes

public record CreateTrainingRequest(
    string Title,
    string? Description,
    DateTime StartTime,
    DateTime EndTime,
    string Location,
    string? Focus,
    int AgeGroupId);

public record UpdateTrainingRequest(
    string Title,
    string? Description,
    DateTime StartTime,
    DateTime EndTime,
    string Location,
    string? Focus,
    bool IsCancelled);

public record ConfirmTrainingRequest(int PlayerId, ConfirmationStatus Status, string? Note);

public record TrainingConfirmationDto(
    int PlayerId,
    string PlayerName,
    ConfirmationStatus Status,
    string? Note);

// ---- Attendance (feature 4) ----

public record AttendanceEntryDto(int PlayerId, AttendanceStatus Status, string? AbsenceReason);

public record RecordAttendanceRequest(int TrainingSessionId, List<AttendanceEntryDto> Entries);

/// <summary>
/// Ruajtja e attendance + shënimeve të trajnerit në një kërkesë (buton "Ruaj të gjitha").
/// Mund të thirret çdo herë — ndryshimet mbivendosin të dhënat ekzistuese.
/// </summary>
public record SaveSessionSummaryRequest(
    List<AttendanceEntryDto> Attendance,
    string? TrainerNotes);

public record AttendanceRecordDto(
    int Id,
    int PlayerId,
    string PlayerName,
    int TrainingSessionId,
    string TrainingTitle,
    DateTime SessionDate,
    AttendanceStatus Status,
    string? AbsenceReason);

public record AttendanceSummaryDto(
    int PlayerId,
    string PlayerName,
    int TotalSessions,
    int Present,
    int Absent,
    int Late,
    int Excused,
    double AttendancePercentage);
