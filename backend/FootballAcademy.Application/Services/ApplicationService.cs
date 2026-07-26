using FootballAcademy.Application.Common.Constants;
using FootballAcademy.Application.Common.Interfaces;
using FootballAcademy.Application.Common.Mapping;
using FootballAcademy.Application.Common.Models;
using FootballAcademy.Application.DTOs;
using FootballAcademy.Domain.Entities;
using FootballAcademy.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FootballAcademy.Application.Services;

/// <summary>
/// Handles the public application workflow (feature 2): submission, review and
/// approval which provisions a parent account + player profile.
/// </summary>
public class ApplicationService
{
    private readonly IApplicationDbContext _db;
    private readonly IIdentityService _identity;
    private readonly IEmailService _email;
    private readonly INotificationService _notifications;

    public ApplicationService(IApplicationDbContext db, IIdentityService identity, IEmailService email, INotificationService notifications)
    {
        _db = db;
        _identity = identity;
        _email = email;
        _notifications = notifications;
    }

    public async Task<ApplicationDto> SubmitAsync(SubmitApplicationRequest req, CancellationToken ct = default)
    {
        var app = new PlayerApplication
        {
            ChildFirstName = req.ChildFirstName,
            ChildLastName = req.ChildLastName,
            ChildDateOfBirth = req.ChildDateOfBirth,
            PreferredPosition = req.PreferredPosition,
            DominantFoot = req.DominantFoot,
            PreviousClub = req.PreviousClub,
            ParentFullName = req.ParentFullName,
            ParentEmail = req.ParentEmail,
            ParentPhone = req.ParentPhone,
            Address = req.Address,
            City = req.City,
            Message = req.Message,
            Status = ApplicationStatus.Pending
        };
        _db.PlayerApplications.Add(app);
        await _db.SaveChangesAsync(ct);

        var admins = await _identity.GetUsersInRoleAsync(Roles.Admin);
        foreach (var admin in admins)
        {
            await _notifications.NotifyUserAsync(
                admin.Id,
                NotificationType.General,
                "Aplikim i ri",
                $"Ka ardhur një aplikim i ri për {req.ChildFirstName} {req.ChildLastName} nga {req.ParentFullName}.",
                "/app/applications",
                null,
                ct);
        }

        await _email.SendAsync(req.ParentEmail, "Aplikimi u pranua - FC Malisheva Academy",
            $"<p>I/E nderuar {req.ParentFullName},</p><p>Aplikimi për <strong>{req.ChildFirstName} {req.ChildLastName}</strong> u pranua me sukses. Do t'ju kontaktojmë së shpejti.</p><p>FC Malisheva Academy</p>", ct);

        return app.ToDto();
    }

