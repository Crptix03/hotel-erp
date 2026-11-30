using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IAvailabilityService
{
    Task<Result<AvailabilityDto>> SearchAsync(AvailabilityQuery query);
    Task<Result<List<FreeRoomDto>>> GetFreeRoomsAsync(FreeRoomsQuery query);

    // How many rooms of this type can still be sold for these dates. Reservations will use this.
    Task<int> CountAvailableAsync(int propertyId, int roomTypeId, DateOnly checkIn, DateOnly checkOut);
}