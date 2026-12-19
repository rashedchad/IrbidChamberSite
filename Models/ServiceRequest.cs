// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// One request sent by a logged-in merchant: membership, renewal or certificate of origin.
// (Saved in the "Requests" table.)
public class ServiceRequest
{
    public int Id { get; set; }

    // The number the merchant uses to track the request, for example R-2026-0001.
    public string RequestNumber { get; set; } = "";

    // The merchant account that sent the request (a merchant must be logged in to send one).
    public int? UserId { get; set; }
    public User? User { get; set; }

    public RequestType Type { get; set; }
    public RequestStatus Status { get; set; } = RequestStatus.Pending;

    public string EstablishmentName { get; set; } = "";
    public string CommercialRegistrationNumber { get; set; } = "";
    public string OwnerName { get; set; } = "";
    public string Phone { get; set; } = "";

    // Extra data filled by the membership form. Optional for renewal and certificate requests.
    public string? NationalId { get; set; }
    public string? Email { get; set; }
    public string? BusinessType { get; set; }
    public string? BusinessActivity { get; set; }
    public string? BusinessAddress { get; set; }

    // Renewal: the membership number being renewed.
    public string? MembershipNumber { get; set; }

    // Certificate of origin: the kind (foreign or Arab League), where the goods go, and what they are.
    public OriginType? OriginType { get; set; }
    public string? DestinationCountry { get; set; }

    // Free text: the goods description for a certificate, or notes. Optional.
    public string? Details { get; set; }

    // The note the staff writes when they accept or reject. Optional.
    public string? StaffNote { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // The files attached to the request (identity document, registration document...).
    public List<RequestDocument> Documents { get; set; } = new();

    // The bill to pay. The merchant issues it on the payment portal after the staff accept the request.
    public Bill? Bill { get; set; }
}
