using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class AvailabilityMapper
{
    // The room type must be loaded together with its amenities
    public static RoomTypeAvailabilityDto ToAvailability(
        this RoomType t, int totalRooms, int reserved, QuoteSummaryDto? quote) => new(
        t.Id, t.Name, t.Description, t.BedType, t.BedCount, t.MaxAdults, t.MaxChildren, t.BaseRate,
        t.Amenities.OrderBy(a => a.Name).Select(a => a.ToDto()).ToList(),
        totalRooms, reserved, Math.Max(0, totalRooms - reserved), quote);

    public static FreeRoomDto ToFreeRoom(this Room r) =>
        new(r.Id, r.RoomNo, r.Floor, r.Status.ToString(), r.Status == RoomStatus.Clean);
}