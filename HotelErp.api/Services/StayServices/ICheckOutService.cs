using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface ICheckOutService
{
    Task<Result<FinalBillDto>> GetFinalBillAsync(int stayId);
    Task<Result<CheckOutResultDto>> CheckOutAsync(int stayId, CheckOutRequest? request, int userId);
}