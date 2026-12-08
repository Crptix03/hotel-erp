namespace HotelErp.Api.Common;

public static class Roles
{
    public const string Manager = "Manager";
    public const string FrontDesk = "FrontDesk";
    public const string Housekeeping = "Housekeeping";

    // For [Authorize(Roles = ...)]: several roles are written in one string, separated by commas
    public const string Staff = "Manager,FrontDesk";

    public static readonly string[] All = { Manager, FrontDesk, Housekeeping };

    // Returns the role written correctly, or null when it does not exist
    public static string? Normalize(string? value) =>
        All.FirstOrDefault(r => r.Equals(value, StringComparison.OrdinalIgnoreCase));
}