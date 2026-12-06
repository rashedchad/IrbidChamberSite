using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Payment portal (payment.html): a SIMULATION of paying a chamber bill through eFAWATEERcom (إي فواتيركم).
//
// How the real eFAWATEERcom works: the chamber is registered as a "biller", it sends its bills to eFAWATEERcom,
// the merchant pays the bill number from a bank app or eFAWATEERcom, and eFAWATEERcom tells the chamber
// that the bill was paid (payment notification). A real connection needs a biller contract and API keys.
//
// In this project: "Generate" issues the bill of an accepted request (bill number + amount),
// "Inquiry" shows a bill, and "Pay" plays the role of the payment notification: it marks the bill as paid.
// No card or bank details are asked for or saved.
[ApiController]
public class PaymentController : ControllerBase
{
    private readonly AppDbContext _db;

    public PaymentController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/payment/fees: how much each service costs, so the merchant knows the amount before paying.
    [HttpGet("api/payment/fees")]
    public IActionResult Fees()
    {
        return Ok(new[]
        {
            new { service = "رسوم تسجيل عضوية", amount = BillHelper.MembershipFee },
            new { service = "رسوم تجديد عضوية", amount = BillHelper.RenewalFee },
            new { service = "رسوم طلب شهادة", amount = BillHelper.CertificateFee }
        });
    }

    // POST /api/payment/bills/generate: the merchant gives a request number and gets its bill
    // (bill number + amount). If the request already has a bill, the same bill is returned.
    [HttpPost("api/payment/bills/generate")]
    public async Task<IActionResult> Generate(GenerateBillDto dto)
    {
        string number = dto.RequestNumber.Trim().ToUpperInvariant();

        var request = await _db.Requests
            .Include(r => r.Bill)
            .FirstOrDefaultAsync(r => r.RequestNumber == number);
        if (request == null)
        {
            return NotFound(new { message = "لم يتم العثور على الطلب، تأكد من الرقم المرجعي" });
        }

        // Business rule: the fees are paid after the staff accept the request.
        if (request.Status == RequestStatus.Pending)
        {
            return BadRequest(new { message = "طلبك قيد المراجعة. يمكن إصدار الفاتورة بعد قبول الطلب من الموظف المختص." });
        }
        if (request.Status == RequestStatus.Rejected)
        {
            return BadRequest(new { message = "هذا الطلب مرفوض، لذلك لا توجد رسوم للدفع." });
        }

        // One bill per request: give back the one that exists, or create it now.
        var bill = request.Bill;
        if (bill == null)
        {
            await BillHelper.AddBillForRequest(_db, request);
            await _db.SaveChangesAsync();
            bill = await _db.Bills.FirstAsync(b => b.RequestId == request.Id);
        }

        return Ok(BillResult(bill));
    }

    // GET /api/payment/bills/2026000001: bill inquiry. Anyone with the bill number can see it (like tracking).
    [HttpGet("api/payment/bills/{billNumber}")]
    public async Task<IActionResult> Inquiry(string billNumber)
    {
        var bill = await _db.Bills.FirstOrDefaultAsync(b => b.BillNumber == billNumber.Trim());
        if (bill == null)
        {
            return NotFound(new { message = "لم يتم العثور على الفاتورة، تأكد من رقم الفاتورة" });
        }

        return Ok(BillResult(bill));
    }

    // POST /api/payment/bills/2026000001/pay: pays the bill (simulation).
    [HttpPost("api/payment/bills/{billNumber}/pay")]
    public async Task<IActionResult> Pay(string billNumber)
    {
        var bill = await _db.Bills.FirstOrDefaultAsync(b => b.BillNumber == billNumber.Trim());
        if (bill == null)
        {
            return NotFound(new { message = "لم يتم العثور على الفاتورة، تأكد من رقم الفاتورة" });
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

// The data of the "generate a bill" form: the request number, for example R-2026-0001.
public class GenerateBillDto
{
    [Required(ErrorMessage = "رقم الطلب مطلوب")]
    [StringLength(30)]
    public string RequestNumber { get; set; } = "";
}
