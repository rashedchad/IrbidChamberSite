// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using IrbidChamberSite.Data;
using IrbidChamberSite.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// The chamber staff AI assistant (the chat window on membership-dashboard.html). It has two parts:
//
// 1) The chat relay: POST /api/staff/assistant. Only logged-in chamber staff can use it.
//    The chat window sends the staff message here, and we pass it on to the n8n agent
//    (with a secret password, so nobody else can talk to the staff agent directly).
//
// 2) The assistant API: GET /api/assistant/... Only the n8n agent uses it, to read the data it needs.
//    It needs the secret key in the "X-Assistant-Key" header. It is READ-ONLY, and it never sends
//    the national ID, phone, email or files (they must not go to the AI).
//
// The n8n address and the secret key are in appsettings.Local.json ("StaffAssistant" section).
// That file is not in git, so the key never goes to GitHub. The n8n workflow is saved in docs/n8n/.
[ApiController]
public class StaffAssistantController : ControllerBase
{
    // One HttpClient for the whole site (creating one per call wastes connections).
    private static readonly HttpClient http = new HttpClient { Timeout = TimeSpan.FromSeconds(90) };

    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public StaffAssistantController(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    // The settings from appsettings.Local.json (empty when the assistant is not set up yet).
    private string ChatUrl => _config["StaffAssistant:ChatUrl"] ?? "";
    private string Key => _config["StaffAssistant:Key"] ?? "";

    // ---------- 1) Chat relay (chamber staff only) ----------

    // POST /api/staff/assistant
    // The body is what n8n's chat window sends: { action, sessionId, chatInput }.
    // We answer like n8n does: { output: "the answer" }.
    [HttpPost("api/staff/assistant")]
    [Authorize(Roles = "ChamberStaff")]
    public async Task<IActionResult> Chat([FromBody] StaffChatDto dto)
    {
        // The chat window asks for the old messages when it opens. We keep no history: start empty.
        if (dto.Action == "loadPreviousSession")
        {
            return Ok(new { data = Array.Empty<object>() });
        }

        if (ChatUrl == "" || Key == "")
        {
            return Ok(new { output = "المساعد غير مفعّل بعد. أضف عنوان n8n والمفتاح السري في ملف appsettings.Local.json." });
        }

        if (string.IsNullOrWhiteSpace(dto.ChatInput))
        {
            return Ok(new { output = "اكتب سؤالك أولاً." });
        }

        // Each staff member gets their own conversation memory in n8n.
        string userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? "0";
        var body = new
        {
            action = "sendMessage",
            sessionId = "staff-" + userId + "-" + dto.SessionId,
            chatInput = dto.ChatInput
        };

        var message = new HttpRequestMessage(HttpMethod.Post, ChatUrl);
        message.Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        // n8n's chat node checks this user name and password (Basic Auth).
        string login = Convert.ToBase64String(Encoding.UTF8.GetBytes("chamber-site:" + Key));
        message.Headers.Authorization = new AuthenticationHeaderValue("Basic", login);

        try
        {
            var response = await http.SendAsync(message);
            string text = await response.Content.ReadAsStringAsync();
            if (!response.IsSuccessStatusCode)
            {
                return Ok(new { output = "تعذر الوصول إلى المساعد الآن (رمز " + (int)response.StatusCode + "). حاول بعد قليل." });
            }
            // Pass n8n's answer back to the chat window as it is.
            return Content(text, "application/json");
        }
        catch (Exception)
        {
            return Ok(new { output = "تعذر الوصول إلى المساعد الآن. تأكد من الاتصال بالإنترنت وحاول مرة أخرى." });
        }
    }

    // ---------- 2) Assistant API (the n8n agent only, with the secret key) ----------

    // True when the request carries the right secret key.
    private bool HasKey()
    {
        string sent = Request.Headers["X-Assistant-Key"].ToString();
        return Key != "" && sent == Key;
    }

    // GET /api/assistant/requests-summary
    // Counts by status and type, how many came lately, and the oldest requests still waiting.
    [HttpGet("api/assistant/requests-summary")]
    public async Task<IActionResult> RequestsSummary()
    {
        if (!HasKey())
        {
            return Unauthorized(new { message = "Wrong or missing assistant key." });
        }

        var requests = await _db.Requests.ToListAsync();
        DateTime now = DateTime.UtcNow;

        var byType = requests
            .GroupBy(r => r.Type)
            .Select(g => new
            {
                type = g.Key.ToString(),
                total = g.Count(),
                pending = g.Count(r => r.Status == RequestStatus.Pending),
                accepted = g.Count(r => r.Status == RequestStatus.Accepted),
                rejected = g.Count(r => r.Status == RequestStatus.Rejected)
            });

        var oldestPending = requests
            .Where(r => r.Status == RequestStatus.Pending)
            .OrderBy(r => r.CreatedAt)
            .Take(10)
            .Select(r => new
            {
                r.RequestNumber,
                type = r.Type.ToString(),
                r.EstablishmentName,
                r.CreatedAt,
                daysWaiting = (int)(now - r.CreatedAt).TotalDays
            });

        return Ok(new
        {
            today = now.ToString("yyyy-MM-dd"),
            total = requests.Count,
            pending = requests.Count(r => r.Status == RequestStatus.Pending),
            accepted = requests.Count(r => r.Status == RequestStatus.Accepted),
            rejected = requests.Count(r => r.Status == RequestStatus.Rejected),
            sentLast24Hours = requests.Count(r => r.CreatedAt >= now.AddHours(-24)),
            sentLast7Days = requests.Count(r => r.CreatedAt >= now.AddDays(-7)),
            byType,
            oldestPending
        });
    }

    // GET /api/assistant/requests/R-2026-0005
    // One request, without private data (no national ID, phone, email, registration number or files),
    // plus which documents it should have and which ones are missing.
    [HttpGet("api/assistant/requests/{requestNumber}")]
    public async Task<IActionResult> OneRequest(string requestNumber)
    {
        if (!HasKey())
        {
            return Unauthorized(new { message = "Wrong or missing assistant key." });
        }

        string number = requestNumber.Trim().ToUpperInvariant();
        var r = await _db.Requests
            .Include(x => x.Documents)
            .Include(x => x.Bill)
            .FirstOrDefaultAsync(x => x.RequestNumber == number);
        if (r == null)
        {
            return NotFound(new { message = "No request with this number." });
        }

        var uploaded = r.Documents.Select(d => d.Kind).ToList();
        var required = RequiredDocuments(r);

        return Ok(new
        {
            r.RequestNumber,
            type = r.Type.ToString(),
            status = r.Status.ToString(),
            r.EstablishmentName,
            r.OwnerName,
            r.BusinessType,
            r.BusinessActivity,
            r.MembershipNumber,
            originType = r.OriginType?.ToString(),
            r.DestinationCountry,
            r.Details,
            r.StaffNote,
            r.CreatedAt,
            r.UpdatedAt,
            daysSinceSent = (int)(DateTime.UtcNow - r.CreatedAt).TotalDays,
            documentsRequired = required,
            documentsUploaded = uploaded,
            documentsMissing = required.Where(kind => !uploaded.Contains(kind)).ToList(),
            bill = r.Bill == null ? null : new { status = r.Bill.Status.ToString(), r.Bill.Amount }
        });
    }

    // GET /api/assistant/feedback?limit=50
    // The latest visitor notes (without the visitor's name or email).
    [HttpGet("api/assistant/feedback")]
    public async Task<IActionResult> Feedback([FromQuery] int limit = 50)
    {
        if (!HasKey())
        {
            return Unauthorized(new { message = "Wrong or missing assistant key." });
        }

        limit = Math.Clamp(limit, 1, 200);
        var notes = await _db.Feedbacks
            .OrderByDescending(f => f.CreatedAt)
            .Take(limit)
            .Select(f => new
            {
                kind = f.Kind.ToString(),
                f.Message,
                f.PageUrl,
                f.IsDone,
                f.CreatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            total = notes.Count,
            notDone = notes.Count(n => !n.IsDone),
            notes
        });
    }

    // The documents each kind of request should have (the same names the forms save).
    private static List<string> RequiredDocuments(ServiceRequest r)
    {
        switch (r.Type)
        {
            case RequestType.Membership:
                return new List<string> { "صورة عن الهوية الشخصية", "السجل التجاري", "عقد إيجار" };
            case RequestType.Renewal:
                return new List<string> { "صورة عن الهوية الشخصية أو شهادة العضوية القديمة" };
            default:
                if (r.OriginType == OriginType.ArabLeague)
                {
                    return new List<string>
                    {
                        "شهادة صادرة عن غرفة الصناعة",
                        "فاتورة الشراء",
                        "فاتورة التصدير مع عدم ممانعة للتصدير صادرة عن المصنع"
                    };
                }
                return new List<string>
                {
                    "البيان الجمركي",
                    "فاتورة الشراء من التاجر الذي استلم البضاعة",
                    "فاتورة التصدير صادرة عن نفس التاجر"
                };
        }
    }
}

// What n8n's chat window sends.
public class StaffChatDto
{
    public string? Action { get; set; }
    public string? SessionId { get; set; }
    public string? ChatInput { get; set; }
}
