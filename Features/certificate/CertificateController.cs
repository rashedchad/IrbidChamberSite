// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;

namespace IrbidChamberSite.Features;

// Certificate of origin page (certificate.html): a logged-in member asks for a certificate of origin.
// There are two kinds, and each kind needs its own three documents.
[ApiController]
public class CertificateController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    // The three documents of each kind, in the same order as the three file fields (Document1..3).
    private static readonly Dictionary<OriginType, string[]> RequiredDocuments = new()
    {
        [OriginType.Foreign] = new[]
        {
            "البيان الجمركي",
            "فاتورة الشراء من التاجر الذي استلم البضاعة",
            "فاتورة التصدير صادرة عن نفس التاجر"
        },
        [OriginType.ArabLeague] = new[]
        {
            "شهادة صادرة عن غرفة الصناعة",
            "فاتورة الشراء",
            "فاتورة التصدير مع عدم ممانعة للتصدير صادرة عن المصنع"
        }
    };

    public CertificateController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    // POST /api/requests/certificate (sent as a form with files)
    [HttpPost("api/requests/certificate")]
    public async Task<IActionResult> Create([FromForm] CertificateDto dto)
    {
        // Business rule: only a logged-in chamber member can ask for a certificate of origin.
        var member = await LoginHelper.GetMember(_db, User);
        string? notAllowed = MembershipHelper.MembersOnlyMessage(member);
        if (notAllowed != null)
        {
            return BadRequest(new { message = notAllowed });
        }

        // Business rule: all three documents of the chosen kind are required.
        string[] kinds = RequiredDocuments[dto.OriginType];
        IFormFile?[] files = { dto.Document1, dto.Document2, dto.Document3 };
        for (int i = 0; i < files.Length; i++)
        {
            if (files[i] == null)
            {
                return BadRequest(new { message = "يرجى إرفاق: " + kinds[i] });
            }
            string? problem = UploadHelper.CheckFile(files[i]!);
            if (problem != null)
            {
                return BadRequest(new { message = problem });
            }
        }

        // The business data comes from the accepted membership request.
        var membership = await MembershipHelper.GetMembershipRequest(_db, member!.Id);

        var request = new ServiceRequest
        {
            RequestNumber = await RequestNumberHelper.NextNumber(_db),
            UserId = member.Id,
            Type = RequestType.Certificate,
            Status = RequestStatus.Pending,
            MembershipNumber = member.MembershipNumber,
            OriginType = dto.OriginType,
            DestinationCountry = dto.DestinationCountry.Trim(),
            Details = dto.GoodsDescription.Trim(),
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
        for (int i = 0; i < files.Length; i++)
        {
            await UploadHelper.SaveFile(_env, request, files[i]!, kinds[i]);
        }

        _db.Requests.Add(request);
        await _db.SaveChangesAsync();

        return Ok(new { request.RequestNumber, request.Type, request.Status });
    }
}

// The data of the certificate of origin form.
public class CertificateDto
{
    // Foreign or ArabLeague (the two buttons at the top of the page).
    public OriginType OriginType { get; set; }

    [Required(ErrorMessage = "بلد الوجهة مطلوب")]
    [StringLength(100)]
    public string DestinationCountry { get; set; } = "";

    [Required(ErrorMessage = "وصف البضاعة مطلوب")]
    [StringLength(1000)]
    public string GoodsDescription { get; set; } = "";

    // The three documents of the chosen kind (see RequiredDocuments).
    public IFormFile? Document1 { get; set; }
    public IFormFile? Document2 { get; set; }
    public IFormFile? Document3 { get; set; }
}
