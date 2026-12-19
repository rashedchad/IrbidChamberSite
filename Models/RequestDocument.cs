// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// One file attached to a request. The file itself is saved in the App_Data/uploads folder,
// outside wwwroot, so only staff can open it (through the API).
public class RequestDocument
{
    public int Id { get; set; }

    public int RequestId { get; set; }
    public ServiceRequest? Request { get; set; }

    // What the file is, in Arabic, for example "وثيقة إثبات الشخصية".
    public string Kind { get; set; } = "";

    // The name of the file on the user's computer (shown to the staff).
    public string OriginalName { get; set; } = "";

    // The name we gave the file on the server (a random name, so two files never clash).
    public string StoredName { get; set; } = "";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
