using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class UserMapper
{
    public static UserDto ToDto(this AppUser u) => new(u.Id, u.Name, u.Email, u.Role, u.IsActive);
}