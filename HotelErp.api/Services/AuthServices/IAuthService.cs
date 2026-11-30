using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IAuthService
{
    Task<Result<LoginResponse>> LoginAsync(LoginRequest request);
}