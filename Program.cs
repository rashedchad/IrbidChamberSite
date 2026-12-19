// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using System.Text.Json.Serialization;
using IrbidChamberSite.Data;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Private settings that must not go to GitHub (the staff assistant's n8n address and secret key).
// appsettings.Local.json is listed in .gitignore. Without it, the site still runs; the staff assistant is just off.
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

// 1) Database: the local SQL Server instance (localhost). The connection string is in appsettings.json.
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// 2) Controllers. Enums are sent as words ("Pending") instead of numbers, so the website code is easy to read.
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// 3) Login with a cookie. The browser keeps the cookie and sends it with every request.
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.HttpOnly = true;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);

        // For API calls, answer with 401 / 403 instead of redirecting to a login page.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = 401;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = 403;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

// Author mark: every answer of the site (pages and API) carries this header. See it in F12 > Network.
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Made-By"] = "The_RNJ_Dev";
    await next();
});

// 4) Create the database and the demo data the first time the site runs.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
    SeedData.Seed(db);
}

// 5) The website files.
//    - wwwroot: the shared files (shared/common.js, shared/site.css, shared/pages.css, images).
//    - Features: one folder per page, with its html, css, js and C# controller.
//      Only .html, .css and .js are sent to the browser, never the .cs files.
// The browser must check with the server before using a saved copy of a page, style or script,
// so after an update it never mixes an old script with a new page.
void NoOldCopies(StaticFileResponseContext context)
{
    context.Context.Response.Headers.CacheControl = "no-cache";
}

app.UseStaticFiles(new StaticFileOptions { OnPrepareResponse = NoOldCopies });

var pageFileTypes = new FileExtensionContentTypeProvider();
pageFileTypes.Mappings.Clear();
pageFileTypes.Mappings[".html"] = "text/html";
pageFileTypes.Mappings[".css"] = "text/css";
pageFileTypes.Mappings[".js"] = "text/javascript";

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Path.Combine(app.Environment.ContentRootPath, "Features")),
    ContentTypeProvider = pageFileTypes,
    OnPrepareResponse = NoOldCopies
});

// The site address alone ("/") opens the home page.
app.MapGet("/", () => Results.Redirect("/home/home.html"));

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
