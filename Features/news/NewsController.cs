// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// News page (news.html): the list of news, events, announcements and tenders. Everyone can read them.
// The home page uses the same list for its news and announcements columns.
[ApiController]
public class NewsController : ControllerBase
{
    private readonly AppDbContext _db;

    public NewsController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/articles?type=News&q=word&limit=10: the newest first. All the filters are optional.
    [HttpGet("api/articles")]
    public async Task<IActionResult> GetAll([FromQuery] ArticleType? type, [FromQuery] string? q, [FromQuery] int limit = 50)
    {
        IQueryable<Article> query = _db.Articles;

        if (type != null)
        {
            query = query.Where(a => a.Type == type);
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            string word = q.Trim();
            query = query.Where(a => a.Title.Contains(word) || a.Body.Contains(word));
        }

        // Keep the limit between 1 and 100.
        limit = Math.Clamp(limit, 1, 100);

        var articles = await query
            .OrderByDescending(a => a.PublishedAt)
            .Take(limit)
            .ToListAsync();

        // The list shows only the first part of the text.
        return Ok(articles.Select(a => new
        {
            a.Id,
            a.Title,
            a.Type,
            a.PublishedAt,
            summary = a.Body.Length > 120 ? a.Body.Substring(0, 120) + "..." : a.Body
        }));
    }
}
