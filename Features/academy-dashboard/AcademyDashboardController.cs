using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Academy dashboard (academy-dashboard.html): the staff see the course registrations and accept or reject them.
[ApiController]
[Authorize(Roles = "Staff")]
public class AcademyDashboardController : ControllerBase
{
    private readonly AppDbContext _db;

    public AcademyDashboardController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/staff/registrations: all the registrations, newest first.
    [HttpGet("api/staff/registrations")]
    public async Task<IActionResult> GetRegistrations()
    {
        var registrations = await _db.CourseRegistrations
            .Include(r => r.Course)
            .Include(r => r.Bill)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return Ok(registrations.Select(r => new
        {
            r.Id,
            r.FullName,
            r.Phone,
            r.Email,
            r.Status,
            r.CreatedAt,
            courseTitle = r.Course?.Title,
            // The bill for the course fees (payment portal), created when the registration is accepted.
            bill = BillHelper.Info(r.Bill)
        }));
    }

    // POST /api/staff/registrations/5/decision: accept or reject a registration.
    [HttpPost("api/staff/registrations/{id:int}/decision")]
    public async Task<IActionResult> Decide(int id, RegistrationDecisionDto dto)
    {
        if (dto.Decision != RequestStatus.Accepted && dto.Decision != RequestStatus.Rejected)
        {
            return BadRequest(new { message = "القرار يجب أن يكون قبول أو رفض" });
        }

        var registration = await _db.CourseRegistrations
            .Include(r => r.Course)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (registration == null)
        {
            return NotFound(new { message = "طلب التسجيل غير موجود" });
        }

        // Same rule as the requests: only a pending registration can be decided.
        if (registration.Status != RequestStatus.Pending)
        {
            return BadRequest(new { message = "تم اتخاذ قرار بهذا الطلب مسبقاً" });
        }

        registration.Status = dto.Decision;

        // An accepted registration gets a bill for the course fees, paid on the payment portal.
        if (dto.Decision == RequestStatus.Accepted && registration.Course != null)
        {
            await BillHelper.AddBillForRegistration(_db, registration, registration.Course);
        }

        await _db.SaveChangesAsync();

        return Ok(new { registration.Id, registration.Status });
    }
}

// The data the staff sends to accept or reject a registration.
public class RegistrationDecisionDto
{
    // Must be Accepted or Rejected.
    public RequestStatus Decision { get; set; }
}
