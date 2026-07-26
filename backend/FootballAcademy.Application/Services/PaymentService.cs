using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

public class PaymentService
{
    private readonly IApplicationDbContext _db;
    private readonly INotificationService _notifications;

    public PaymentService(IApplicationDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    // ── Queries ────────────────────────────────────────────────────────────────

    public async Task<List<PaymentDto>> GetForPlayerAsync(int playerId, CancellationToken ct = default) =>
        await _db.Payments.Where(p => p.PlayerId == playerId)
            .OrderByDescending(p => p.PeriodYear).ThenByDescending(p => p.PeriodMonth)
            .Select(p => new PaymentDto(p.Id, p.PlayerId,
                p.Player!.FirstName + " " + p.Player.LastName,
                p.Amount, p.Currency, p.PeriodYear, p.PeriodMonth,
                p.Status, p.DueDate, p.PaidAt, p.Method, p.Notes))
            .ToListAsync(ct);

    public async Task<List<PaymentDto>> GetByStatusAsync(PaymentStatus? status, int? ageGroupId = null, int? month = null, int? year = null, CancellationToken ct = default)
    {
        var query = _db.Payments.AsQueryable();
        if (status is not null) query = query.Where(p => p.Status == status);
        if (ageGroupId is not null) query = query.Where(p => p.Player!.AgeGroupId == ageGroupId);
        if (month is not null) query = query.Where(p => p.PeriodMonth == month);
        if (year is not null) query = query.Where(p => p.PeriodYear == year);
        return await query.OrderBy(p => p.DueDate)
            .Select(p => new PaymentDto(p.Id, p.PlayerId,
                p.Player!.FirstName + " " + p.Player.LastName,
                p.Amount, p.Currency, p.PeriodYear, p.PeriodMonth,
                p.Status, p.DueDate, p.PaidAt, p.Method, p.Notes))
            .ToListAsync(ct);
    }

    public async Task<PaymentAdminStatsDto> GetAdminStatsAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var payments = await _db.Payments
            .Select(p => new { p.Status, p.Amount, p.PaidAt })
            .ToListAsync(ct);

        return new PaymentAdminStatsDto(
            TotalCount:           payments.Count,
            PendingCount:         payments.Count(p => p.Status == PaymentStatus.Pending),
            OverdueCount:         payments.Count(p => p.Status == PaymentStatus.Overdue),
            PaidCount:            payments.Count(p => p.Status == PaymentStatus.Paid),
            PendingAmount:        payments.Where(p => p.Status == PaymentStatus.Pending).Sum(p => p.Amount),
            OverdueAmount:        payments.Where(p => p.Status == PaymentStatus.Overdue).Sum(p => p.Amount),
            PaidThisMonthAmount:  payments
                .Where(p => p.Status == PaymentStatus.Paid
                         && p.PaidAt.HasValue
                         && p.PaidAt.Value.Year  == now.Year
                         && p.PaidAt.Value.Month == now.Month)
                .Sum(p => p.Amount),
            PaidThisYearAmount: payments
                .Where(p => p.Status == PaymentStatus.Paid
                         && p.PaidAt.HasValue
                         && p.PaidAt.Value.Year == now.Year)
                .Sum(p => p.Amount));
    }

    /// <summary>
    /// Returns months for a given player + year, starting from the player's JoinDate.
    /// Months before JoinDate are excluded. If year &lt; joinYear, returns empty list.
    /// </summary>
    public async Task<PaymentYearSummaryDto?> GetYearSummaryAsync(int playerId, int year, CancellationToken ct = default)
    {
        var player = await _db.Players.FindAsync(new object[] { playerId }, ct);
        if (player is null) return null;

        var joinDate  = player.JoinDate;
        int joinYear  = joinDate.Year;
        int joinMonth = joinDate.Month;

        // Determine which months are "active" for this player in the requested year
        int startMonth = year > joinYear ? 1 : (year == joinYear ? joinMonth : 13);

        var rows = await _db.Payments
            .Where(p => p.PlayerId == playerId && p.PeriodYear == year)
            .ToListAsync(ct);

        // Build the list — only months in [startMonth..12]; others get a null-status slot
        var monthSlots = Enumerable.Range(1, 12).Select(m =>
        {
            if (m < startMonth)
                return new MonthStatusDto(m, null, null, null, null, null); // before join — hidden

            var row = rows.FirstOrDefault(p => p.PeriodMonth == m);
            return new MonthStatusDto(
                Month:     m,
                Status:    row?.Status.ToString(),
                Amount:    row?.Amount,
                Currency:  row?.Currency,
                PaidAt:    row?.PaidAt,
                PaymentId: row?.Id);
        }).ToList();

        // Only count rows that belong to active months
        var activeRows = rows.Where(p => p.PeriodMonth >= startMonth).ToList();

        return new PaymentYearSummaryDto(
            PlayerId:      playerId,
            PlayerName:    player.FullName,
            Year:          year,
            JoinDate:      joinDate,
            Months:        monthSlots,
            PaidCount:     activeRows.Count(p => p.Status == PaymentStatus.Paid),
            PendingCount:  activeRows.Count(p => p.Status == PaymentStatus.Pending),
            OverdueCount:  activeRows.Count(p => p.Status == PaymentStatus.Overdue),
            WaivedCount:   activeRows.Count(p => p.Status == PaymentStatus.Waived),
            TotalInvoiced: activeRows.Sum(p => p.Amount),
            TotalPaid:     activeRows.Where(p => p.Status == PaymentStatus.Paid).Sum(p => p.Amount),
            TotalPending:  activeRows.Where(p => p.Status == PaymentStatus.Pending).Sum(p => p.Amount),
            TotalOverdue:  activeRows.Where(p => p.Status == PaymentStatus.Overdue).Sum(p => p.Amount));
    }

