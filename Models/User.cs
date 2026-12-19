// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// A person who can log in: a Member (merchant, signs up on the account page)
// or a staff member (ChamberStaff or AcademyStaff, created by the seed data, each with its own login page).
public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";

    // We never store the real password, only a hash of it.
    public string PasswordHash { get; set; } = "";

    public UserRole Role { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // The chamber membership number, for example 100001. It is given when the staff accept
    // the merchant's membership request. Empty = not a member yet.
    // Renewal, certificate of origin and payment need it.
    public string? MembershipNumber { get; set; }

    // The last day the membership is valid. Accepting a membership or a renewal adds one year.
    public DateTime? MembershipExpiresAt { get; set; }
}
