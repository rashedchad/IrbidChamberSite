using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Requests dashboard (membership-dashboard.html): the staff see the requests (membership, renewal, certificate),
// open the attached documents, and accept or reject. Staff only.
[ApiController]
[Authorize(Roles = "Staff")]
public class MembershipDashboardController : ControllerBase
{
    private readonly AppDbContext _db;

    // Where MembershipController saved the attached files.
    private readonly string _uploadFolder;

    public MembershipDashboardController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _uploadFolder = Path.Combine(env.ContentRootPath, "App_Data", "uploads");
    }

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
            r.Governorate,
            r.BusinessAddress,
            r.Details,
            r.StaffNote,
            r.CreatedAt,
            // The merchant account that sent the request (empty when it was sent without logging in).
            accountName = r.User?.FullName,
            accountEmail = r.User?.Email,
            // The bill (payment portal), created when the request is accepted.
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

        string path = Path.Combine(_uploadFolder, document.StoredName);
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

        var request = await _db.Requests.FindAsync(id);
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

        // An accepted request gets a bill, which the merchant pays on the payment portal.
        if (dto.Decision == RequestStatus.Accepted)
        {
            await BillHelper.AddBillForRequest(_db, request);
        }

        await _db.SaveChangesAsync();

        return Ok(new { request.RequestNumber, request.Status });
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
