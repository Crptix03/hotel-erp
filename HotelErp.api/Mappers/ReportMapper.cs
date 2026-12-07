using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class ReportMapper
{
    // The reservation must be loaded with its guest and its items (with their room types)
    public static ArrivalDto ToArrival(this Reservation r) => new(
        r.Id,
        r.ReservationNo,
        r.Guest.FullName,
        r.Status,
        r.Items.Count,
        string.Join(", ", r.Items
            .GroupBy(i => i.RoomType.Name)
            .OrderBy(g => g.Key)
            .Select(g => $"{g.Count()} x {g.Key}")),
        r.CheckOutDate.DayNumber - r.CheckInDate.DayNumber,
        r.TotalAmount);
}