    // ── Commands ───────────────────────────────────────────────────────────────

    public async Task<PaymentDto?> CreateAsync(CreatePaymentRequest req, string? userId, CancellationToken ct = default)
    {
        var player = await _db.Players.FindAsync(new object[] { req.PlayerId }, ct);
        if (player is null) return null;

        var payment = new Payment
        {
            PlayerId    = req.PlayerId,
            Amount      = req.Amount,
            Currency    = req.Currency,
            PeriodYear  = req.PeriodYear,
            PeriodMonth = req.PeriodMonth,
            DueDate     = req.DueDate,
            Notes       = req.Notes,
            Status      = PaymentStatus.Pending,
            RecordedByUserId = userId
        };
        _db.Payments.Add(payment);
        await _db.SaveChangesAsync(ct);
        return payment.ToDto(player.FullName);
    }

    /// <summary>Creates one invoice per month in [From..To] for a single player, skipping existing months.</summary>
    public async Task<BulkCreateResult> BulkCreateAsync(BulkCreatePaymentsRequest req, string? userId, CancellationToken ct = default)
    {
        var player = await _db.Players.FindAsync(new object[] { req.PlayerId }, ct);
        if (player is null) return new BulkCreateResult(0, 0);

        return await BulkCreateForPlayerAsync(player, req.FromYear, req.FromMonth,
            req.ToYear, req.ToMonth, req.Amount, req.Currency, req.DueDayOfMonth, req.Notes, userId, ct);
    }

    /// <summary>Creates invoices for every active player in an age group for the given date range.</summary>
    public async Task<GroupBulkCreateResult> BulkCreateByGroupAsync(BulkCreateByGroupRequest req, string? userId, CancellationToken ct = default)
    {
        var players = await _db.Players
            .Where(p => p.AgeGroupId == req.AgeGroupId && p.Status == PlayerStatus.Active)
            .ToListAsync(ct);

        if (players.Count == 0) return new GroupBulkCreateResult(0, 0, 0);

        int totalCreated = 0, totalSkipped = 0;
        foreach (var player in players)
        {
            var result = await BulkCreateForPlayerAsync(player,
                req.FromYear, req.FromMonth, req.ToYear, req.ToMonth,
                req.Amount, req.Currency, req.DueDayOfMonth, req.Notes, userId, ct);
            totalCreated  += result.Created;
            totalSkipped  += result.Skipped;
        }

        return new GroupBulkCreateResult(totalCreated, totalSkipped, players.Count);
    }

    private async Task<BulkCreateResult> BulkCreateForPlayerAsync(
        Player player,
        int fromYear, int fromMonth, int toYear, int toMonth,
        decimal amount, string currency, int dueDayOfMonth,
        string? notes, string? userId, CancellationToken ct)
    {
        // Clamp start to JoinDate so we never create invoices before a player joined
        var joinDate = new DateOnly(player.JoinDate.Year, player.JoinDate.Month, 1);
        var from     = new DateOnly(fromYear, fromMonth, 1);
        var end      = new DateOnly(toYear, toMonth, 1);

        if (from < joinDate) from = joinDate;
        if (end < from) return new BulkCreateResult(0, 0);

        var periods = new List<(int Year, int Month)>();
        var cur = from;
        while (cur <= end) { periods.Add((cur.Year, cur.Month)); cur = cur.AddMonths(1); }

        var existing = await _db.Payments
            .Where(p => p.PlayerId == player.Id && periods.Select(x => x.Year).Contains(p.PeriodYear))
            .Select(p => new { p.PeriodYear, p.PeriodMonth })
            .ToListAsync(ct);

        int created = 0, skipped = 0;
        foreach (var (year, month) in periods)
        {
            if (existing.Any(e => e.PeriodYear == year && e.PeriodMonth == month))
            { skipped++; continue; }

            var day = Math.Min(dueDayOfMonth, DateTime.DaysInMonth(year, month));
            _db.Payments.Add(new Payment
            {
                PlayerId    = player.Id,
                Amount      = amount,
                Currency    = currency,
                PeriodYear  = year,
                PeriodMonth = month,
                DueDate     = new DateTime(year, month, day, 0, 0, 0, DateTimeKind.Utc),
                Notes       = notes,
                Status      = PaymentStatus.Pending,
                RecordedByUserId = userId
            });
            created++;
        }

        if (created > 0) await _db.SaveChangesAsync(ct);
        return new BulkCreateResult(created, skipped);
    }

    public async Task<bool> MarkPaidAsync(int id, MarkPaymentPaidRequest req, CancellationToken ct = default)
    {
        var payment = await _db.Payments.FindAsync(new object[] { id }, ct);
        if (payment is null) return false;
        payment.Status    = PaymentStatus.Paid;
        payment.PaidAt    = req.PaidAt ?? DateTime.UtcNow;
        payment.Method    = req.Method;
        payment.Reference = req.Reference;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<int> ProcessRemindersAsync(CancellationToken ct = default)
    {
        var overdue = await _db.Payments
            .Include(p => p.Player)
            .Where(p => p.Status == PaymentStatus.Pending && p.DueDate < DateTime.UtcNow)
            .ToListAsync(ct);

        foreach (var p in overdue)
        {
            p.Status = PaymentStatus.Overdue;
            if (p.Player?.ParentUserId is not null)
                await _notifications.NotifyUserAsync(p.Player.ParentUserId, NotificationType.Payment,
                    "Kujtesë pagese",
                    $"Pagesa {p.PeriodMonth}/{p.PeriodYear} prej {p.Amount} {p.Currency} është e vonuar.",
                    "/payments", null, ct);
        }
        await _db.SaveChangesAsync(ct);
        return overdue.Count;
    }
}
