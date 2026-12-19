// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Chamber staff login page (staff-login.html): only chamber staff (ChamberStaff) log in here.
// Academy staff use the academy staff login (AcademyLoginController), merchants use the account page.
[ApiController]
public class StaffLoginController : ControllerBase
{
    private readonly AppDbContext _db;

    public StaffLoginController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/auth/staff-login (the form data class LoginDto is in AcademyLoginController.cs)
    [HttpPost("api/auth/staff-login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        string email = dto.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        // The same message for a wrong email and a wrong password, so nobody can guess which emails exist.
        if (user == null || !PasswordHelper.Verify(dto.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
        }

        // Only chamber staff accounts can use this login.
        if (user.Role != UserRole.ChamberStaff)
        {
            return BadRequest(new { message = "هذا الحساب ليس حساب موظف في الغرفة." });
        }

        await LoginHelper.SignIn(HttpContext, user);
        return Ok(new { fullName = user.FullName, role = user.Role });
    }
}
