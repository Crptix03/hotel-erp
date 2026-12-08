using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IGuestRequestService
{
    Task<Result<PagedResult<GuestRequestDto>>> SearchAsync(GuestRequestQuery query);
    Task<Result<GuestRequestDto>> GetAsync(int id);
    Task<Result<GuestRequestDto>> CreateAsync(int stayId, GuestRequestCreateRequest request);
    Task<Result<GuestRequestDto>> AssignAsync(int id, AssignRequest request);
    Task<Result<GuestRequestDto>> CompleteAsync(int id, CompleteRequest? request, int userId, string role);
    Task<Result<GuestRequestDto>> CancelAsync(int id);
}