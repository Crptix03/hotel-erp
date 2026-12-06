namespace HotelErp.Api.Models;

public static class RequestStatus
{
    public const string Open = "Open";
    public const string InProgress = "InProgress";
    public const string Completed = "Completed";
    public const string Cancelled = "Cancelled";

    public static readonly string[] All = { Open, InProgress, Completed, Cancelled };

    // A finished request can no longer be changed
    public static bool IsClosed(string status) => status == Completed || status == Cancelled;

    public static string? Normalize(string? value) =>
        All.FirstOrDefault(s => s.Equals(value, StringComparison.OrdinalIgnoreCase));
}