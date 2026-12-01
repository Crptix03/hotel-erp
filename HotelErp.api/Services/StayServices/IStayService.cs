using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IStayService
{
    Task<Result<PagedResult<StayListItemDto>>> SearchAsync(StayQuery query);
    Task<Result<StayDto>> GetAsync(int id);
}