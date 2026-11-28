using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class AmenityMapper
{
    public static AmenityDto ToDto(this Amenity a) => new(a.Id, a.Name, a.Category);

    public static Amenity ToEntity(this AmenitySaveRequest r) =>
        new() { Name = r.Name.Trim(), Category = r.Category.Trim() };

    public static void ApplyTo(this AmenitySaveRequest r, Amenity entity)
    {
        entity.Name = r.Name.Trim();
        entity.Category = r.Category.Trim();
    }
}