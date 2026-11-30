namespace HotelErp.Api.DTOs;

// /api/availability?propertyId=1&checkIn=2026-12-01&checkOut=2026-12-04&adults=2&children=0&ratePlanId=1
public class AvailabilityQuery
{
    public int PropertyId { get; set; }
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public int Adults { get; set; } = 1;
    public int Children { get; set; }
    public int? RatePlanId { get; set; }
}

// /api/availability/rooms?propertyId=1&roomTypeId=1&checkIn=2026-12-01&checkOut=2026-12-04
public class FreeRoomsQuery
{
    public int PropertyId { get; set; }
    public int RoomTypeId { get; set; }
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
}