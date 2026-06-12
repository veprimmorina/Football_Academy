namespace FootballAcademy.Application.DTOs;

/// <summary>Create invoices for every month in [From .. To] for one player.</summary>
public record BulkCreatePaymentsRequest(
    int PlayerId,
    int FromYear, int FromMonth,
    int ToYear,   int ToMonth,
    decimal Amount,
    string Currency,
    int DueDayOfMonth,
    string? Notes = null);

public record BulkCreateResult(int Created, int Skipped);

/// <summary>Create invoices for every player in an age group for a date range.</summary>
public record BulkCreateByGroupRequest(
    int AgeGroupId,
    int FromYear, int FromMonth,
    int ToYear,   int ToMonth,
    decimal Amount,
    string Currency,
    int DueDayOfMonth,
    string? Notes = null);

public record GroupBulkCreateResult(int TotalCreated, int TotalSkipped, int PlayersProcessed);

/// <summary>Per-month status for a single player in a calendar year.</summary>
public record PaymentYearSummaryDto(
    int PlayerId, string PlayerName,
    int Year,
    DateTime JoinDate,
    List<MonthStatusDto> Months,
    int PaidCount, int PendingCount, int OverdueCount, int WaivedCount,
    decimal TotalInvoiced, decimal TotalPaid, decimal TotalPending, decimal TotalOverdue);

public record MonthStatusDto(
    int Month, string? Status, decimal? Amount, string? Currency, DateTime? PaidAt, int? PaymentId);

/// <summary>Quick aggregate totals for the admin payments dashboard header.</summary>
public record PaymentAdminStatsDto(
    int TotalCount, int PendingCount, int OverdueCount, int PaidCount,
    decimal PendingAmount, decimal OverdueAmount,
    decimal PaidThisMonthAmount, decimal PaidThisYearAmount);
