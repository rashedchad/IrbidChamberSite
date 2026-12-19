// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Models;

namespace IrbidChamberSite.Helpers;

// Attached files of the requests (membership, renewal, certificate of origin).
// The files are saved in App_Data/uploads, outside wwwroot and Features, so nobody can open them by URL
// (the chamber staff open them through MembershipDashboardController).
public static class UploadHelper
{
    // The file types and the biggest file size the forms accept.
    private static readonly string[] AllowedExtensions = { ".pdf", ".jpg", ".jpeg", ".png" };
    private const long MaxFileSize = 5 * 1024 * 1024; // 5 MB

    public static string Folder(IWebHostEnvironment env)
    {
        return Path.Combine(env.ContentRootPath, "App_Data", "uploads");
    }

    // Checks one file. Returns null when it is fine, or the Arabic message to show.
    // (The page checks too, but the page can be skipped.)
    public static string? CheckFile(IFormFile file)
    {
        string extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(extension))
        {
            return "نوع الملف غير مسموح: " + file.FileName + ". الصيغ المسموحة: PDF و JPG و PNG";
        }
        if (file.Length > MaxFileSize)
        {
            return "حجم الملف يتجاوز 5 MB: " + file.FileName;
        }
        return null;
    }

    // Saves the file with a random name (two files never clash) and adds it to the request,
    // remembering its real name and its kind for the staff.
    public static async Task SaveFile(IWebHostEnvironment env, ServiceRequest request, IFormFile file, string kind)
    {
        string folder = Folder(env);
        Directory.CreateDirectory(folder);

        string storedName = Guid.NewGuid().ToString("N") + Path.GetExtension(file.FileName).ToLowerInvariant();
        using (var stream = File.Create(Path.Combine(folder, storedName)))
        {
            await file.CopyToAsync(stream);
        }

        request.Documents.Add(new RequestDocument
        {
            Kind = kind,
            OriginalName = Path.GetFileName(file.FileName),
            StoredName = storedName
        });
    }
}
