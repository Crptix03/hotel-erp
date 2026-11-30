using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class ReservationMapper
{
    public static ReservationItemDto ToDto(this ReservationItem i) => new(
        i.Id, i.RoomTypeId, i.RoomType.Name, i.RatePlanId, i.RatePlan.Name,
        i.RoomId, i.Room?.RoomNo, i.Nights, i.NightlyRate, i.Total);

    // The reservation must be loaded with Property, Guest, CreatedBy and Items (with RoomType, RatePlan and Room)
    public static ReservationDto ToDto(this Reservation r) => new(
        r.Id, r.ReservationNo, r.PropertyId, r.Property.Name, r.GuestId, r.Guest.FullName,
        r.Source.ToString(), r.CheckInDate, r.CheckOutDate,
        r.CheckOutDate.DayNumber - r.CheckInDate.DayNumber,
        r.Status, r.TotalAmount, r.CreatedBy.Name,
        r.Items.OrderBy(i => i.Id).Select(i => i.ToDto()).ToList());

    // For the list: the database returns plain values, and this builds the row
    public static ReservationListItemDto ToListItem(
        int id, string reservationNo, string guestName, BookingSource source,
        DateOnly checkIn, DateOnly checkOut, string status, decimal totalAmount, int roomCount) => new(
        id, reservationNo, guestName, source.ToString(), checkIn, checkOut,
        checkOut.DayNumber - checkIn.DayNumber, status, totalAmount, roomCount);
}