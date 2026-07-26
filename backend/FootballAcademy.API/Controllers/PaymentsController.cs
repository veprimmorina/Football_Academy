using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Application.Services;
using FootballAcademy.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FootballAcademy.API.Controllers;

[Authorize]
public class PaymentsController : ApiControllerBase
{
    private readonly PaymentService _service;
    public PaymentsController(PaymentService service) => _service = service;

    // ── Queries ─────────────────────────────────────────────────────────────

    [HttpGet("player/{playerId:int}")]
    public async Task<IActionResult> ForPlayer(int playerId, CancellationToken ct)
        => Ok(await _service.GetForPlayerAsync(playerId, ct));

    /// <summary>Year calendar view for a single player (admin, parent own child).</summary>
    [HttpGet("player/{playerId:int}/year/{year:int}")]
    public async Task<IActionResult> YearSummary(int playerId, int year, CancellationToken ct)
    {
        var dto = await _service.GetYearSummaryAsync(playerId, year, ct);
        return dto is null ? NotFound() : Ok(dto);
    }

    [HttpGet]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> ByStatus([FromQuery] PaymentStatus? status, [FromQuery] int? ageGroupId, [FromQuery] int? month, [FromQuery] int? year, CancellationToken ct)
        => Ok(await _service.GetByStatusAsync(status, ageGroupId, month, year, ct));

    [HttpGet("stats")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Stats(CancellationToken ct)
        => Ok(await _service.GetAdminStatsAsync(ct));

    // ── Commands ─────────────────────────────────────────────────────────────

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Create(CreatePaymentRequest request, CancellationToken ct)
    {
        var dto = await _service.CreateAsync(request, CurrentUserId, ct);
        return dto is null ? NotFound() : Ok(dto);
    }

    /// <summary>Bulk-create invoices for every month in a date range for one player.</summary>
    [HttpPost("bulk")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> BulkCreate(BulkCreatePaymentsRequest request, CancellationToken ct)
        => Ok(await _service.BulkCreateAsync(request, CurrentUserId, ct));

    /// <summary>Bulk-create invoices for all active players in an age group.</summary>
    [HttpPost("bulk-group")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> BulkCreateByGroup(BulkCreateByGroupRequest request, CancellationToken ct)
        => Ok(await _service.BulkCreateByGroupAsync(request, CurrentUserId, ct));

    [HttpPost("{id:int}/pay")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> MarkPaid(int id, MarkPaymentPaidRequest request, CancellationToken ct)
        => await _service.MarkPaidAsync(id, request, ct) ? NoContent() : NotFound();

    [HttpPost("process-reminders")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> ProcessReminders(CancellationToken ct)
        => Ok(new { processed = await _service.ProcessRemindersAsync(ct) });
}
