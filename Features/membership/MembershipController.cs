using System.ComponentModel.DataAnnotations;
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Membership page (membership.html): a merchant sends a membership request with its documents.
// No login is needed. The answer is shown on the confirmation page (membership-success.html).
[ApiController]
public class MembershipController : ControllerBase
{
    private readonly AppDbContext _db;

    // The folder where attached files are saved. It is outside wwwroot and Features,
    // so nobody can open the files by URL (staff open them through MembershipDashboardController).
    private readonly string _uploadFolder;

    // The file types and the biggest file size the form accepts.
    private static readonly string[] AllowedExtensions = { ".pdf", ".jpg", ".jpeg", ".png" };
    private const long MaxFileSize = 5 * 1024 * 1024; // 5 MB

    public MembershipController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _uploadFolder = Path.Combine(env.ContentRootPath, "App_Data", "uploads");
    }

    // POST /api/requests/membership (sent as a form with files, not as JSON)
    [HttpPost("api/requests/membership")]
    public async Task<IActionResult> Create([FromForm] MembershipFormDto dto)
    {
        string registrationNumber = dto.RegistrationNumber.Trim();

        // Business rule: only one membership request for the same commercial registration number.
        bool alreadyExists = await _db.Requests.AnyAsync(r =>
            r.Type == RequestType.Membership &&
            r.CommercialRegistrationNumber == registrationNumber);
        if (alreadyExists)
        {
            return BadRequest(new { message = "يوجد طلب عضوية مسجل مسبقاً بنفس رقم السجل التجاري" });
        }

        // Put all the files in one list, with the kind of each one.
        var files = new List<(IFormFile File, string Kind)>();
        if (dto.OwnerDocument != null)
        {
            files.Add((dto.OwnerDocument, "وثيقة إثبات الشخصية"));
        }
        if (dto.BusinessDocument != null)
        {
            files.Add((dto.BusinessDocument, "وثيقة تسجيل المنشأة"));
        }
        foreach (var extra in dto.AdditionalDocuments)
        {
            files.Add((extra, "وثيقة إضافية"));
        }

        // Check every file before saving anything (the page checks too, but the page can be skipped).
        foreach (var item in files)
        {
            string extension = Path.GetExtension(item.File.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(extension))
            {
                return BadRequest(new { message = "نوع الملف غير مسموح: " + item.File.FileName + ". الصيغ المسموحة: PDF و JPG و PNG" });
            }
            if (item.File.Length > MaxFileSize)
            {
                return BadRequest(new { message = "حجم الملف يتجاوز 5 MB: " + item.File.FileName });
            }
        }

        var request = new ServiceRequest
        {
            RequestNumber = await RequestNumberHelper.NextNumber(_db),
            UserId = LoginHelper.GetMemberId(User), // saved under the merchant's account if logged in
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
            Governorate = dto.Governorate.Trim(),
            BusinessAddress = dto.BusinessAddress.Trim()
        };

        // Save each file with a random name, and remember its real name for the staff.
        Directory.CreateDirectory(_uploadFolder);
        foreach (var item in files)
        {
            string storedName = Guid.NewGuid().ToString("N") + Path.GetExtension(item.File.FileName).ToLowerInvariant();
            using (var stream = System.IO.File.Create(Path.Combine(_uploadFolder, storedName)))
            {
                await item.File.CopyToAsync(stream);
            }

            request.Documents.Add(new RequestDocument
            {
                Kind = item.Kind,
                OriginalName = Path.GetFileName(item.File.FileName),
                StoredName = storedName
            });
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

    [Required(ErrorMessage = "المحافظة مطلوبة")]
    [StringLength(50)]
    public string Governorate { get; set; } = "";

    [Required(ErrorMessage = "عنوان المنشأة مطلوب")]
    [StringLength(300)]
    public string BusinessAddress { get; set; } = "";

    // The attached files. All of them are optional.
    public IFormFile? OwnerDocument { get; set; }
    public IFormFile? BusinessDocument { get; set; }
    public List<IFormFile> AdditionalDocuments { get; set; } = new();
}
