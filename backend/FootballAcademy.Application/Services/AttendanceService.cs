using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class AttendanceService
{
    private readonly IApplicationDbContext _db;
    public AttendanceService(IApplicationDbContext db) => _db = db;

    /// <summary>Records (or updates) attendance for a session in one batch (feature 4).</summary>
    public async Task<bool> RecordAsync(RecordAttendanceRequest req, string? recordedBy, CancellationToken ct = default)
    {
        var session = await _db.TrainingSessions.FindAsync(new object[] { req.TrainingSessionId }, ct);
        if (session is null) return false;

        var existing = await _db.AttendanceRecords
            .Where(a => a.TrainingSessionId == req.TrainingSessionId)
            .ToListAsync(ct);

        foreach (var entry in req.Entries)
        {
            var record = existing.FirstOrDefault(a => a.PlayerId == entry.PlayerId);
            if (record is null)
            {
                record = new AttendanceRecord
                {
                    TrainingSessionId = req.TrainingSessionId,
                    PlayerId = entry.PlayerId,
                    RecordedByUserId = recordedBy
                };
                _db.AttendanceRecords.Add(record);
            }
            record.Status = entry.Status;
            record.AbsenceReason = entry.AbsenceReason;
        }
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<List<AttendanceRecordDto>> GetForSessionAsync(int sessionId, CancellationToken ct = default) =>
        await _db.AttendanceRecords
            .Where(a => a.TrainingSessionId == sessionId)
            .Select(a => new AttendanceRecordDto(
                a.Id, a.PlayerId, a.Player!.FirstName + " " + a.Player.LastName,
                a.TrainingSessionId, a.TrainingSession!.Title, a.TrainingSession.StartTime,
                a.Status, a.AbsenceReason))
            .ToListAsync(ct);

    public async Task<List<AttendanceRecordDto>> GetForPlayerAsync(int playerId, CancellationToken ct = default) =>
        await _db.AttendanceRecords
            .Where(a => a.PlayerId == playerId && !a.TrainingSession!.IsCancelled && a.TrainingSession!.StartTime >= a.Player!.JoinDate)
            .OrderByDescending(a => a.TrainingSession!.StartTime)
            .Select(a => new AttendanceRecordDto(
                a.Id, a.PlayerId, a.Player!.FirstName + " " + a.Player.LastName,
                a.TrainingSessionId, a.TrainingSession!.Title, a.TrainingSession.StartTime,
                a.Status, a.AbsenceReason))
            .ToListAsync(ct);

    /// <summary>Monthly attendance report for a player (feature 4).</summary>
    public async Task<AttendanceSummaryDto?> GetSummaryAsync(int playerId, int? year, int? month, CancellationToken ct = default)
    {
        var player = await _db.Players.FirstOrDefaultAsync(p => p.Id == playerId, ct);
        if (player is null) return null;

        var query = _db.AttendanceRecords.Where(a => a.PlayerId == playerId && !a.TrainingSession!.IsCancelled && a.TrainingSession!.StartTime >= a.Player!.JoinDate);
        if (year is not null) query = query.Where(a => a.TrainingSession!.StartTime.Year == year);
        if (month is not null) query = query.Where(a => a.TrainingSession!.StartTime.Month == month);

        var records = await query.ToListAsync(ct);
        var total = records.Count;
        var present = records.Count(r => r.Status == AttendanceStatus.Present);
        var late = records.Count(r => r.Status == AttendanceStatus.Late);
        var absent = records.Count(r => r.Status == AttendanceStatus.Absent);
        var excused = records.Count(r => r.Status == AttendanceStatus.Excused);
        var pct = total > 0 ? Math.Round((present + late) * 100.0 / total, 1) : 0;

        return new AttendanceSummaryDto(player.Id, player.FullName, total, present, absent, late, excused, pct);
    }
}
