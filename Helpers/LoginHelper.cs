// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.Security.Claims;
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace IrbidChamberSite.Helpers;

// Login code shared by the three login pages: merchants (AccountController),
// chamber staff (StaffLoginController) and academy staff (AcademyLoginController).
public static class LoginHelper
{
    // The message every page shows when a service needs a logged-in merchant.
    public const string LoginNeeded = "يجب تسجيل الدخول بحساب التاجر أولاً لاستخدام هذه الخدمة.";

    // Writes the login cookie. The cookie remembers the user id, the name and the role.
    public static async Task SignIn(HttpContext http, User user)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, user.Role.ToString())
        };

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity));
    }

    // The id of the logged-in merchant, or null for a guest (or a staff member).
    public static int? GetMemberId(ClaimsPrincipal user)
    {
        if (user.Identity?.IsAuthenticated != true || !user.IsInRole("Member"))
        {
            return null;
        }
        return int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
    }

    // The logged-in merchant's account from the database, or null for a guest.
    public static async Task<User?> GetMember(AppDbContext db, ClaimsPrincipal user)
    {
        int? id = GetMemberId(user);
        if (id == null)
        {
            return null;
        }
        return await db.Users.FindAsync(id.Value);
    }
}
