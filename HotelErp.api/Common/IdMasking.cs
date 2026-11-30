namespace HotelErp.Api.Common;

public static class IdMasking
{
    // Shows only the last 4 characters, e.g. ********6655
    public static string Mask(string number) =>
        number.Length <= 4
            ? new string('*', number.Length)
            : new string('*', number.Length - 4) + number[^4..];
}