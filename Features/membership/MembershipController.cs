// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Membership page (membership.html): a logged-in merchant sends a membership request with its documents.
// The answer is shown on the confirmation page (membership-success.html).
// When the chamber staff accept it, the merchant's account gets a membership number.
[ApiController]
public class MembershipController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public MembershipController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    // POST /api/requests/membership (sent as a form with files, not as JSON)
    [HttpPost("api/requests/membership")]
    public async Task<IActionResult> Create([FromForm] MembershipFormDto dto)
    {
        // A merchant account is needed, so the membership number can be given to it later.
        var member = await LoginHelper.GetMember(_db, User);
        if (member == null)
        {
            return Unauthorized(new { message = LoginHelper.LoginNeeded });
        }
        if (member.MembershipNumber != null)
        {
            return BadRequest(new { message = "حسابك عضو في الغرفة مسبقاً (رقم العضوية " + member.MembershipNumber + "). يمكنك تجديد العضوية من صفحة التجديد." });
        }

        string registrationNumber = dto.RegistrationNumber.Trim();

        // Business rule: only one membership request for the same commercial registration number
        // (a rejected one does not count, so the merchant can try again).
        bool alreadyExists = await _db.Requests.AnyAsync(r =>
            r.Type == RequestType.Membership &&
            r.Status != RequestStatus.Rejected &&
            r.CommercialRegistrationNumber == registrationNumber);
        if (alreadyExists)
        {
            return BadRequest(new { message = "يوجد طلب عضوية مسجل مسبقاً بنفس رقم السجل التجاري" });
        }

        // Put all the files in one list, with the kind of each one.
        var files = new List<(IFormFile File, string Kind)>();
        if (dto.IdCopy != null)
        {
            files.Add((dto.IdCopy, "صورة عن الهوية الشخصية"));
        }
        if (dto.CommercialRegister != null)
        {
            files.Add((dto.CommercialRegister, "السجل التجاري"));
        }
        if (dto.LeaseContract != null)
        {
            files.Add((dto.LeaseContract, "عقد إيجار"));
        }

        // Check every file before saving anything.
        foreach (var item in files)
        {
            string? problem = UploadHelper.CheckFile(item.File);
            if (problem != null)
            {
                return BadRequest(new { message = problem });
            }
        }

        var request = new ServiceRequest
        {
            RequestNumber = await RequestNumberHelper.NextNumber(_db),
            UserId = member.Id,
            Type = RequestType.Membership,
            Status = RequestStatus.Pending,
            OwnerName = dto.OwnerName.Trim(),
            NationalId = dto.NationalId.Trim(),
            Phone = dto.OwnerPhone.Trim(),
            Email = string.IsNullOrWhiteSpace(dto.OwnerEmail) ? null : dto.OwnerEmail.Trim(),
            EstablishmentName = dto.BusinessName.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            BusinessActivity = dto.BusinessActivity.Trim(),
            CommercialRegistrationNumber = registrationNumber,
            BusinessAddress = dto.BusinessAddress.Trim()
        };

        foreach (var item in files)
        {
            await UploadHelper.SaveFile(_env, request, item.File, item.Kind);
        }

        _db.Requests.Add(request);
        await _db.SaveChangesAsync();

        // The confirmation page shows these values.
        return Ok(new
        {
            request.RequestNumber,
            request.Status,
            ownerName = request.OwnerName,
            businessName = request.EstablishmentName,
            request.CreatedAt
        });
    }
}

// The data of the membership form. The names match the fields membership.js sends.
public class MembershipFormDto
{
    [Required(ErrorMessage = "الاسم الكامل مطلوب")]
    [StringLength(150)]
    public string OwnerName { get; set; } = "";

    [Required(ErrorMessage = "الرقم الوطني مطلوب")]
    [RegularExpression("^[0-9]{10}$", ErrorMessage = "يرجى إدخال رقم وطني صحيح يتكون من 10 أرقام")]
    public string NationalId { get; set; } = "";

    [Required(ErrorMessage = "رقم الهاتف مطلوب")]
    [RegularExpression("^07[0-9]{8}$", ErrorMessage = "يرجى إدخال رقم هاتف صحيح يبدأ بـ 07 ويتكون من 10 أرقام")]
    public string OwnerPhone { get; set; } = "";

    [EmailAddress(ErrorMessage = "البريد الإلكتروني غير صحيح")]
    [StringLength(200)]
    public string? OwnerEmail { get; set; }

    [Required(ErrorMessage = "الاسم التجاري مطلوب")]
    [StringLength(200)]
    public string BusinessName { get; set; } = "";

    [Required(ErrorMessage = "نوع المنشأة مطلوب")]
    [StringLength(50)]
    public string BusinessType { get; set; } = "";

    [Required(ErrorMessage = "النشاط التجاري مطلوب")]
    [StringLength(200)]
    public string BusinessActivity { get; set; } = "";

    [Required(ErrorMessage = "رقم السجل التجاري مطلوب")]
    [StringLength(50)]
    public string RegistrationNumber { get; set; } = "";

    [Required(ErrorMessage = "عنوان المنشأة مطلوب")]
    [StringLength(300)]
    public string BusinessAddress { get; set; } = "";

    // The attached files: ID copy, commercial register and lease contract. All of them are optional.
    public IFormFile? IdCopy { get; set; }
    public IFormFile? CommercialRegister { get; set; }
    public IFormFile? LeaseContract { get; set; }
}
