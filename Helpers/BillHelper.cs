// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Helpers;

// Bills for the payment portal (Features/payment). The merchant issues a bill there for one accepted
// request or course registration, and every page that shows a bill (tracking, my account, dashboards) uses Info().
public static class BillHelper
{
    // The official fees of each request type, in Jordanian dinars. Demo amounts: change them here.
    // The portal shows them as a hint; the merchant types the amount to pay.
    // (Course fees come from each course, set on the course management page.)
    public const decimal MembershipFee = 100;
    public const decimal RenewalFee = 50;
    public const decimal CertificateFee = 10;

    // How many days the merchant has to pay.
    public const int DaysToPay = 30;

    // The official fee of a request type (shown as a hint on the payment portal).
    public static decimal FeeFor(RequestType type)
    {
        switch (type)
        {
            case RequestType.Membership: return MembershipFee;
            case RequestType.Renewal: return RenewalFee;
            default: return CertificateFee;
        }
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

    // A new bill number: 14 digits = today's date (8 digits, like 20261219) + 6 random digits.
    // We try again in the (very rare) case the number is already used.
    public static async Task<string> NewBillNumber(AppDbContext db)
    {
        while (true)
        {
            string number = DateTime.Now.ToString("yyyyMMdd") + Random.Shared.Next(0, 1000000).ToString("000000");
            bool used = await db.Bills.AnyAsync(b => b.BillNumber == number);
            if (!used)
            {
                return number;
            }
        }
    }
}
