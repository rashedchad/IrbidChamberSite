namespace IrbidChamberSite.Models;

// A bill the merchant pays on the payment portal (eFAWATEERcom simulation).
// It is created when the staff accept a request (membership, renewal, certificate) or a course registration.
// One bill belongs to exactly one of them: RequestId or CourseRegistrationId.
public class Bill
{
    public int Id { get; set; }

    // The number the merchant uses to pay, like the eFAWATEERcom "billing number", for example 2026000001.
    public string BillNumber { get; set; } = "";

    // What the bill is for, in Arabic, for example "رسوم تسجيل عضوية - R-2026-0001".
    public string Description { get; set; } = "";

    // The amount in Jordanian dinars.
    public decimal Amount { get; set; }

    public BillStatus Status { get; set; } = BillStatus.Unpaid;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // The last day to pay (shown on the bill).
    public DateTime DueDate { get; set; }

    // Filled when the bill is paid: when, and the payment reference shown on the receipt.
    public DateTime? PaidAt { get; set; }
    public string? PaymentReference { get; set; }

    // The request or the course registration this bill is for.
    public int? RequestId { get; set; }
    public ServiceRequest? Request { get; set; }

    public int? CourseRegistrationId { get; set; }
    public CourseRegistration? CourseRegistration { get; set; }
}
