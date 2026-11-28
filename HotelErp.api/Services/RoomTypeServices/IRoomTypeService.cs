using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IRoomTypeService
{
    Task<List<RoomTypeDto>> GetAllAsync();
    Task<Result<RoomTypeDto>> GetAsync(int id);
    Task<Result<RoomTypeDto>> CreateAsync(RoomTypeSaveRequest request);
    Task<Result<RoomTypeDto>> UpdateAsync(int id, RoomTypeSaveRequest request);
    Task<Result> DeleteAsync(int id);
}