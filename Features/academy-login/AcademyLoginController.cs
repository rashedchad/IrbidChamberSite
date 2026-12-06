using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Staff login page (academy-login.html): log in, log out, and "who am I".
// Only staff accounts can log in here. Merchants log in on the account page (AccountController).
// "me" and "logout" are used by every page (navigation bar) for staff and merchants.
[ApiController]
public class AcademyLoginController : ControllerBase
{
    private readonly AppDbContext _db;

    public AcademyLoginController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/auth/login: checks the email and password, then writes the login cookie.
    [HttpPost("api/auth/login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        string email = dto.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        // The same message for a wrong email and a wrong password, so nobody can guess which emails exist.
        if (user == null || !PasswordHelper.Verify(dto.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
        }

        // A merchant account cannot use the staff login.
        if (user.Role != UserRole.Staff)
        {
            return BadRequest(new { message = "هذا الحساب ليس حساب موظف. سجّل الدخول من صفحة حسابي." });
        }

        await LoginHelper.SignIn(HttpContext, user);
        return Ok(new { fullName = user.FullName, role = user.Role });
    }

    // POST /api/auth/logout: removes the login cookie.
    [HttpPost("api/auth/logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok();
    }

    // GET /api/auth/me: tells the website if someone is logged in, and who.
    [HttpGet("api/auth/me")]
    public IActionResult Me()
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            return Ok(new { isLoggedIn = false });
        }

        return Ok(new
        {
            isLoggedIn = true,
            fullName = User.Identity.Name,
            role = User.FindFirst(ClaimTypes.Role)?.Value
        });
    }
}

// The data of the login form.
public class LoginDto
{
    [Required(ErrorMessage = "البريد الإلكتروني مطلوب")]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "كلمة المرور مطلوبة")]
    public string Password { get; set; } = "";
}
