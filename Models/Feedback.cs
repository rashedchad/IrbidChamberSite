// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// A note a visitor sends with the "ملاحظاتك" button on any page: an opinion or a website problem.
// The chamber staff read them on their dashboard.
public class Feedback
{
    public int Id { get; set; }
    public FeedbackKind Kind { get; set; }
    public string Message { get; set; } = "";

    // Optional, so the staff can answer.
    public string? Name { get; set; }
    public string? Email { get; set; }

    // The page the visitor was on when they sent it (helps to find a website problem).
    public string? PageUrl { get; set; }

    // The staff mark a note as done after they read or fix it.
    public bool IsDone { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
