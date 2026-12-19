// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Academy page (academy.html): everyone sees the courses; a logged-in account is needed to register in one.
[ApiController]
public class AcademyController : ControllerBase
{
    private readonly AppDbContext _db;

    public AcademyController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/courses: the courses with the seats left. The staff course page uses it too.
    [HttpGet("api/courses")]
    public async Task<IActionResult> GetAll()
    {
        var courses = await _db.Courses.OrderBy(c => c.Id).ToListAsync();

        // How many seats are taken in each course. A rejected registration frees its seat.
        var takenSeats = await _db.CourseRegistrations
            .Where(r => r.Status != RequestStatus.Rejected)
            .GroupBy(r => r.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count);

        return Ok(courses.Select(c =>
        {
            int taken = takenSeats.ContainsKey(c.Id) ? takenSeats[c.Id] : 0;
            return new
            {
                c.Id,
                c.Title,
                c.Description,
                c.Category,
                c.Days,
                c.Time,
                c.Fees,
                c.StartDate,
                c.Seats,
                seatsLeft = c.Seats - taken
            };
        }));
    }

    // POST /api/courses/3/register: ask to join a course, with a name, phone and email.
    [HttpPost("api/courses/{id:int}/register")]
    public async Task<IActionResult> Register(int id, CourseRegisterDto dto)
    {
        // Business rule: only a logged-in account can register (no membership needed).
        int? userId = LoginHelper.GetMemberId(User);
        if (userId == null)
        {
            return Unauthorized(new { message = "يجب تسجيل الدخول أو إنشاء حساب أولاً للتسجيل في الدورة." });
        }

        var course = await _db.Courses.FindAsync(id);
        if (course == null)
        {
            return NotFound(new { message = "الدورة غير موجودة" });
        }

        string phone = dto.Phone.Trim();

        // Business rule: the same phone number cannot register twice in the same course.
        bool alreadyRegistered = await _db.CourseRegistrations
            .AnyAsync(r => r.CourseId == id && r.Phone == phone);
        if (alreadyRegistered)
        {
            return BadRequest(new { message = "هذا الرقم مسجل في هذه الدورة مسبقاً" });
        }

        // Business rule: seats are limited. Rejected registrations do not take a seat.
        int taken = await _db.CourseRegistrations
            .CountAsync(r => r.CourseId == id && r.Status != RequestStatus.Rejected);
        if (taken >= course.Seats)
        {
            return BadRequest(new { message = "الدورة مكتملة، لا توجد مقاعد متاحة" });
        }

        _db.CourseRegistrations.Add(new CourseRegistration
        {
            CourseId = id,
            UserId = userId,
            FullName = dto.FullName.Trim(),
            Phone = phone,
            Email = dto.Email.Trim()
        });
        await _db.SaveChangesAsync();

        return Ok(new { message = "تم استلام طلب التسجيل بنجاح، وسيتواصل معك مركز التدريب" });
    }
}

// The data a person sends to register for a course.
public class CourseRegisterDto
{
    [Required(ErrorMessage = "الاسم الكامل مطلوب")]
    [StringLength(150)]
    public string FullName { get; set; } = "";

    [Required(ErrorMessage = "رقم الهاتف مطلوب")]
    [RegularExpression("^07[0-9]{8}$", ErrorMessage = "يجب إدخال رقم هاتف مكوّن من 10 أرقام يبدأ بـ 07")]
    public string Phone { get; set; } = "";

    [Required(ErrorMessage = "البريد الإلكتروني مطلوب")]
    [EmailAddress(ErrorMessage = "البريد الإلكتروني غير صحيح")]
    [StringLength(200)]
    public string Email { get; set; } = "";
}
