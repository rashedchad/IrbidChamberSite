// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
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

        // Demo chamber staff account:  staff@chamber.test / Staff@123   (/staff-login/staff-login.html)
        db.Users.Add(new User
        {
            FullName = "موظف الغرفة",
            Email = "staff@chamber.test",
            PasswordHash = PasswordHelper.Hash("Staff@123"),
            Role = UserRole.ChamberStaff
        });

        // Demo academy staff account:  academy@chamber.test / Academy@123   (/academy-login/academy-login.html)
        db.Users.Add(new User
        {
            FullName = "موظف مركز التدريب",
            Email = "academy@chamber.test",
            PasswordHash = PasswordHelper.Hash("Academy@123"),
            Role = UserRole.AcademyStaff
        });

        // Demo merchant who IS a chamber member:  member@chamber.test / Member@123
        var member = new User
        {
            FullName = "أحمد التاجر",
            Email = "member@chamber.test",
            PasswordHash = PasswordHelper.Hash("Member@123"),
            Role = UserRole.Member,
            MembershipNumber = "100001",
            MembershipExpiresAt = DateTime.UtcNow.AddMonths(2)
        };
        db.Users.Add(member);

        // Demo merchant who is NOT a member yet:  trader@chamber.test / Trader@123
        // (renewal, certificate of origin and payment show the "members only" message to him).
        db.Users.Add(new User
        {
            FullName = "سامي الخطيب",
            Email = "trader@chamber.test",
            PasswordHash = PasswordHelper.Hash("Trader@123"),
            Role = UserRole.Member
        });
        db.SaveChanges();

        int year = DateTime.Now.Year;
        DateTime now = DateTime.UtcNow;

        // The member's own requests.
        var accepted = new ServiceRequest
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
            BusinessAddress = "إربد - شارع الجامعة",
            StaffNote = "تمت الموافقة على الطلب (بيانات تجريبية)",
            CreatedAt = now.AddMonths(-5)
        };
        db.Requests.Add(accepted);
        db.Requests.Add(new ServiceRequest
        {
            RequestNumber = $"R-{year}-0002",
            UserId = member.Id,
            Type = RequestType.Certificate,
            Status = RequestStatus.Accepted,
            MembershipNumber = "100001",
            OriginType = OriginType.Foreign,
            DestinationCountry = "السعودية",
            Details = "ملابس جاهزة - 120 كرتونة",
            EstablishmentName = "شركة الأفق للتجارة",
            CommercialRegistrationNumber = "10234",
            OwnerName = "أحمد التاجر",
            Phone = "0790000001",
            StaffNote = "تمت الموافقة، يرجى دفع الرسوم",
            CreatedAt = now.AddDays(-12)
        });
        db.Requests.Add(new ServiceRequest
        {
            RequestNumber = $"R-{year}-0003",
            UserId = member.Id,
            Type = RequestType.Certificate,
            Status = RequestStatus.Pending,
            MembershipNumber = "100001",
            OriginType = OriginType.ArabLeague,
            DestinationCountry = "مصر",
            Details = "مواد غذائية معلبة - 40 طبلية",
            EstablishmentName = "شركة الأفق للتجارة",
            CommercialRegistrationNumber = "10234",
            OwnerName = "أحمد التاجر",
            Phone = "0790000001",
            CreatedAt = now.AddDays(-2)
        });

        // Requests of other (guest) merchants, spread over the last months, so the dashboard charts have data.
        string[] names = { "مؤسسة النور للخدمات", "شركة السهل الأخضر", "مكتبة الجامعة", "معرض الشمال للأثاث", "صيدلية الحياة", "مطعم بيت إربد", "شركة اليرموك للإلكترونيات", "محلات الوفاء للأقمشة" };
        RequestType[] types = { RequestType.Membership, RequestType.Renewal, RequestType.Certificate, RequestType.Membership, RequestType.Renewal, RequestType.Membership, RequestType.Certificate, RequestType.Membership };
        RequestStatus[] statuses = { RequestStatus.Pending, RequestStatus.Accepted, RequestStatus.Rejected, RequestStatus.Accepted, RequestStatus.Pending, RequestStatus.Pending, RequestStatus.Accepted, RequestStatus.Rejected };
        int[] daysAgo = { 1, 20, 35, 50, 70, 95, 120, 140 };
        for (int i = 0; i < names.Length; i++)
        {
            db.Requests.Add(new ServiceRequest
            {
                RequestNumber = $"R-{year}-{i + 4:0000}",
                Type = types[i],
                Status = statuses[i],
                EstablishmentName = names[i],
                CommercialRegistrationNumber = (20100 + i).ToString(),
                OwnerName = "تاجر تجريبي " + (i + 1),
                Phone = "07900001" + (10 + i),
                MembershipNumber = types[i] == RequestType.Membership ? null : (100002 + i).ToString(),
                OriginType = types[i] == RequestType.Certificate ? OriginType.Foreign : null,
                DestinationCountry = types[i] == RequestType.Certificate ? "العراق" : null,
                StaffNote = statuses[i] == RequestStatus.Rejected ? "الوثائق المرفقة غير واضحة (بيانات تجريبية)" : null,
                CreatedAt = now.AddDays(-daysAgo[i])
            });
        }

        // The academy courses. Every course costs 50 JD, has 20 seats and starts one week after the database is created.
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
        // The member's Power BI registration is accepted and not paid yet: try it on the payment portal.
        var python = courses.First(c => c.Title == "Python");
        var powerBi = courses.First(c => c.Title == "Power BI");
        var icdl = courses.First(c => c.Title == "ICDL");
        db.CourseRegistrations.AddRange(
            new CourseRegistration { CourseId = python.Id, FullName = "متدرب تجريبي 1", Phone = "0790000011", Email = "trainee1@example.com" },
            new CourseRegistration { CourseId = powerBi.Id, UserId = member.Id, FullName = "أحمد التاجر", Phone = "0790000001", Email = "member@chamber.test", Status = RequestStatus.Accepted },
            new CourseRegistration { CourseId = icdl.Id, FullName = "متدرب تجريبي 3", Phone = "0790000013", Email = "trainee3@example.com", Status = RequestStatus.Rejected });
        db.SaveChanges();

        // Demo test text for the news and article pages (several paragraphs, separated by empty lines).
        const string demoText =
            "هذا نص تجريبي لأغراض مشروع التخرج، وليس خبراً حقيقياً من غرفة تجارة إربد. يُستخدم هذا النص لعرض شكل صفحة الخبر وتجربة طريقة عرض الفقرات والعناوين.\n\n" +
            "تواصل غرفة تجارة إربد جهودها في دعم القطاع التجاري في المحافظة، من خلال تنظيم اللقاءات والورش التي تجمع التجار وأصحاب الأعمال مع الجهات الرسمية، لبحث التحديات التي تواجه السوق المحلي واقتراح الحلول المناسبة لها.\n\n" +
            "وأكدت الغرفة أهمية التحول الرقمي في تقديم الخدمات، حيث أصبح بإمكان التاجر تقديم طلبات العضوية والتجديد وشهادات المنشأ إلكترونياً، ومتابعة حالة الطلب ودفع الرسوم عبر نظام إي فواتيركم دون الحاجة لمراجعة مقر الغرفة.\n\n" +
            "ودعت الغرفة جميع الأعضاء إلى تحديث بياناتهم والاستفادة من البرامج التدريبية التي يقدمها مركز التدريب التابع للغرفة، والتي تشمل مجالات التسويق والمحاسبة والتكنولوجيا واللغات.";

        db.Articles.AddRange(
            NewArticle("غرفة تجارة إربد تنظم مؤتمراً لدعم القطاع التجاري", ArticleType.News, now.AddDays(-3), demoText),
            NewArticle("إطلاق مبادرات جديدة لدعم أصحاب الأعمال", ArticleType.News, now.AddDays(-9), demoText),
            NewArticle("الغرفة تطلق خدمة شهادة المنشأ إلكترونياً", ArticleType.News, now.AddDays(-15), demoText),
            NewArticle("الإعلان عن فعاليات وأنشطة الغرفة القادمة", ArticleType.News, now.AddDays(-24), demoText),
            NewArticle("ملتقى رواد الأعمال في إربد", ArticleType.Event, now.AddDays(10), demoText),
            NewArticle("ورشة عمل: التصدير للأسواق الجديدة", ArticleType.Event, now.AddDays(18), demoText),
            NewArticle("معرض المنتجات المحلية في وسط البلد", ArticleType.Event, now.AddDays(30), demoText),
            NewArticle("إعلان طرح عطاء رقم (1/" + year + ") لتوريد أجهزة حاسوب", ArticleType.Tender, now.AddDays(-6), demoText),
            NewArticle("إعلان طرح عطاء رقم (2/" + year + ") لأعمال صيانة المبنى", ArticleType.Tender, now.AddDays(-20), demoText),
            NewArticle("إعلان هام لأعضاء الغرفة بخصوص تجديد العضوية", ArticleType.Announcement, now.AddDays(-4), demoText),
            NewArticle("تعديل ساعات الدوام خلال شهر رمضان", ArticleType.Announcement, now.AddDays(-30), demoText));

        // Demo notes from the feedback button, so the staff "feedback" part is not empty.
        db.Feedbacks.AddRange(
            new Feedback { Kind = FeedbackKind.Feedback, Message = "الموقع الجديد سهل الاستخدام، شكراً لكم على خدمة الدفع الإلكتروني.", Name = "زائر تجريبي", PageUrl = "/home/home.html", CreatedAt = now.AddDays(-1) },
            new Feedback { Kind = FeedbackKind.Problem, Message = "لم تظهر الخريطة في أسفل الصفحة عند فتح الموقع من الهاتف.", PageUrl = "/news/news.html", CreatedAt = now.AddDays(-3) },
            new Feedback { Kind = FeedbackKind.Feedback, Message = "أتمنى إضافة دورات في التجارة الإلكترونية.", Email = "visitor@example.com", PageUrl = "/academy/academy.html", CreatedAt = now.AddDays(-8), IsDone = true });

        // A demo paid bill (14-digit number) for the accepted membership. The accepted certificate and the
        // Power BI registration have no bill yet: the member issues one on the payment portal.
        db.Bills.Add(new Bill
        {
            BillNumber = $"{year}0101000001",
            Description = "رسوم تسجيل عضوية - " + accepted.RequestNumber + " - " + accepted.EstablishmentName,
            Amount = BillHelper.MembershipFee,
            Status = BillStatus.Paid,
            CreatedAt = now.AddMonths(-5),
            DueDate = now.AddMonths(-4),
            PaidAt = now.AddMonths(-5).AddDays(2),
            PaymentReference = "EFW-DEMO000001",
            RequestId = accepted.Id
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

    private static Article NewArticle(string title, ArticleType type, DateTime date, string body)
    {
        return new Article { Title = title, Type = type, PublishedAt = date.Date, Body = body };
    }
}
