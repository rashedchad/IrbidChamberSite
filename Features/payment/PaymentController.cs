// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Payment portal (payment.html): a SIMULATION of paying a chamber bill through eFAWATEERcom (إي فواتيركم).
// No card or bank details are asked for or saved.
//
// 1) "Issue": the logged-in merchant picks one of their accepted requests or course registrations,
//    types the amount, and gets a bill with a 14-digit number.
// 2) "Inquiry": anyone with the bill number can see the bill (like eFAWATEERcom).
// 3) "Pay": plays the role of the eFAWATEERcom payment notification: it marks the bill as paid.
[ApiController]
public class PaymentController : ControllerBase
{
    private readonly AppDbContext _db;

    // The biggest amount one bill can have (a simple safety limit for the demo).
    private const decimal MaxAmount = 10000;

    public PaymentController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/payment/payables: what the logged-in merchant can pay for now:
    // accepted requests and accepted course registrations that are not paid yet.
    [HttpGet("api/payment/payables")]
    [Authorize(Roles = "Member")]
    public async Task<IActionResult> Payables()
    {
        int? userId = LoginHelper.GetMemberId(User);

        var requests = await _db.Requests
            .Include(r => r.Bill)
            .Where(r => r.UserId == userId && r.Status == RequestStatus.Accepted)
            .Where(r => r.Bill == null || r.Bill.Status == BillStatus.Unpaid)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var registrations = await _db.CourseRegistrations
            .Include(r => r.Course)
            .Include(r => r.Bill)
            .Where(r => r.UserId == userId && r.Status == RequestStatus.Accepted)
            .Where(r => r.Bill == null || r.Bill.Status == BillStatus.Unpaid)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var items = new List<object>();
        foreach (var r in requests)
        {
            items.Add(new
            {
                kind = "request",
                id = r.Id,
                number = r.RequestNumber,
                type = r.Type,
                title = r.EstablishmentName,
                officialFee = BillHelper.FeeFor(r.Type),
                bill = BillHelper.Info(r.Bill)
            });
        }
        foreach (var r in registrations)
        {
            items.Add(new
            {
                kind = "course",
                id = r.Id,
                number = "دورة",
                type = "Course",
                title = r.Course?.Title,
                officialFee = r.Course?.Fees ?? 0,
                bill = BillHelper.Info(r.Bill)
            });
        }
        return Ok(items);
    }

    // POST /api/payment/bills/issue: issues a bill for one request or course registration of the merchant.
    // If it already has an unpaid bill, that bill is replaced by the new one (new number, new amount).
    [HttpPost("api/payment/bills/issue")]
    public async Task<IActionResult> Issue(IssueBillDto dto)
    {
        int? userId = LoginHelper.GetMemberId(User);
        if (userId == null)
        {
            return Unauthorized(new { message = LoginHelper.LoginNeeded });
        }

        if (dto.Amount <= 0 || dto.Amount > MaxAmount)
        {
            return BadRequest(new { message = "يرجى إدخال مبلغ صحيح أكبر من صفر ولا يتجاوز " + MaxAmount + " دينار" });
        }

        var bill = new Bill
        {
            Amount = Math.Round(dto.Amount, 2),
            DueDate = DateTime.UtcNow.AddDays(BillHelper.DaysToPay)
        };
        Bill? oldBill;

        if (dto.ItemKind == "request")
        {
            var request = await _db.Requests.Include(r => r.Bill)
                .FirstOrDefaultAsync(r => r.Id == dto.ItemId && r.UserId == userId);
            if (request == null)
            {
                return NotFound(new { message = "الطلب غير موجود في حسابك" });
            }
            // Business rule: the fees are paid after the staff accept the request.
            if (request.Status != RequestStatus.Accepted)
            {
                return BadRequest(new { message = "يمكن إصدار الفاتورة بعد قبول الطلب من الموظف المختص فقط" });
            }
            oldBill = request.Bill;
            bill.RequestId = request.Id;
            bill.Description = "رسوم " + TypeName(request.Type) + " - " + request.RequestNumber + " - " + request.EstablishmentName;
        }
        else if (dto.ItemKind == "course")
        {
            var registration = await _db.CourseRegistrations.Include(r => r.Bill).Include(r => r.Course)
                .FirstOrDefaultAsync(r => r.Id == dto.ItemId && r.UserId == userId);
            if (registration == null)
            {
                return NotFound(new { message = "التسجيل غير موجود في حسابك" });
            }
            if (registration.Status != RequestStatus.Accepted)
            {
                return BadRequest(new { message = "يمكن إصدار الفاتورة بعد قبول التسجيل من مركز التدريب فقط" });
            }
            oldBill = registration.Bill;
            bill.CourseRegistrationId = registration.Id;
            bill.Description = "رسوم دورة " + registration.Course?.Title + " - " + registration.FullName;
        }
        else
        {
            return BadRequest(new { message = "يرجى اختيار الخدمة المراد دفعها" });
        }

        // Business rule: a bill is paid only once.
        if (oldBill != null && oldBill.Status == BillStatus.Paid)
        {
            return BadRequest(new { message = "تم دفع رسوم هذه الخدمة مسبقاً" });
        }
        if (oldBill != null)
        {
            _db.Bills.Remove(oldBill);
            await _db.SaveChangesAsync();
        }

        bill.BillNumber = await BillHelper.NewBillNumber(_db);
        _db.Bills.Add(bill);
        await _db.SaveChangesAsync();

        return Ok(BillResult(bill));
    }

