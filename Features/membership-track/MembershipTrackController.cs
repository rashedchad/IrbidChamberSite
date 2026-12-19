// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Data;
using IrbidChamberSite.Helpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Features;

// Tracking page (membership-track.html): anyone can check a request (any type) by its number.
[ApiController]
public class MembershipTrackController : ControllerBase
{
    private readonly AppDbContext _db;

    public MembershipTrackController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/requests/track/R-2026-0001
    // It shows the status, the owner and establishment names, and the staff note. No phone, email or documents.
    [HttpGet("api/requests/track/{requestNumber}")]
    public async Task<IActionResult> Track(string requestNumber)
    {
        string number = requestNumber.Trim().ToUpperInvariant();

        var request = await _db.Requests
            .Include(r => r.Bill)
            .FirstOrDefaultAsync(r => r.RequestNumber == number);
        if (request == null)
        {
            return NotFound(new { message = "لم يتم العثور على الطلب، تأكد من إدخال الرقم المرجعي بشكل صحيح" });
        }

        return Ok(new
        {
            request.RequestNumber,
            request.Type,
            request.Status,
            request.OwnerName,
            request.EstablishmentName,
            request.OriginType,
            request.StaffNote,
            request.CreatedAt,
            // The bill, once the merchant issued it on the payment portal (after the request is accepted).
            bill = BillHelper.Info(request.Bill)
        });
    }
}
