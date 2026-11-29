namespace HotelErp.Api.DTOs;

// The inputs of GET /api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2026-12-01&checkOut=2026-12-04
public class QuoteQuery
{
    public int RoomTypeId { get; set; }
    public int RatePlanId { get; set; }
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
}