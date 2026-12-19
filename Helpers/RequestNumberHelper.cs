// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Helpers;

// Used by the membership, renewal and certificate pages, which all create requests.
public static class RequestNumberHelper
{
    // The request number is the year plus the next id, for example R-2026-0004.
    public static async Task<string> NextNumber(AppDbContext db)
    {
        int lastId = await db.Requests.MaxAsync(r => (int?)r.Id) ?? 0;
        return $"R-{DateTime.Now.Year}-{lastId + 1:0000}";
    }
}
