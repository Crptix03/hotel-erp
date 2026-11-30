using HotelErp.Api.Models;

namespace HotelErp.Api.Services;

public interface ITokenService
{
    // Builds the signed login token for a user
    string CreateToken(AppUser user);
}