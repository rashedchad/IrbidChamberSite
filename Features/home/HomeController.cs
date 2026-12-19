// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Home page (home.html): the four numbers in the statistics section, counted from the real data.
// The news and announcements on the home page come from NewsController (news folder).
[ApiController]
public class HomeController : ControllerBase
{
    private readonly AppDbContext _db;

    public HomeController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/stats
    [HttpGet("api/stats")]
    public async Task<IActionResult> GetStats()
    {
        // Members = accepted membership requests.
        int members = await _db.Requests.CountAsync(r =>
            r.Type == RequestType.Membership && r.Status == RequestStatus.Accepted);

        // Companies = different commercial registration numbers in all the requests.
        int companies = await _db.Requests
            .Select(r => r.CommercialRegistrationNumber)
            .Distinct()
            .CountAsync();

        // Requests sent this year.
        int thisYear = DateTime.Now.Year;
        int requestsThisYear = await _db.Requests.CountAsync(r => r.CreatedAt.Year == thisYear);

        int events = await _db.Articles.CountAsync(a => a.Type == ArticleType.Event);

        return Ok(new { members, companies, requestsThisYear, events });
    }
}
