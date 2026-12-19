// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using Microsoft.AspNetCore.Mvc;

namespace IrbidChamberSite.Features;

// Article page (article.html): one news item, event, announcement or tender with its full text.
[ApiController]
public class ArticleController : ControllerBase
{
    private readonly AppDbContext _db;

    public ArticleController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/articles/3
    [HttpGet("api/articles/{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var article = await _db.Articles.FindAsync(id);
        if (article == null)
        {
            return NotFound(new { message = "الخبر غير موجود" });
        }

        return Ok(new
        {
            article.Id,
            article.Title,
            article.Body,
            article.Type,
            article.PublishedAt
        });
    }
}
