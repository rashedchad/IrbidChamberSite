using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Helpers;

// Bills for the payment portal (Features/payment). Used by the staff dashboards (they create the bills
// when they accept) and by every page that shows a bill (tracking, my account, dashboards).
public static class BillHelper
{
    // The fees of each request type, in Jordanian dinars. Demo amounts: change them here.
    // (Course fees come from each course, set on the course management page.)
    public const decimal MembershipFee = 100;
    public const decimal RenewalFee = 50;
    public const decimal CertificateFee = 10;

    // How many days the merchant has to pay.
    private const int DaysToPay = 30;

    // Creates the bill of an accepted request (membership, renewal or certificate).
    // It is added to the database context; the caller saves.
    public static async Task AddBillForRequest(AppDbContext db, ServiceRequest request)
    {
        decimal amount;
        string what;
        switch (request.Type)
        {
            case RequestType.Membership:
                amount = MembershipFee;
                what = "رسوم تسجيل عضوية";
                break;
            case RequestType.Renewal:
                amount = RenewalFee;
                what = "رسوم تجديد عضوية";
                break;
            default:
                amount = CertificateFee;
                what = "رسوم طلب شهادة";
                break;
        }

        db.Bills.Add(new Bill
        {
            BillNumber = await NextBillNumber(db),
            Description = what + " - " + request.RequestNumber + " - " + request.EstablishmentName,
            Amount = amount,
            DueDate = DateTime.UtcNow.AddDays(DaysToPay),
            RequestId = request.Id
        });
    }

    // Creates the bill of an accepted course registration (the course fees).
    public static async Task AddBillForRegistration(AppDbContext db, CourseRegistration registration, Course course)
    {
        db.Bills.Add(new Bill
        {
            BillNumber = await NextBillNumber(db),
            Description = "رسوم دورة " + course.Title + " - " + registration.FullName,
            Amount = course.Fees,
            DueDate = DateTime.UtcNow.AddDays(DaysToPay),
            CourseRegistrationId = registration.Id
        });
    }

    // The bill details that the pages show (null when there is no bill yet).
    public static object? Info(Bill? bill)
    {
        if (bill == null)
        {
            return null;
        }

        return new
        {
            bill.BillNumber,
            bill.Amount,
            bill.Status,
            bill.DueDate,
            bill.PaidAt,
            bill.PaymentReference
        };
    }

    // The bill number is the year plus the next id with 6 digits, for example 2026000001.
    private static async Task<string> NextBillNumber(AppDbContext db)
    {
        int lastId = await db.Bills.MaxAsync(b => (int?)b.Id) ?? 0;
        return $"{DateTime.Now.Year}{lastId + 1:000000}";
    }
}
