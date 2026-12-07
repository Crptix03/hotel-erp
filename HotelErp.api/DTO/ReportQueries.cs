namespace HotelErp.Api.DTOs;

// /api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31
public class PerformanceQuery
{
    public int PropertyId { get; set; }
    public DateOnly From { get; set; }
    public DateOnly To { get; set; }
}

// /api/reports/day-sheet?propertyId=1&date=2026-12-06   (no date means today)
public class DaySheetQuery
{
    public int PropertyId { get; set; }
    public DateOnly? Date { get; set; }
}