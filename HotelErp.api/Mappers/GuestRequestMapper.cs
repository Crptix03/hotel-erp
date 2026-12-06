using HotelErp.Api.DTOs;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Mappers;

public static class GuestRequestMapper
{
    // Loads what the DTO needs: the person assigned, the guest and the room
    public static IQueryable<GuestRequest> WithDetails(this IQueryable<GuestRequest> query) => query
        .Include(r => r.AssignedTo)
        .Include(r => r.Stay).ThenInclude(s => s.ReservationItem).ThenInclude(i => i.Reservation).ThenInclude(res => res.Guest)
        .Include(r => r.Stay).ThenInclude(s => s.ReservationItem).ThenInclude(i => i.Room);

    // The request must be loaded with WithDetails()
    public static GuestRequestDto ToDto(this GuestRequest r)
    {
        var item = r.Stay.ReservationItem;
        return new GuestRequestDto(
            r.Id, r.StayId, item.Reservation.ReservationNo, item.Reservation.Guest.FullName, item.Room!.RoomNo,
            r.RequestType.ToString(), r.Description, r.Priority, r.Status,
            r.RequestedAt, r.CompletedAt, r.AssignedToId, r.AssignedTo?.Name,
            r.Charge,
            // a completed request with a price has always put that price on the bill
            r.Status == RequestStatus.Completed && r.Charge > 0);
    }
}