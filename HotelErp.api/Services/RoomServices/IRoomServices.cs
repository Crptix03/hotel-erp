using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IRoomService
{
    Task<Result<List<RoomDto>>> GetAllAsync(RoomQuery query);
    Task<Dictionary<string, int>> GetSummaryAsync(int? propertyId);
    Task<Result<RoomDto>> GetAsync(int id);
    Task<Result<RoomDto>> CreateAsync(RoomSaveRequest request);
    Task<Result<RoomDto>> UpdateAsync(int id, RoomSaveRequest request);
    Task<Result<RoomDto>> ChangeStatusAsync(int id, RoomStatusRequest request, string role);
    Task<Result> DeleteAsync(int id);
}