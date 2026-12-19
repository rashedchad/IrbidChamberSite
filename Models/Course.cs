// © 2026 The_RNJ_Dev. All rights reserved. See LICENSE.
namespace IrbidChamberSite.Models;

// A training course in the chamber academy.
public class Course
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";

    // The filter group on the academy page: technology, business, language or marketing.
    public string Category { get; set; } = "technology";

    // When the course takes place, as text, for example "الاثنين - الأربعاء" and "1:00 - 2:30".
    public string Days { get; set; } = "";
    public string Time { get; set; } = "";

    // The price in Jordanian dinars.
    public decimal Fees { get; set; }

    public DateOnly StartDate { get; set; }

    // The maximum number of people who can register.
    public int Seats { get; set; }
}
