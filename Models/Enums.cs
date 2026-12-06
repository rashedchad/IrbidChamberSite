namespace IrbidChamberSite.Models;

// Who the user is on the site.
// Member = a merchant who signed up (account page). Staff = a chamber employee (staff login page).
public enum UserRole
{
    Member,
    Staff
}

// Which service a request is for.
public enum RequestType
{
    Membership,
    Renewal,
    Certificate
}

// Where the request is in the process.
public enum RequestStatus
{
    Pending,
    Accepted,
    Rejected
}

// Is a bill paid? (payment portal)
public enum BillStatus
{
    Unpaid,
    Paid
}

// The kinds of content shown on the home page and the news page.
public enum ArticleType
{
    News,
    Event,
    Announcement,
    Tender
}
