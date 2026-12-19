// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Renewal page (renewal.html): a logged-in member asks to renew the membership.
// The merchant gives the membership number and one file (ID copy or the old membership certificate).
[ApiController]
public class RenewalController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public RenewalController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    // POST /api/requests/renewal (sent as a form with a file)
    [HttpPost("api/requests/renewal")]
    public async Task<IActionResult> Create([FromForm] RenewalDto dto)
    {
        // Business rule: only a logged-in chamber member can renew.
        var member = await LoginHelper.GetMember(_db, User);
        string? notAllowed = MembershipHelper.MembersOnlyMessage(member);
        if (notAllowed != null)
        {
            return BadRequest(new { message = notAllowed });
        }

        // The number must be the member's own membership number.
        if (dto.MembershipNumber.Trim() != member!.MembershipNumber)
        {
            return BadRequest(new { message = "رقم العضوية غير مطابق لرقم عضوية حسابك" });
        }

        // Business rule: one renewal at a time.
        bool hasPending = await _db.Requests.AnyAsync(r =>
            r.UserId == member.Id && r.Type == RequestType.Renewal && r.Status == RequestStatus.Pending);
        if (hasPending)
        {
            return BadRequest(new { message = "لديك طلب تجديد قيد المراجعة مسبقاً" });
        }

        if (dto.Document == null)
        {
            return BadRequest(new { message = "يرجى إرفاق صورة عن الهوية الشخصية أو صورة عن شهادة العضوية القديمة" });
        }
        string? fileProblem = UploadHelper.CheckFile(dto.Document);
        if (fileProblem != null)
        {
            return BadRequest(new { message = fileProblem });
        }

        // The business data comes from the accepted membership request.
        var membership = await MembershipHelper.GetMembershipRequest(_db, member.Id);

        var request = new ServiceRequest
        {
            RequestNumber = await RequestNumberHelper.NextNumber(_db),
            UserId = member.Id,
            Type = RequestType.Renewal,
            Status = RequestStatus.Pending,
            MembershipNumber = member.MembershipNumber,
            EstablishmentName = membership?.EstablishmentName ?? "",
            CommercialRegistrationNumber = membership?.CommercialRegistrationNumber ?? "",
            OwnerName = membership?.OwnerName ?? member.FullName,
            Phone = membership?.Phone ?? "",
            // The rest of the merchant's data, so the staff see it with the request.
            NationalId = membership?.NationalId,
            Email = membership?.Email ?? member.Email,
            BusinessType = membership?.BusinessType,
            BusinessActivity = membership?.BusinessActivity,
            BusinessAddress = membership?.BusinessAddress
        };
        await UploadHelper.SaveFile(_env, request, dto.Document, "صورة عن الهوية الشخصية أو شهادة العضوية القديمة");

        _db.Requests.Add(request);
        await _db.SaveChangesAsync();

        return Ok(new { request.RequestNumber, request.Type, request.Status });
    }
}

// The data of the renewal form.
public class RenewalDto
{
    [Required(ErrorMessage = "رقم العضوية مطلوب")]
    [StringLength(20)]
    public string MembershipNumber { get; set; } = "";

    // The ID copy or the old membership certificate (required).
    public IFormFile? Document { get; set; }
}
