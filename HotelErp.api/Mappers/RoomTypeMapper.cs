using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class RoomTypeMapper
{
    public static RoomTypeDto ToDto(this RoomType r) => new(
        r.Id, r.Name, r.Description, r.BedType, r.BedCount, r.SizeSqm,
        r.MaxAdults, r.MaxChildren, r.ViewType, r.SmokingAllowed, r.BaseRate,
        r.Amenities.OrderBy(a => a.Name).Select(a => a.ToDto()).ToList());

    // Copies the request's values onto an entity (used for both create and edit)
    public static void ApplyTo(this RoomTypeSaveRequest r, RoomType e)
    {
        e.Name = r.Name.Trim();
        e.Description = r.Description;
        e.BedType = r.BedType.Trim();
        e.BedCount = r.BedCount;
        e.SizeSqm = r.SizeSqm;
        e.MaxAdults = r.MaxAdults;
        e.MaxChildren = r.MaxChildren;
        e.ViewType = r.ViewType;
        e.SmokingAllowed = r.SmokingAllowed;
        e.BaseRate = r.BaseRate;
    }
}