using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class PropertyMapper
{
    // The room count isn't stored on the property, so the caller passes it in
    public static PropertyDto ToDto(this Property p, int roomCount) =>
        new(p.Id, p.Code, p.Name, p.Address, p.IsActive, roomCount);

    public static void ApplyTo(this PropertySaveRequest r, Property e)
    {
        e.Code = r.Code.Trim().ToUpperInvariant();
        e.Name = r.Name.Trim();
        e.Address = r.Address.Trim();
        e.IsActive = r.IsActive;
    }
}