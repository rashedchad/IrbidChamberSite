using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;

namespace IrbidChamberSite.Data;

// Fills an empty database with demo data, so the website has something to show.
// All of this is fake data for the graduation demo.
public static class SeedData
{
    public static void Seed(AppDbContext db)
    {
        // If there are already users, the data was added before. Do nothing.
        if (db.Users.Any())
        {
            return;
        }

        // Demo staff account:  staff@chamber.test / Staff@123   (staff login page)
        db.Users.Add(new User
        {
            FullName = "موظف الغرفة",
            Email = "staff@chamber.test",
            PasswordHash = PasswordHelper.Hash("Staff@123"),
            Role = UserRole.Staff
        });

        // Demo merchant account:  member@chamber.test / Member@123   (account page). The demo requests below are his.
        var member = new User
        {
            FullName = "أحمد التاجر",
            Email = "member@chamber.test",
            PasswordHash = PasswordHelper.Hash("Member@123"),
            Role = UserRole.Member
        };
        db.Users.Add(member);
        db.SaveChanges();

        int year = DateTime.Now.Year;

        db.Requests.AddRange(
            new ServiceRequest
            {
                RequestNumber = $"R-{year}-0001",
                UserId = member.Id,
                Type = RequestType.Membership,
                Status = RequestStatus.Accepted,
                EstablishmentName = "شركة الأفق للتجارة",
                CommercialRegistrationNumber = "10234",
                OwnerName = "أحمد التاجر",
                Phone = "0790000001",
                NationalId = "9990000001",
                Email = "afaq@example.com",
                BusinessType = "شركة",
                BusinessActivity = "تجارة عامة",
                Governorate = "إربد",
                BusinessAddress = "إربد - شارع الجامعة",
                StaffNote = "تمت الموافقة على الطلب (بيانات تجريبية)"
            },
            new ServiceRequest
            {
                RequestNumber = $"R-{year}-0002",
                UserId = member.Id,
                Type = RequestType.Membership,
                Status = RequestStatus.Pending,
                EstablishmentName = "مؤسسة النور للخدمات",
                CommercialRegistrationNumber = "10567",
                OwnerName = "أحمد التاجر",
                Phone = "0790000001",
                NationalId = "9990000001",
                Email = "afaq@example.com",
                BusinessType = "مؤسسة فردية",
                BusinessActivity = "خدمات مكتبية",
                Governorate = "إربد",
                BusinessAddress = "إربد - وسط البلد"
            },
            new ServiceRequest
            {
                RequestNumber = $"R-{year}-0003",
                UserId = member.Id,
                Type = RequestType.Certificate,
                Status = RequestStatus.Pending,
                EstablishmentName = "شركة الأفق للتجارة",
                CommercialRegistrationNumber = "10234",
                OwnerName = "أحمد التاجر",
                Phone = "0790000001",
                Details = "شهادة عضوية"
            });

        // The academy courses (the same list the academy page had before it was connected to the database).
        // Every course costs 50 JD, has 20 seats and starts one week after the database is created.
        var startDate = DateOnly.FromDateTime(DateTime.Today).AddDays(7);
        var courses = new List<Course>
        {
            NewCourse("إدخال بيانات وطباعة", "technology", "الأحد - الثلاثاء - الخميس", "11:30 - 1:00", startDate),
            NewCourse("إنجليزي محادثة", "language", "السبت والاثنين", "السبت 2:00 - 4:00، الاثنين 3:00 - 5:00", startDate),
            NewCourse("CCNA", "technology", "السبت فقط", "9:00 - 1:00", startDate),
            NewCourse("تسويق إلكتروني", "marketing", "الأحد - الثلاثاء - الخميس", "1:00 - 2:30", startDate),
            NewCourse("تصميم الألعاب بلغة Unity", "technology", "أونلاين", "7:00 - 9:00", startDate),
            NewCourse("Python", "technology", "الاثنين - الأربعاء", "1:00 - 2:30", startDate),
            NewCourse("Power BI", "technology", "الاثنين - الأربعاء", "1:00 - 3:00", startDate),
            NewCourse("موارد بشرية HR", "business", "الاثنين - الأربعاء", "11:00 - 12:30", startDate),
            NewCourse("تدريب مدربين TOT", "business", "الاثنين - الأربعاء", "12:30 - 2:00", startDate),
            NewCourse("ICDL", "technology", "الأحد - الثلاثاء - الخميس", "10:00 - 11:30", startDate),
            NewCourse("ذكاء اصطناعي", "technology", "الاثنين - الأربعاء", "11:00 - 1:00", startDate),
            NewCourse("إدارة مشاريع", "business", "الاثنين - الأربعاء", "2:00 - 3:30", startDate),
            NewCourse("ضريبة مبيعات", "business", "السبت فقط", "11:00 - 2:00", startDate),
            NewCourse("سايبر", "technology", "السبت فقط", "1:00 - 5:00", startDate),
            NewCourse("تأهيل المحاسبين لسوق العمل", "business", "الأحد - الثلاثاء - الخميس", "1:00 - 2:30", startDate),
            NewCourse("تحليل قوائم مالية", "business", "الأحد - الثلاثاء - الخميس", "2:30 - 4:00", startDate),
            NewCourse("علم بيانات", "technology", "الاثنين - الأربعاء", "2:30 - 4:00", startDate),
            NewCourse("إكسل متقدم", "technology", "الأحد - الثلاثاء - الخميس", "11:30 - 1:00", startDate)
        };
        db.Courses.AddRange(courses);
        db.SaveChanges();

        // A few demo registrations, so the academy dashboard is not empty (fake names and numbers).
        var python = courses.First(c => c.Title == "Python");
        var powerBi = courses.First(c => c.Title == "Power BI");
        var icdl = courses.First(c => c.Title == "ICDL");
        db.CourseRegistrations.AddRange(
            new CourseRegistration { CourseId = python.Id, FullName = "متدرب تجريبي 1", Phone = "0790000011", Email = "trainee1@example.com" },
            new CourseRegistration { CourseId = powerBi.Id, FullName = "متدرب تجريبي 2", Phone = "0790000012", Email = "trainee2@example.com", Status = RequestStatus.Accepted },
            new CourseRegistration { CourseId = icdl.Id, FullName = "متدرب تجريبي 3", Phone = "0790000013", Email = "trainee3@example.com", Status = RequestStatus.Rejected });

        const string demoText = "هذا نص تجريبي لأغراض مشروع التخرج، وليس خبراً حقيقياً من غرفة تجارة إربد.";

        db.Articles.AddRange(
            new Article
            {
                Title = "غرفة تجارة إربد تنظم مؤتمراً لدعم القطاع التجاري",
                Body = demoText,
                Type = ArticleType.News,
                PublishedAt = new DateTime(2026, 11, 1)
            },
            new Article
            {
                Title = "إطلاق مبادرات جديدة لدعم أصحاب الأعمال",
                Body = demoText,
                Type = ArticleType.News,
                PublishedAt = new DateTime(2026, 10, 25)
            },
            new Article
            {
                Title = "الإعلان عن فعاليات وأنشطة الغرفة القادمة",
                Body = demoText,
                Type = ArticleType.News,
                PublishedAt = new DateTime(2026, 10, 20)
            },
            new Article
            {
                Title = "ملتقى رواد الأعمال في إربد",
                Body = demoText,
                Type = ArticleType.Event,
                PublishedAt = new DateTime(2026, 12, 5)
            },
            new Article
            {
                Title = "ورشة عمل: التصدير للأسواق الجديدة",
                Body = demoText,
                Type = ArticleType.Event,
                PublishedAt = new DateTime(2026, 12, 12)
            },
            new Article
            {
                Title = "إعلان طرح عطاء رقم (1/2025)",
                Body = demoText,
                Type = ArticleType.Tender,
                PublishedAt = new DateTime(2025, 4, 18)
            },
            new Article
            {
                Title = "إعلان هام لأعضاء الغرفة",
                Body = demoText,
                Type = ArticleType.Announcement,
                PublishedAt = new DateTime(2025, 4, 10)
            });

        db.SaveChanges();

        // Demo bills (payment portal): the accepted demo requests get an unpaid bill, like the staff
        // dashboards create when they accept. Try paying them on /payment/payment.html.
        var acceptedRequest = db.Requests.First(r => r.RequestNumber == $"R-{year}-0001");
        var acceptedRegistration = db.CourseRegistrations.First(r => r.CourseId == powerBi.Id);
        db.Bills.AddRange(
            new Bill
            {
                BillNumber = $"{year}000001",
                Description = "رسوم تسجيل عضوية - " + acceptedRequest.RequestNumber + " - " + acceptedRequest.EstablishmentName,
                Amount = BillHelper.MembershipFee,
                DueDate = DateTime.UtcNow.AddDays(30),
                RequestId = acceptedRequest.Id
            },
            new Bill
            {
                BillNumber = $"{year}000002",
                Description = "رسوم دورة " + powerBi.Title + " - " + acceptedRegistration.FullName,
                Amount = powerBi.Fees,
                DueDate = DateTime.UtcNow.AddDays(30),
                CourseRegistrationId = acceptedRegistration.Id
            });
        db.SaveChanges();
    }

    // Makes one academy course with the values that are the same for all the demo courses.
    private static Course NewCourse(string title, string category, string days, string time, DateOnly startDate)
    {
        return new Course
        {
            Title = title,
            Description = "",
            Category = category,
            Days = days,
            Time = time,
            Fees = 50,
            Seats = 20,
            StartDate = startDate
        };
    }
}
