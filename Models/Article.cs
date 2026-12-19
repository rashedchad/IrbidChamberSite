// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// A news item, event, announcement or tender shown on the site.
public class Article
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public ArticleType Type { get; set; }

    // Optional picture path. Not used yet by the pages.
    public string? ImagePath { get; set; }

    // The date shown on the site. For an event, this is the event date.
    public DateTime PublishedAt { get; set; }
}
