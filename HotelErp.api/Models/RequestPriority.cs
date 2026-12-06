namespace HotelErp.Api.Models;

public static class RequestPriority
{
    public const string Low = "Low";
    public const string Normal = "Normal";
    public const string High = "High";
    public const string Urgent = "Urgent";

    public static readonly string[] All = { Low, Normal, High, Urgent };

    public static string? Normalize(string? value) =>
        All.FirstOrDefault(s => s.Equals(value, StringComparison.OrdinalIgnoreCase));
}