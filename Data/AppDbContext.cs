// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
using IrbidChamberSite.Models;
using Microsoft.EntityFrameworkCore;

namespace IrbidChamberSite.Data;

// The connection between our C# classes and the database tables.
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // Each DbSet becomes one table.
    public DbSet<User> Users => Set<User>();
    public DbSet<ServiceRequest> Requests => Set<ServiceRequest>();
    public DbSet<RequestDocument> RequestDocuments => Set<RequestDocument>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<CourseRegistration> CourseRegistrations => Set<CourseRegistration>();
    public DbSet<Bill> Bills => Set<Bill>();
    public DbSet<Article> Articles => Set<Article>();
    public DbSet<Feedback> Feedbacks => Set<Feedback>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.Property(u => u.FullName).HasMaxLength(100);
            e.Property(u => u.Email).HasMaxLength(200);

            // Two users cannot have the same email.
            e.HasIndex(u => u.Email).IsUnique();

            // Save the role as text ("ChamberStaff") instead of a number.
            e.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);

            // Two members cannot have the same membership number (empty numbers are allowed many times).
            e.Property(u => u.MembershipNumber).HasMaxLength(20);
            e.HasIndex(u => u.MembershipNumber).IsUnique().HasFilter("[MembershipNumber] IS NOT NULL");
        });

        modelBuilder.Entity<ServiceRequest>(e =>
        {
            e.Property(r => r.RequestNumber).HasMaxLength(30);
            e.HasIndex(r => r.RequestNumber).IsUnique();

            e.Property(r => r.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(r => r.Status).HasConversion<string>().HasMaxLength(20);

            e.Property(r => r.EstablishmentName).HasMaxLength(200);
            e.Property(r => r.CommercialRegistrationNumber).HasMaxLength(50);
            e.Property(r => r.OwnerName).HasMaxLength(150);
            e.Property(r => r.Phone).HasMaxLength(30);
            e.Property(r => r.NationalId).HasMaxLength(10);
            e.Property(r => r.Email).HasMaxLength(200);
            e.Property(r => r.BusinessType).HasMaxLength(50);
            e.Property(r => r.BusinessActivity).HasMaxLength(200);
            e.Property(r => r.MembershipNumber).HasMaxLength(20);
            e.Property(r => r.OriginType).HasConversion<string>().HasMaxLength(20);
            e.Property(r => r.DestinationCountry).HasMaxLength(100);
            e.Property(r => r.BusinessAddress).HasMaxLength(300);
            e.Property(r => r.Details).HasMaxLength(1000);
            e.Property(r => r.StaffNote).HasMaxLength(500);

            // Makes the duplicate check (same commercial registration number) fast.
            e.HasIndex(r => r.CommercialRegistrationNumber);
        });

        modelBuilder.Entity<RequestDocument>(e =>
        {
            e.Property(d => d.Kind).HasMaxLength(100);
            e.Property(d => d.OriginalName).HasMaxLength(260);
            e.Property(d => d.StoredName).HasMaxLength(100);
        });

        modelBuilder.Entity<Course>(e =>
        {
            e.Property(c => c.Title).HasMaxLength(200);
            e.Property(c => c.Description).HasMaxLength(1000);
            e.Property(c => c.Category).HasMaxLength(30);
            e.Property(c => c.Days).HasMaxLength(100);
            e.Property(c => c.Time).HasMaxLength(100);
            e.Property(c => c.Fees).HasPrecision(8, 2);
        });

        modelBuilder.Entity<CourseRegistration>(e =>
        {
            e.Property(r => r.FullName).HasMaxLength(150);
            e.Property(r => r.Phone).HasMaxLength(10);
            e.Property(r => r.Email).HasMaxLength(200);
            e.Property(r => r.Status).HasConversion<string>().HasMaxLength(20);

            // The same phone number can register for a course only once.
            e.HasIndex(r => new { r.CourseId, r.Phone }).IsUnique();

            // Deleting a course must not delete its registrations by accident (the API blocks it instead).
            e.HasOne(r => r.Course).WithMany().OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Bill>(e =>
        {
            e.Property(b => b.BillNumber).HasMaxLength(20);
            e.HasIndex(b => b.BillNumber).IsUnique();

            e.Property(b => b.Description).HasMaxLength(300);
            e.Property(b => b.Amount).HasPrecision(8, 2);
            e.Property(b => b.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(b => b.PaymentReference).HasMaxLength(30);

            // One request has at most one bill, and one course registration has at most one bill.
            e.HasOne(b => b.Request).WithOne(r => r.Bill).HasForeignKey<Bill>(b => b.RequestId);
            e.HasOne(b => b.CourseRegistration).WithOne(r => r.Bill).HasForeignKey<Bill>(b => b.CourseRegistrationId);
        });

        modelBuilder.Entity<Article>(e =>
        {
            e.Property(a => a.Title).HasMaxLength(200);
            e.Property(a => a.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(a => a.ImagePath).HasMaxLength(200);
        });

        modelBuilder.Entity<Feedback>(e =>
        {
            e.Property(f => f.Kind).HasConversion<string>().HasMaxLength(20);
            e.Property(f => f.Message).HasMaxLength(2000);
            e.Property(f => f.Name).HasMaxLength(100);
            e.Property(f => f.Email).HasMaxLength(200);
            e.Property(f => f.PageUrl).HasMaxLength(300);
        });
    }
}
