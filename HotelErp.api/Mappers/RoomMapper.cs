using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class RoomMapper
{
    // The room must be loaded together with its Property and RoomType
    public static RoomDto ToDto(this Room r) => new(
        r.Id, r.PropertyId, r.Property.Name, r.RoomTypeId, r.RoomType.Name,
        r.RoomNo, r.Floor, r.Status.ToString());

    public static void ApplyTo(this RoomSaveRequest r, Room e)
    {
        e.PropertyId = r.PropertyId;
        e.RoomTypeId = r.RoomTypeId;
        e.RoomNo = r.RoomNo.Trim();
        e.Floor = r.Floor;
    }
}