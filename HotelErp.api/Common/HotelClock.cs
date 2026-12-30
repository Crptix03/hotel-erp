namespace HotelErp.Api.Common;

public static class HotelClock
{
    public static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));
}