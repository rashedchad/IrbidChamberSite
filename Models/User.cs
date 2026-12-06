namespace IrbidChamberSite.Models;

// A person who can log in: a Member (merchant, signs up on the account page)
// or a Staff (chamber employee, created by the seed data, logs in on the staff login page).
public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";

    // We never store the real password, only a hash of it.
    public string PasswordHash { get; set; } = "";

    public UserRole Role { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
