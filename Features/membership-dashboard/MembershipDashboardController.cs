// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Chamber staff dashboard (membership-dashboard.html). Chamber staff only. Three parts:
// 1) Requests (membership, renewal, certificate of origin): see them, open the documents, accept or reject.
// 2) Feedback: the notes visitors send with the "ملاحظاتك" button (the button itself posts to /api/feedback).
// 3) News: add, edit and delete the news, events, announcements and tenders.
[ApiController]
[Authorize(Roles = "ChamberStaff")]
public class MembershipDashboardController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public MembershipDashboardController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    // ---------- 1) Requests ----------

    // GET /api/staff/requests?status=Pending&type=Membership: both filters are optional.
    [HttpGet("api/staff/requests")]
    public async Task<IActionResult> GetAll([FromQuery] RequestStatus? status, [FromQuery] RequestType? type)
    {
        IQueryable<ServiceRequest> query = _db.Requests
            .Include(r => r.Documents)
            .Include(r => r.User)
            .Include(r => r.Bill);

        if (status != null)
        {
            query = query.Where(r => r.Status == status.Value);
        }
        if (type != null)
        {
            query = query.Where(r => r.Type == type.Value);
        }

        var requests = await query.OrderByDescending(r => r.CreatedAt).ToListAsync();

        return Ok(requests.Select(r => new
        {
            r.Id,
            r.RequestNumber,
            r.Type,
            r.Status,
            r.EstablishmentName,
            r.CommercialRegistrationNumber,
            r.OwnerName,
            r.Phone,
            r.NationalId,
            r.Email,
            r.BusinessType,
            r.BusinessActivity,
            r.BusinessAddress,
            r.MembershipNumber,
            r.OriginType,
            r.DestinationCountry,
            r.Details,
            r.StaffNote,
            r.CreatedAt,
            // The merchant account that sent the request.
            accountName = r.User?.FullName,
            accountEmail = r.User?.Email,
            // The bill (payment portal), once the merchant issued it.
            bill = BillHelper.Info(r.Bill),
            documents = r.Documents.Select(d => new
            {
                d.Id,
                d.Kind,
                d.OriginalName,
                url = "/api/staff/documents/" + d.Id
            })
        }));
    }

    // GET /api/staff/documents/7: opens one attached file in the browser.
    [HttpGet("api/staff/documents/{id:int}")]
    public async Task<IActionResult> GetDocument(int id)
    {
        var document = await _db.RequestDocuments.FindAsync(id);
        if (document == null)
        {
            return NotFound(new { message = "الوثيقة غير موجودة" });
        }

        string path = Path.Combine(UploadHelper.Folder(_env), document.StoredName);
        if (!System.IO.File.Exists(path))
        {
            return NotFound(new { message = "ملف الوثيقة غير موجود على الخادم" });
        }

        string contentType = Path.GetExtension(path) switch
        {
            ".pdf" => "application/pdf",
            ".png" => "image/png",
            _ => "image/jpeg"
        };

        // No file name is given, so the browser shows the file instead of downloading it.
        return PhysicalFile(path, contentType);
    }

    // POST /api/staff/requests/5/decision: accept or reject a pending request.
    [HttpPost("api/staff/requests/{id:int}/decision")]
    public async Task<IActionResult> Decide(int id, DecisionDto dto)
    {
        if (dto.Decision != RequestStatus.Accepted && dto.Decision != RequestStatus.Rejected)
        {
            return BadRequest(new { message = "القرار يجب أن يكون قبول أو رفض" });
        }

        var request = await _db.Requests.Include(r => r.User).FirstOrDefaultAsync(r => r.Id == id);
        if (request == null)
        {
            return NotFound(new { message = "الطلب غير موجود" });
        }

        // Business rule: only a pending request can be decided. A decided request is final.
        if (request.Status != RequestStatus.Pending)
        {
            return BadRequest(new { message = "تم اتخاذ قرار بهذا الطلب مسبقاً" });
        }

        // Business rule: a rejection needs a reason, so the merchant knows why.
        if (dto.Decision == RequestStatus.Rejected && string.IsNullOrWhiteSpace(dto.Note))
        {
            return BadRequest(new { message = "سبب الرفض مطلوب" });
        }

        request.Status = dto.Decision;
        request.StaffNote = dto.Note?.Trim();
        request.UpdatedAt = DateTime.UtcNow;

        // Accepting a membership makes the merchant a member: a membership number, valid for one year.
        // Accepting a renewal adds one year to the membership.
        var member = request.User;
        if (dto.Decision == RequestStatus.Accepted && member != null)
        {
            if (request.Type == RequestType.Membership && member.MembershipNumber == null)
            {
                member.MembershipNumber = await MembershipHelper.NextNumber(_db);
                member.MembershipExpiresAt = DateTime.UtcNow.AddYears(1);
            }
            else if (request.Type == RequestType.Renewal)
            {
                DateTime from = member.MembershipExpiresAt != null && member.MembershipExpiresAt > DateTime.UtcNow
                    ? member.MembershipExpiresAt.Value
                    : DateTime.UtcNow;
                member.MembershipExpiresAt = from.AddYears(1);
            }
        }

        await _db.SaveChangesAsync();

        return Ok(new { request.RequestNumber, request.Status, membershipNumber = member?.MembershipNumber });
    }

    // ---------- 2) Feedback ----------

    // POST /api/feedback: anyone can send a note with the "ملاحظاتك" button (no login).
    [HttpPost("api/feedback")]
    [AllowAnonymous]
    public async Task<IActionResult> SendFeedback(FeedbackDto dto)
    {
        _db.Feedbacks.Add(new Feedback
        {
            Kind = dto.Kind,
            Message = dto.Message.Trim(),
            Name = string.IsNullOrWhiteSpace(dto.Name) ? null : dto.Name.Trim(),
            Email = string.IsNullOrWhiteSpace(dto.Email) ? null : dto.Email.Trim(),
            PageUrl = dto.PageUrl
        });
        await _db.SaveChangesAsync();

        return Ok(new { message = "شكراً لك! وصلتنا ملاحظتك وسنعمل عليها." });
    }

    // GET /api/staff/feedback: all the notes, newest first.
    [HttpGet("api/staff/feedback")]
    public async Task<IActionResult> GetFeedback()
    {
        var notes = await _db.Feedbacks.OrderByDescending(f => f.CreatedAt).ToListAsync();
        return Ok(notes);
    }

    // POST /api/staff/feedback/3/done: marks a note as done (or not done again).
    [HttpPost("api/staff/feedback/{id:int}/done")]
    public async Task<IActionResult> ToggleFeedback(int id)
    {
        var note = await _db.Feedbacks.FindAsync(id);
        if (note == null)
        {
            return NotFound(new { message = "الملاحظة غير موجودة" });
        }

        note.IsDone = !note.IsDone;
        await _db.SaveChangesAsync();
        return Ok(new { note.Id, note.IsDone });
    }

    // DELETE /api/staff/feedback/3
    [HttpDelete("api/staff/feedback/{id:int}")]
    public async Task<IActionResult> DeleteFeedback(int id)
    {
        var note = await _db.Feedbacks.FindAsync(id);
        if (note == null)
        {
            return NotFound(new { message = "الملاحظة غير موجودة" });
        }

        _db.Feedbacks.Remove(note);
        await _db.SaveChangesAsync();
        return Ok(new { message = "تم حذف الملاحظة" });
    }

    // ---------- 3) News ----------
    // The public news list comes from NewsController (GET /api/articles).

    // POST /api/staff/articles: add a news item, event, announcement or tender.
    [HttpPost("api/staff/articles")]
    public async Task<IActionResult> CreateArticle(ArticleDto dto)
    {
        var article = new Article();
        CopyToArticle(dto, article);

        _db.Articles.Add(article);
        await _db.SaveChangesAsync();
        return Ok(new { article.Id, message = "تمت إضافة الخبر بنجاح" });
    }

    // PUT /api/staff/articles/3
    [HttpPut("api/staff/articles/{id:int}")]
    public async Task<IActionResult> UpdateArticle(int id, ArticleDto dto)
    {
        var article = await _db.Articles.FindAsync(id);
        if (article == null)
        {
            return NotFound(new { message = "الخبر غير موجود" });
        }

        CopyToArticle(dto, article);
        await _db.SaveChangesAsync();
        return Ok(new { article.Id, message = "تم حفظ التعديلات" });
    }

    // DELETE /api/staff/articles/3
    [HttpDelete("api/staff/articles/{id:int}")]
    public async Task<IActionResult> DeleteArticle(int id)
    {
        var article = await _db.Articles.FindAsync(id);
        if (article == null)
        {
            return NotFound(new { message = "الخبر غير موجود" });
        }

        _db.Articles.Remove(article);
        await _db.SaveChangesAsync();
        return Ok(new { message = "تم حذف الخبر" });
    }

    private static void CopyToArticle(ArticleDto dto, Article article)
    {
        article.Title = dto.Title.Trim();
        article.Body = dto.Body.Trim();
        article.Type = dto.Type;
        article.PublishedAt = dto.PublishedAt;
    }
}

// The data the staff sends to accept or reject a request.
public class DecisionDto
{
    // Must be Accepted or Rejected.
    public RequestStatus Decision { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }
}

// The data of the feedback button form.
public class FeedbackDto
{
    public FeedbackKind Kind { get; set; }

    [Required(ErrorMessage = "يرجى كتابة ملاحظتك")]
    [StringLength(2000, MinimumLength = 5, ErrorMessage = "الملاحظة قصيرة جداً")]
    public string Message { get; set; } = "";

    [StringLength(100)]
    public string? Name { get; set; }

    [EmailAddress(ErrorMessage = "البريد الإلكتروني غير صحيح")]
    [StringLength(200)]
    public string? Email { get; set; }

    [StringLength(300)]
    public string? PageUrl { get; set; }
}

// The data of the add / edit news form.
public class ArticleDto
{
    [Required(ErrorMessage = "عنوان الخبر مطلوب")]
    [StringLength(200)]
    public string Title { get; set; } = "";

    [Required(ErrorMessage = "نص الخبر مطلوب")]
    public string Body { get; set; } = "";

    public ArticleType Type { get; set; }

    public DateTime PublishedAt { get; set; }
}
