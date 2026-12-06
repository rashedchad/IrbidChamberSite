using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;

namespace IrbidChamberSite.Features;

// Renewal page (renewal.html): a merchant asks to renew a membership. No login is needed.
[ApiController]
public class RenewalController : ControllerBase
{
    private readonly AppDbContext _db;

    public RenewalController(AppDbContext db)
    {
        _db = db;
    }

    // POST /api/requests/renewal
    [HttpPost("api/requests/renewal")]
    public async Task<IActionResult> Create(RenewalDto dto)
    {
        var request = new ServiceRequest
        {
            RequestNumber = await RequestNumberHelper.NextNumber(_db),
            UserId = LoginHelper.GetMemberId(User), // saved under the merchant's account if logged in
            Type = RequestType.Renewal,
            Status = RequestStatus.Pending,
            EstablishmentName = dto.EstablishmentName.Trim(),
            CommercialRegistrationNumber = dto.CommercialRegistrationNumber.Trim(),
            OwnerName = dto.OwnerName.Trim(),
            Phone = dto.Phone.Trim(),
            Details = dto.Details?.Trim()
        };
        _db.Requests.Add(request);
        await _db.SaveChangesAsync();

        return Ok(new { request.RequestNumber, request.Type, request.Status });
    }
}

// The data of the renewal form.
public class RenewalDto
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

    // Optional notes ("string?" means it may be empty).
    [StringLength(1000)]
    public string? Details { get; set; }
}
