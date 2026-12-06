using System.Security.Claims;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace IrbidChamberSite.Helpers;

// Login code shared by the merchant account page (AccountController)
// and the staff login page (AcademyLoginController).
public static class LoginHelper
{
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
    // Used to save a request or a course registration under the merchant's account.
    public static int? GetMemberId(ClaimsPrincipal user)
    {
        if (user.Identity?.IsAuthenticated != true || !user.IsInRole("Member"))
        {
            return null;
        }
        return int.Parse(user.FindFirst(ClaimTypes.NameIdentifier)!.Value);
    }
}
