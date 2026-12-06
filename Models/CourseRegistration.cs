namespace IrbidChamberSite.Models;

// One person who asked to join one course. Anyone can register (no account needed),
// then the academy staff accept or reject the registration.
public class CourseRegistration
{
    public int Id { get; set; }

    public int CourseId { get; set; }
    public Course? Course { get; set; }

    // The merchant account, if the person was logged in when they registered. Empty for a guest.
    public int? UserId { get; set; }
    public User? User { get; set; }

    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";

    public RequestStatus Status { get; set; } = RequestStatus.Pending;

    // The bill for the course fees, created when the academy staff accept the registration.
    public Bill? Bill { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
