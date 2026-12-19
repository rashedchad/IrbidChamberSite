// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Academy staff login page (academy-login.html): only training center staff (AcademyStaff) log in here.
// Chamber staff use the chamber staff login (StaffLoginController), merchants use the account page.
[ApiController]
public class AcademyLoginController : ControllerBase
{
    private readonly AppDbContext _db;

    public AcademyLoginController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/auth/academy-login: checks the email and password, then writes the login cookie.
    [HttpPost("api/auth/academy-login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        string email = dto.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        // The same message for a wrong email and a wrong password, so nobody can guess which emails exist.
        if (user == null || !PasswordHelper.Verify(dto.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
        }

        // Only academy staff accounts can use this login.
        if (user.Role != UserRole.AcademyStaff)
        {
            return BadRequest(new { message = "هذا الحساب ليس حساب موظف في مركز التدريب." });
        }

        await LoginHelper.SignIn(HttpContext, user);
        return Ok(new { fullName = user.FullName, role = user.Role });
    }
}

// The data of the staff login forms (chamber staff and academy staff).
public class LoginDto
{
    [Required(ErrorMessage = "البريد الإلكتروني مطلوب")]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "كلمة المرور مطلوبة")]
    public string Password { get; set; } = "";
}
