// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// Who the user is on the site.
// Member = a merchant who signed up (account page).
// ChamberStaff = a chamber employee: requests, news and feedback (chamber staff login page).
// AcademyStaff = a training center employee: courses and course registrations (academy staff login page).
public enum UserRole
{
    Member,
    ChamberStaff,
    AcademyStaff
}

// Which service a request is for. Certificate = certificate of origin (شهادة المنشأ).
public enum RequestType
{
    Membership,
    Renewal,
    Certificate
}

// The two kinds of certificate of origin. Each one needs different documents.
public enum OriginType
{
    Foreign,     // منشأ أجنبي
    ArabLeague   // منشأ جامعة الدول العربية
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

// What a visitor sends with the feedback button: an opinion or a problem in the website.
public enum FeedbackKind
{
    Feedback,
    Problem
}
