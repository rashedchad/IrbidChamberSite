using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;

namespace IrbidChamberSite.Features;

// Certificate page (certificate.html): a merchant asks for a certificate. No login is needed.
[ApiController]
public class CertificateController : ControllerBase
{
    private readonly AppDbContext _db;

    public CertificateController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/requests/certificate
    [HttpPost("api/requests/certificate")]
    public async Task<IActionResult> Create(CertificateDto dto)
    {
        var request = new ServiceRequest
        {
            RequestNumber = await RequestNumberHelper.NextNumber(_db),
            UserId = LoginHelper.GetMemberId(User), // saved under the merchant's account if logged in
            Type = RequestType.Certificate,
            Status = RequestStatus.Pending,
            EstablishmentName = dto.EstablishmentName.Trim(),
            CommercialRegistrationNumber = dto.CommercialRegistrationNumber.Trim(),
            OwnerName = dto.OwnerName.Trim(),
            Phone = dto.Phone.Trim(),
            Details = dto.Details.Trim()
        };
        _db.Requests.Add(request);
        await _db.SaveChangesAsync();

        return Ok(new { request.RequestNumber, request.Type, request.Status });
    }
}

// The data of the certificate form.
public class CertificateDto
{
    [Required(ErrorMessage = "اسم المنشأة مطلوب")]
    [StringLength(200)]
    public string EstablishmentName { get; set; } = "";

    [Required(ErrorMessage = "رقم السجل التجاري مطلوب")]
    [StringLength(50)]
    public string CommercialRegistrationNumber { get; set; } = "";

    [Required(ErrorMessage = "اسم المالك مطلوب")]
    [StringLength(150)]
    public string OwnerName { get; set; } = "";

    [Required(ErrorMessage = "رقم الهاتف مطلوب")]
    [StringLength(30)]
    public string Phone { get; set; } = "";

    // The kind of certificate needed (required for a certificate request).
    [Required(ErrorMessage = "نوع الشهادة مطلوب")]
    [StringLength(1000)]
    public string Details { get; set; } = "";
}
