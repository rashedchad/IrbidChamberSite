// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Merchant account page (account.html): sign up, log in, and see "my requests".
// It also has "me" and "logout", which every page uses (navigation bar) for merchants and staff.
// This is separate from the two staff logins (StaffLoginController, AcademyLoginController):
// staff cannot log in here, and merchants cannot log in on the staff pages.
[ApiController]
public class AccountController : ControllerBase
{
    private readonly AppDbContext _db;

    public AccountController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/account/register: creates a merchant account and logs the merchant in.
    [HttpPost("api/account/register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        string email = dto.Email.Trim().ToLowerInvariant();

        bool emailUsed = await _db.Users.AnyAsync(u => u.Email == email);
        if (emailUsed)
        {
            return BadRequest(new { message = "هذا البريد الإلكتروني مسجل مسبقاً" });
        }

        // Everyone who signs up is a Member. Staff accounts are created by the seed data only.
        var user = new User
        {
            FullName = dto.FullName.Trim(),
            Email = email,
            PasswordHash = PasswordHelper.Hash(dto.Password),
            Role = UserRole.Member
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        await LoginHelper.SignIn(HttpContext, user);
        return Ok(new { fullName = user.FullName, role = user.Role });
    }

    // POST /api/account/login: merchants only.
    [HttpPost("api/account/login")]
    public async Task<IActionResult> Login(MemberLoginDto dto)
    {
        string email = dto.Email.Trim().ToLowerInvariant();

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        // The same message for a wrong email and a wrong password, so nobody can guess which emails exist.
        if (user == null || !PasswordHelper.Verify(dto.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "البريد الإلكتروني أو كلمة المرور غير صحيحة" });
        }

        // A staff account cannot use the merchant login.
        if (user.Role != UserRole.Member)
        {
            return BadRequest(new { message = "هذا حساب موظف. يرجى الدخول من صفحة دخول الموظفين." });
        }

        await LoginHelper.SignIn(HttpContext, user);
        return Ok(new { fullName = user.FullName, role = user.Role });
    }

    // POST /api/auth/logout: removes the login cookie (merchants and staff).
    [HttpPost("api/auth/logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok();
    }

    // GET /api/auth/me: tells the website if someone is logged in, who, and (for a merchant)
    // the membership number, so the pages know if the members-only services are open.
    [HttpGet("api/auth/me")]
    public async Task<IActionResult> Me()
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            return Ok(new { isLoggedIn = false });
        }

        var member = await LoginHelper.GetMember(_db, User);
        return Ok(new
        {
            isLoggedIn = true,
            fullName = User.Identity.Name,
            role = User.FindFirst(ClaimTypes.Role)?.Value,
            membershipNumber = member?.MembershipNumber,
            membershipExpiresAt = member?.MembershipExpiresAt
        });
    }

    // GET /api/account/my-requests: the logged-in merchant's requests and course registrations, newest first.
    [HttpGet("api/account/my-requests")]
    [Authorize(Roles = "Member")]
    public async Task<IActionResult> MyRequests()
    {
        int? userId = LoginHelper.GetMemberId(User);

        var requests = await _db.Requests
            .Include(r => r.Bill)
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var registrations = await _db.CourseRegistrations
            .Include(r => r.Course)
            .Include(r => r.Bill)
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var member = await _db.Users.FindAsync(userId);
        var membership = await MembershipHelper.GetMembershipRequest(_db, userId!.Value);

        return Ok(new
        {
            // The membership card at the top of the page (empty values = not a member yet).
            membershipNumber = member?.MembershipNumber,
            membershipExpiresAt = member?.MembershipExpiresAt,
            establishmentName = membership?.EstablishmentName,
            requests = requests.Select(r => new
            {
                r.RequestNumber,
                r.Type,
                r.Status,
                r.EstablishmentName,
                r.OriginType,
                r.StaffNote,
                r.CreatedAt,
                bill = BillHelper.Info(r.Bill) // the bill, once the merchant issued it on the payment portal
            }),
            registrations = registrations.Select(r => new
            {
                courseTitle = r.Course?.Title,
                r.Status,
                r.CreatedAt,
                bill = BillHelper.Info(r.Bill) // the course fees bill, once issued on the payment portal
            })
        });
    }
}

// The data of the sign-up form.
public class RegisterDto
{
    [Required(ErrorMessage = "الاسم الكامل مطلوب")]
    [StringLength(100)]
    public string FullName { get; set; } = "";

    [Required(ErrorMessage = "البريد الإلكتروني مطلوب")]
    [EmailAddress(ErrorMessage = "البريد الإلكتروني غير صحيح")]
    [StringLength(200)]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "كلمة المرور مطلوبة")]
    [StringLength(100, MinimumLength = 6, ErrorMessage = "كلمة المرور يجب أن تكون 6 أحرف على الأقل")]
    public string Password { get; set; } = "";
}

// The data of the merchant login form.
public class MemberLoginDto
{
    [Required(ErrorMessage = "البريد الإلكتروني مطلوب")]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "كلمة المرور مطلوبة")]
    public string Password { get; set; } = "";
}