    // GET /api/payment/bills/20261219483726: bill inquiry. Anyone with the bill number can see it.
    [HttpGet("api/payment/bills/{billNumber}")]
    public async Task<IActionResult> Inquiry(string billNumber)
    {
        var bill = await _db.Bills.FirstOrDefaultAsync(b => b.BillNumber == billNumber.Trim());
        if (bill == null)
        {
            return NotFound(new { message = "لم يتم العثور على الفاتورة، تأكد من رقم الفاتورة (14 رقماً)" });
        }

        return Ok(BillResult(bill));
    }

    // POST /api/payment/bills/20261219483726/pay: pays the bill (simulation).
    [HttpPost("api/payment/bills/{billNumber}/pay")]
    public async Task<IActionResult> Pay(string billNumber)
    {
        var bill = await _db.Bills.FirstOrDefaultAsync(b => b.BillNumber == billNumber.Trim());
        if (bill == null)
        {
            return NotFound(new { message = "لم يتم العثور على الفاتورة، تأكد من رقم الفاتورة (14 رقماً)" });
        }

        // Business rule: a bill is paid only once.
        if (bill.Status == BillStatus.Paid)
        {
            return BadRequest(new { message = "هذه الفاتورة مدفوعة مسبقاً" });
        }

        bill.Status = BillStatus.Paid;
        bill.PaidAt = DateTime.UtcNow;
        // The payment reference printed on the receipt, for example EFW-3F9A1C7B20.
        bill.PaymentReference = "EFW-" + Guid.NewGuid().ToString("N").Substring(0, 10).ToUpperInvariant();
        await _db.SaveChangesAsync();

        return Ok(BillResult(bill));
    }

    // The Arabic name of a request type, used in the bill description.
    private static string TypeName(RequestType type)
    {
        switch (type)
        {
            case RequestType.Membership: return "تسجيل عضوية";
            case RequestType.Renewal: return "تجديد عضوية";
            default: return "شهادة منشأ";
        }
    }

    // What the portal shows about a bill.
    private static object BillResult(Bill bill)
    {
        return new
        {
            bill.BillNumber,
            bill.Description,
            bill.Amount,
            bill.Status,
            bill.CreatedAt,
            bill.DueDate,
            bill.PaidAt,
            bill.PaymentReference,
            billerName = "غرفة تجارة إربد"
        };
    }
}

// The data of the "issue a bill" form.
public class IssueBillDto
{
    // "request" (membership, renewal, certificate) or "course" (academy registration).
    [Required]
    public string ItemKind { get; set; } = "";

    // The id of the request or the course registration.
    public int ItemId { get; set; }

    // The amount the merchant typed, in Jordanian dinars.
    public decimal Amount { get; set; }
}
