using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class TrainingService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;

    public TrainingService(IApplicationDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    public async Task<List<TrainingSessionDto>> GetUpcomingAsync(int? ageGroupId, CancellationToken ct = default)
    {
        var query = _db.TrainingSessions.Include(t => t.AgeGroup)
            .Where(t => t.StartTime >= DateTime.UtcNow.Date && !t.IsCancelled);
        if (ageGroupId is not null) query = query.Where(t => t.AgeGroupId == ageGroupId);

        var sessions = await query.OrderBy(t => t.StartTime).ToListAsync(ct);
        return sessions.Select(MapWithCounts).ToList();
    }

    /// <summary>
    /// Stërvitjet e ardhshme vetëm për grupmoshat ku ka fëmijë prindi/lojtari.
    /// Prindi + lojtari shohin vetëm grupin e vet.
    /// </summary>
    public async Task<List<TrainingSessionDto>> GetForParentAsync(string parentUserId, CancellationToken ct = default)
    {
        var ageGroupIds = await _db.Players
            .Where(p => (p.ParentUserId == parentUserId || p.UserId == parentUserId)
                        && p.Status == PlayerStatus.Active)
            .Select(p => p.AgeGroupId)
            .Distinct()
            .ToListAsync(ct);

        var sessions = await _db.TrainingSessions
            .Include(t => t.AgeGroup)
            .Include(t => t.Confirmations)
            .Where(t => ageGroupIds.Contains(t.AgeGroupId) && t.StartTime >= DateTime.UtcNow.Date && !t.IsCancelled)
            .OrderBy(t => t.StartTime)
            .ToListAsync(ct);

        return sessions.Select(MapWithCounts).ToList();
    }

    /// <summary>Stërvitjet e grupmoshave që trajneri ka caktuar.</summary>
    public async Task<List<TrainingSessionDto>> GetForTrainerAsync(string trainerUserId, CancellationToken ct = default)
    {
        var ageGroupIds = await _db.AgeGroups
            .Where(g => g.HeadCoachUserId == trainerUserId)
            .Select(g => g.Id)
            .ToListAsync(ct);

        var sessions = await _db.TrainingSessions
            .Include(t => t.AgeGroup)
            .Include(t => t.Confirmations)
            .Where(t => ageGroupIds.Contains(t.AgeGroupId) && t.StartTime >= DateTime.UtcNow.Date && !t.IsCancelled)
            .OrderBy(t => t.StartTime)
            .ToListAsync(ct);

        return sessions.Select(MapWithCounts).ToList();
    }

    public async Task<List<TrainingSessionDto>> GetByRangeAsync(DateTime from, DateTime to, int? ageGroupId, CancellationToken ct = default)
    {
        var query = _db.TrainingSessions.Include(t => t.AgeGroup)
            .Where(t => t.StartTime >= from && t.StartTime <= to);
        if (ageGroupId is not null) query = query.Where(t => t.AgeGroupId == ageGroupId);
        var sessions = await query.OrderBy(t => t.StartTime).ToListAsync(ct);
        return sessions.Select(MapWithCounts).ToList();
    }

    public async Task<TrainingSessionDto?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var s = await _db.TrainingSessions.Include(t => t.AgeGroup).Include(t => t.Confirmations)
            .FirstOrDefaultAsync(t => t.Id == id, ct);
        return s is null ? null : MapWithCounts(s);
    }

    public async Task<TrainingSessionDto> CreateAsync(CreateTrainingRequest req, string? trainerUserId, CancellationToken ct = default)
    {
        var session = new TrainingSession
        {
            Title = req.Title,
            Description = req.Description,
            StartTime = req.StartTime,
            EndTime = req.EndTime,
            Location = req.Location,
            Focus = req.Focus,
            AgeGroupId = req.AgeGroupId,
            TrainerUserId = trainerUserId
        };
        _db.TrainingSessions.Add(session);
        await _db.SaveChangesAsync(ct);

        await _notifications.NotifyAgeGroupAsync(req.AgeGroupId, NotificationType.Training,
            "Stërvitje e re", $"{req.Title} më {req.StartTime:dd/MM/yyyy HH:mm} në {req.Location}.",
            $"/trainings/{session.Id}", trainerUserId, ct);

        return (await GetByIdAsync(session.Id, ct))!;
    }

    public async Task<bool> UpdateAsync(int id, UpdateTrainingRequest req, CancellationToken ct = default)
    {
        var s = await _db.TrainingSessions.FindAsync(new object[] { id }, ct);
        if (s is null) return false;

        var rescheduled = s.StartTime != req.StartTime || s.Location != req.Location;
        s.Title = req.Title;
        s.Description = req.Description;
        s.StartTime = req.StartTime;
        s.EndTime = req.EndTime;
        s.Location = req.Location;
        s.Focus = req.Focus;
        s.IsCancelled = req.IsCancelled;
        await _db.SaveChangesAsync(ct);

        if (req.IsCancelled)
            await _notifications.NotifyAgeGroupAsync(s.AgeGroupId, NotificationType.ScheduleChange,
                "Stërvitje e anuluar", $"{s.Title} më {s.StartTime:dd/MM/yyyy HH:mm} u anulua.", null, s.TrainerUserId, ct);
        else if (rescheduled)
            await _notifications.NotifyAgeGroupAsync(s.AgeGroupId, NotificationType.ScheduleChange,
                "Ndryshim orari", $"{s.Title} është rcaktuar për {s.StartTime:dd/MM/yyyy HH:mm} në {s.Location}.", null, s.TrainerUserId, ct);

        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var s = await _db.TrainingSessions.FindAsync(new object[] { id }, ct);
        if (s is null) return false;
        _db.TrainingSessions.Remove(s);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> ConfirmAsync(int sessionId, ConfirmTrainingRequest req, CancellationToken ct = default)
    {
        var session = await _db.TrainingSessions.FindAsync(new object[] { sessionId }, ct);
        if (session is null) return false;

        var conf = await _db.TrainingConfirmations
            .FirstOrDefaultAsync(c => c.TrainingSessionId == sessionId && c.PlayerId == req.PlayerId, ct);
        if (conf is null)
        {
            conf = new TrainingConfirmation { TrainingSessionId = sessionId, PlayerId = req.PlayerId };
            _db.TrainingConfirmations.Add(conf);
        }
        conf.Status = req.Status;
        conf.Note = req.Note;
        conf.RespondedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<List<TrainingConfirmationDto>> GetConfirmationsAsync(int sessionId, CancellationToken ct = default) =>
        await _db.TrainingConfirmations
            .Where(c => c.TrainingSessionId == sessionId)
            .Select(c => new TrainingConfirmationDto(c.PlayerId, c.Player!.FirstName + " " + c.Player.LastName, c.Status, c.Note))
            .ToListAsync(ct);

    /// <summary>
    /// Ruan attendance + shënimet e trajnerit në një operacion (buton "Ruaj të gjitha").
    /// Mund të thirret në çdo kohë — ndryshimet mbivendosin të dhënat ekzistuese.
    /// </summary>
    public async Task<TrainingSessionDto?> SaveSessionSummaryAsync(
        int sessionId,
        SaveSessionSummaryRequest req,
        string? recordedByUserId,
        CancellationToken ct = default)
    {
        var session = await _db.TrainingSessions
            .Include(t => t.AgeGroup)
            .Include(t => t.Confirmations)
            .FirstOrDefaultAsync(t => t.Id == sessionId, ct);
        if (session is null) return null;

        // 1. Ruaj shënimet e trajnerit.
        session.TrainerNotes = req.TrainerNotes;

        // 2. Ruaj / përditëso attendance (upsert).
        var existing = await _db.AttendanceRecords
            .Where(a => a.TrainingSessionId == sessionId)
            .ToListAsync(ct);

        foreach (var entry in req.Attendance)
        {
            var record = existing.FirstOrDefault(a => a.PlayerId == entry.PlayerId);
            if (record is null)
            {
                record = new AttendanceRecord
                {
                    TrainingSessionId = sessionId,
                    PlayerId          = entry.PlayerId,
                    RecordedByUserId  = recordedByUserId
                };
                _db.AttendanceRecords.Add(record);
            }
            record.Status        = entry.Status;
            record.AbsenceReason = entry.AbsenceReason;
        }

        await _db.SaveChangesAsync(ct);
        return MapWithCounts(session);
    }

    private static TrainingSessionDto MapWithCounts(TrainingSession s)
    {
        var confirmed = s.Confirmations?.Count(c => c.Status == ConfirmationStatus.Attending) ?? 0;
        var declined = s.Confirmations?.Count(c => c.Status == ConfirmationStatus.NotAttending) ?? 0;
        return s.ToDto(confirmed, declined);
    }
}