    public async Task<PagedResult<ApplicationDto>> GetPagedAsync(
        int page, int pageSize, ApplicationStatus? status, CancellationToken ct = default)
    {
        var query = _db.PlayerApplications.AsQueryable();
        if (status is not null) query = query.Where(a => a.Status == status);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<ApplicationDto>
        {
            Items = items.Select(a => a.ToDto()).ToList(),
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<ApplicationDto?> GetByIdAsync(int id, CancellationToken ct = default) =>
        (await _db.PlayerApplications.FirstOrDefaultAsync(a => a.Id == id, ct))?.ToDto();

    /// <summary>
    /// Reviews an application. On approval, provisions a parent login (if new)
    /// and creates the player profile, returning a temporary password if a new
    /// account was created.
    /// </summary>
    public async Task<Result<string?>> ReviewAsync(int id, ReviewApplicationRequest req, string reviewerUserId, CancellationToken ct = default)
    {
        var app = await _db.PlayerApplications.FirstOrDefaultAsync(a => a.Id == id, ct);
        if (app is null) return Result<string?>.Failure("Aplikimi nuk u gjet.");

        app.Status = req.Status;
        app.ReviewNotes = req.ReviewNotes;
        app.ReviewedByUserId = reviewerUserId;
        app.ReviewedAt = DateTime.UtcNow;
        app.SuggestedAgeGroupId = req.AgeGroupId;

        string? tempPassword = null;

        if (req.Status == ApplicationStatus.Approved)
        {
            if (req.AgeGroupId is null)
                return Result<string?>.Failure("Zgjidhni një grupmoshë për të aprovuar aplikimin.");

            var ageGroup = await _db.AgeGroups.FirstOrDefaultAsync(g => g.Id == req.AgeGroupId.Value, ct);
            if (ageGroup is null)
                return Result<string?>.Failure("Grupmosha e zgjedhur nuk u gjet.");

            // ── Hap 1: Krijo ose merr llogarinë e prindërit (Parent role). ──────────
            string accountUserId;
            bool accountIsNew = false;

            if (await _identity.UserExistsAsync(app.ParentEmail))
            {
                // Llogaria ekziston tashmë — merr ID-në.
                accountUserId = (await _identity.GetUserIdByEmailAsync(app.ParentEmail))
                    ?? throw new InvalidOperationException("Email ekziston por ID nuk u gjet.");

                // Sigurohu që ka rolin Parent (mund të mungojë nëse është krijuar ndryshe).
                await _identity.AddRoleToUserAsync(accountUserId, Roles.Parent);
            }
            else
            {
                // Llogari e re — gjenero fjalëkalim të përkohshëm.
                accountIsNew = true;
                tempPassword = GenerateTempPassword();
                var create = await _identity.CreateUserAsync(
                    app.ParentEmail, tempPassword, app.ParentFullName, Roles.Parent);
                if (!create.Succeeded) return Result<string?>.Failure(create.Error!);
                accountUserId = create.Data!;
            }

            // ── Hap 2: I shto rolin Player të njëjtës llogari. ────────────────────
            // Një llogari = dy role (Parent + Player): prindi e menaxhon fëmijën
            // dhe njëkohësisht fëmija mund të hyj si lojtar me të njëjtin email/fjalëkalim.
            await _identity.AddRoleToUserAsync(accountUserId, Roles.Player);

            // ── Hap 3: Krijo profilin e lojtarit dhe lidhe me llogarinë. ──────────
            var player = new Player
            {
                FirstName = app.ChildFirstName,
                LastName = app.ChildLastName,
                DateOfBirth = app.ChildDateOfBirth,
                Position = ParsePosition(app.PreferredPosition),
                DominantFoot = ParseFoot(app.DominantFoot),
                AgeGroupId = req.AgeGroupId.Value,
                JerseyNumber = req.JerseyNumber,
                ParentUserId = accountUserId,   // prindi
                UserId = accountUserId,          // edhe llogaria e vetë lojtarit
                Status = PlayerStatus.Active,
                JoinDate = DateTime.UtcNow
            };
            _db.Players.Add(player);
            await _db.SaveChangesAsync(ct);

            // ── Hap 4: Regjistro historikun e hyrjes në akademi. ─────────────────
            var ageGroupName = (await _db.AgeGroups.FindAsync(new object[] { req.AgeGroupId.Value }, ct))?.Name ?? "";
            _db.PlayerHistories.Add(new PlayerHistory
            {
                PlayerId = player.Id,
                EventType = "Joined",
                Description = $"Aplikimi u aprovua. Lojtari u regjistrua si aktiv në grupmoshën {ageGroup.Name}.",
                ToAgeGroupId = player.AgeGroupId,
                RecordedByUserId = reviewerUserId
            });
            app.CreatedPlayerId = player.Id;
            await _db.SaveChangesAsync(ct);

                var now = DateTime.UtcNow;
                var invoiceExists = await _db.Payments.AnyAsync(p =>
                    p.PlayerId == player.Id && p.PeriodYear == now.Year && p.PeriodMonth == now.Month, ct);

                if (!invoiceExists)
                {
                    _db.Payments.Add(new Payment
                    {
                        PlayerId = player.Id,
                        Amount = 20,
                        Currency = "EUR",
                        PeriodYear = now.Year,
                        PeriodMonth = now.Month,
                        DueDate = new DateTime(now.Year, now.Month, DateTime.DaysInMonth(now.Year, now.Month), 23, 59, 59, DateTimeKind.Utc),
                        Status = PaymentStatus.Pending,
                        Notes = "Faturë automatike pas aprovimit të aplikimit.",
                        RecordedByUserId = reviewerUserId
                    });
                    await _db.SaveChangesAsync(ct);
                }

            // ── Hap 4.5: Njoftim në aplikacion për prindin/llogarinë e re. ────────
            await _notifications.NotifyUserAsync(
                accountUserId,
                NotificationType.General,
                "Aplikimi u aprovua",
                $"{app.ChildFirstName} {app.ChildLastName} është regjistruar në {ageGroup.Name}.",
                "/app/players",
                reviewerUserId,
                ct);

            // ── Hap 4.6: Krijo / përditëso chat-in e grupmoshës dhe shto të gjithë pjesëmarrësit. ──
            var participantIds = await _db.Players
                .Where(p => p.AgeGroupId == ageGroup.Id && p.Status == PlayerStatus.Active)
                .Select(p => p.ParentUserId ?? p.UserId)
                .Where(id => id != null)
                .Distinct()
                .Select(id => id!)
                .ToListAsync(ct);

            if (!string.IsNullOrWhiteSpace(ageGroup.HeadCoachUserId))
                participantIds.Add(ageGroup.HeadCoachUserId);

            participantIds.Add(accountUserId);
            participantIds = participantIds.Distinct().ToList();

            var conversation = await _db.Conversations
                .Include(c => c.Participants)
                .FirstOrDefaultAsync(c => c.AgeGroupId == ageGroup.Id && c.Type == ConversationType.Group, ct);

            if (conversation is null)
            {
                conversation = new Conversation
                {
                    Title = $"Grupi - {ageGroup.Name}",
                    Type = ConversationType.Group,
                    AgeGroupId = ageGroup.Id,
                    CreatedByUserId = reviewerUserId
                };
                _db.Conversations.Add(conversation);
            }

            var existingParticipants = conversation.Participants.Select(p => p.UserId).ToHashSet();
            foreach (var userId in participantIds.Where(id => !existingParticipants.Contains(id)))
            {
                conversation.Participants.Add(new ConversationParticipant
                {
                    UserId = userId,
                    IsAdmin = userId == ageGroup.HeadCoachUserId
                });
            }
            await _db.SaveChangesAsync(ct);

            // ── Hap 5: Dërgo email konfirmimi me kredencialet. ────────────────────
            var loginInfo = accountIsNew
                ? $"<p>Hyni në portal me email <strong>{app.ParentEmail}</strong> dhe fjalëkalim të përkohshëm: <strong>{tempPassword}</strong></p><p>Ju rekomandojmë ta ndërroni fjalëkalimin pas hyrjes së parë.</p>"
                : "<p>Hyni me llogarinë tuaj ekzistuese. Profili i lojtarit është shtuar automatikisht.</p>";

            await _email.SendAsync(app.ParentEmail, "✅ Aplikimi u aprovua — FC Malisheva Academy",
                $@"<h2>Urime! {app.ChildFirstName} u pranua!</h2>
                   <p>Fëmija juaj <strong>{app.ChildFirstName} {app.ChildLastName}</strong> u pranua në akademinë e FC Malisheva, grupmoshe <strong>{ageGroup.Name}</strong>.</p>
                   {loginInfo}
                   <p><a href='http://localhost:5173/login'>Hyr në portal →</a></p>
                   <p>FC Malisheva Academy</p>", ct);
        }
        else
        {
            await _db.SaveChangesAsync(ct);
            if (req.Status == ApplicationStatus.Rejected)
            {
                await _email.SendAsync(app.ParentEmail, "Përditësim i aplikimit - FC Malisheva Academy",
                    $"<p>I/E nderuar {app.ParentFullName}, faleminderit për interesimin. Për fat të keq aplikimi nuk u pranua këtë herë.</p>", ct);
            }
        }

        return Result<string?>.Success(tempPassword);
    }

    private static string GenerateTempPassword() =>
        $"Kfm-{Guid.NewGuid().ToString("N")[..8]}";

    private static PlayerPosition ParsePosition(string? s) =>
        Enum.TryParse<PlayerPosition>(s, true, out var p) ? p : PlayerPosition.CentralMidfielder;

    private static DominantFoot ParseFoot(string? s) =>
        Enum.TryParse<DominantFoot>(s, true, out var f) ? f : DominantFoot.Right;
}
