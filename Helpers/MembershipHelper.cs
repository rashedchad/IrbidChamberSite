// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Helpers;

// Chamber membership: the membership number and the "members only" check.
// Used by the staff dashboard (gives the number when it accepts a membership request)
// and by the renewal, certificate of origin and payment pages.
public static class MembershipHelper
{
    // The next membership number: the biggest one so far + 1. The first member gets 100001.
    public static async Task<string> NextNumber(AppDbContext db)
    {
        var numbers = await db.Users
            .Where(u => u.MembershipNumber != null)
            .Select(u => u.MembershipNumber!)
            .ToListAsync();

        int biggest = 100000;
        foreach (string number in numbers)
        {
            if (int.TryParse(number, out int value) && value > biggest)
            {
                biggest = value;
            }
        }
        return (biggest + 1).ToString();
    }

    // Checks that a merchant is logged in and is a chamber member.
    // Returns null when everything is fine, or the Arabic message to show.
    public static string? MembersOnlyMessage(User? member)
    {
        if (member == null)
        {
            return LoginHelper.LoginNeeded;
        }
        if (member.MembershipNumber == null)
        {
            return "هذه الخدمة لأعضاء غرفة تجارة إربد فقط. يجب أن يكون لديك رقم عضوية، قدّم طلب تسجيل عضوية أولاً.";
        }
        return null;
    }

    // The accepted membership request of a member: renewal and certificate requests copy the business
    // name, registration number, owner and phone from it, so the merchant does not type them again.
    public static async Task<ServiceRequest?> GetMembershipRequest(AppDbContext db, int userId)
    {
        return await db.Requests
            .Where(r => r.UserId == userId && r.Type == RequestType.Membership && r.Status == RequestStatus.Accepted)
            .OrderByDescending(r => r.CreatedAt)
            .FirstOrDefaultAsync();
    }
}
