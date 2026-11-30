using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IReservationService
{
    Task<Result<PagedResult<ReservationListItemDto>>> SearchAsync(ReservationQuery query);
    Task<Result<ReservationDto>> GetAsync(int id);
    Task<Result<ReservationDto>> CreateAsync(ReservationCreateRequest request, int userId);
    Task<Result<ReservationDto>> CancelAsync(int id);
}