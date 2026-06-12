using FootballAcademy.Domain.Common;
using FootballAcademy.Domain.Enums;

namespace FootballAcademy.Domain.Entities;

/// <summary>
/// A monthly academy fee for a player (feature 14).
/// </summary>
public class Payment : BaseEntity
{
    public int PlayerId { get; set; }
    public Player? Player { get; set; }

    public decimal Amount { get; set; }
    public string Currency { get; set; } = "EUR";

    // The period this fee covers.
    public int PeriodYear { get; set; }
    public int PeriodMonth { get; set; }   // 1-12

    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public DateTime DueDate { get; set; }
    public DateTime? PaidAt { get; set; }
    public string? Method { get; set; }
    public string? Reference { get; set; }
    public string? Notes { get; set; }
    public string? RecordedByUserId { get; set; }
}
