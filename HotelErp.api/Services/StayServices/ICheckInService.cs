using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface ICheckInService
{
    Task<Result<CheckInResultDto>> CheckInAsync(int reservationId, CheckInRequest request, int userId);
}