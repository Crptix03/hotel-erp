using HotelErp.Api.DTOs;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Mappers;

public static class StayMapper
{
    // Loads everything a stay needs for display
    public static IQueryable<Stay> WithDetails(this IQueryable<Stay> query) => query
        .Include(s => s.ReservationItem).ThenInclude(i => i.Reservation).ThenInclude(r => r.Guest)
        .Include(s => s.ReservationItem).ThenInclude(i => i.RoomType)
        .Include(s => s.ReservationItem).ThenInclude(i => i.Room)
        .Include(s => s.IdDocument).ThenInclude(d => d.VerifiedBy)
        .Include(s => s.Folio);

    // The stay must be loaded with WithDetails()
    public static StayDto ToDto(this Stay s)
    {
        var item = s.ReservationItem;
        var reservation = item.Reservation;
        return new StayDto(
            s.Id, reservation.Id, reservation.ReservationNo, reservation.GuestId, reservation.Guest.FullName,
            item.RoomId!.Value, item.Room!.RoomNo, item.RoomType.Name,
            reservation.CheckInDate, reservation.CheckOutDate, s.ActualCheckIn, s.ActualCheckOut,
            s.Status, s.IdDocument.IdType.ToString(), IdMasking.Mask(s.IdDocument.IdNumber),
            s.IdDocument.VerifiedBy?.Name,
            s.Folio!.Id, s.Folio.Balance, s.Folio.PayAtCheckout);
    }
}