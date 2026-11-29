namespace HotelErp.Api.DTOs;

// The filters of GET /api/rooms: /api/rooms?propertyId=1&roomTypeId=2&status=Clean
public class RoomQuery
{
    public int? PropertyId { get; set; }
    public int? RoomTypeId { get; set; }
    public string? Status { get; set; }
}