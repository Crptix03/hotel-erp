using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IAmenityService
{
    Task<List<AmenityDto>> GetAllAsync();
    Task<Result<AmenityDto>> CreateAsync(AmenitySaveRequest request);
    Task<Result<AmenityDto>> UpdateAsync(int id, AmenitySaveRequest request);
    Task<Result> DeleteAsync(int id);
}