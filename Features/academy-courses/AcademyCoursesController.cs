// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Course management page (academy-courses.html): the staff add, edit and delete courses.
// The list of courses itself comes from AcademyController (GET /api/courses).
[ApiController]
[Authorize(Roles = "AcademyStaff")]
public class AcademyCoursesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AcademyCoursesController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/staff/courses: add a new course.
    [HttpPost("api/staff/courses")]
    public async Task<IActionResult> Create(CourseDto dto)
    {
        var course = new Course();
        CopyToCourse(dto, course);

        _db.Courses.Add(course);
        await _db.SaveChangesAsync();

        return Ok(new { course.Id, message = "تمت إضافة الدورة بنجاح" });
    }

    // PUT /api/staff/courses/3: edit a course.
    [HttpPut("api/staff/courses/{id:int}")]
    public async Task<IActionResult> Update(int id, CourseDto dto)
    {
        var course = await _db.Courses.FindAsync(id);
        if (course == null)
        {
            return NotFound(new { message = "الدورة غير موجودة" });
        }

        // The seats cannot go below the people already registered.
        int taken = await _db.CourseRegistrations
            .CountAsync(r => r.CourseId == id && r.Status != RequestStatus.Rejected);
        if (dto.Seats < taken)
        {
            return BadRequest(new { message = "عدد المقاعد أقل من عدد المسجلين حالياً (" + taken + ")" });
        }

        CopyToCourse(dto, course);
        await _db.SaveChangesAsync();

        return Ok(new { course.Id, message = "تم تعديل الدورة بنجاح" });
    }

    // DELETE /api/staff/courses/3: delete a course that nobody registered in.
    [HttpDelete("api/staff/courses/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var course = await _db.Courses.FindAsync(id);
        if (course == null)
        {
            return NotFound(new { message = "الدورة غير موجودة" });
        }

        // Do not lose the registrations of people who already asked to join.
        bool hasRegistrations = await _db.CourseRegistrations.AnyAsync(r => r.CourseId == id);
        if (hasRegistrations)
        {
            return BadRequest(new { message = "لا يمكن حذف دورة فيها طلبات تسجيل" });
        }

        _db.Courses.Remove(course);
        await _db.SaveChangesAsync();

        return Ok(new { message = "تم حذف الدورة بنجاح" });
    }

    // Copies the form values into the course (used by add and edit).
    private static void CopyToCourse(CourseDto dto, Course course)
    {
        course.Title = dto.Title.Trim();
        course.Description = dto.Description?.Trim() ?? "";
        course.Category = dto.Category;
        course.Days = dto.Days.Trim();
        course.Time = dto.Time.Trim();
        course.Fees = dto.Fees;
        course.Seats = dto.Seats;
        course.StartDate = dto.StartDate;
    }
}

// The data of the add / edit course form.
public class CourseDto
{
    [Required(ErrorMessage = "اسم الدورة مطلوب")]
    [StringLength(200)]
    public string Title { get; set; } = "";

    [StringLength(1000)]
    public string? Description { get; set; }

    [Required(ErrorMessage = "تصنيف الدورة مطلوب")]
    [RegularExpression("^(technology|business|language|marketing)$", ErrorMessage = "تصنيف الدورة غير صحيح")]
    public string Category { get; set; } = "technology";

    [Required(ErrorMessage = "أيام الدورة مطلوبة")]
    [StringLength(100)]
    public string Days { get; set; } = "";

    [Required(ErrorMessage = "وقت الدورة مطلوب")]
    [StringLength(100)]
    public string Time { get; set; } = "";

    [Range(0, 10000, ErrorMessage = "رسوم الدورة غير صحيحة")]
    public decimal Fees { get; set; }

    [Range(1, 500, ErrorMessage = "عدد المقاعد يجب أن يكون من 1 إلى 500")]
    public int Seats { get; set; }

    public DateOnly StartDate { get; set; }
}
