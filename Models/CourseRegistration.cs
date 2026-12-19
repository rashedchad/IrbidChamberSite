// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// One person who asked to join one course. A logged-in account is needed to register,
// then the academy staff accept or reject the registration.
public class CourseRegistration
{
    public int Id { get; set; }

    public int CourseId { get; set; }
    public Course? Course { get; set; }

    // The account that registered.
    public int? UserId { get; set; }
    public User? User { get; set; }

    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";

    public RequestStatus Status { get; set; } = RequestStatus.Pending;

    // The bill for the course fees, issued by the merchant on the payment portal after the registration is accepted.
    public Bill? Bill { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
