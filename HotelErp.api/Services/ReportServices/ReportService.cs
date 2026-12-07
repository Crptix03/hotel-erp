using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class ReportService : IReportService
{
    private const int MaxDays = 366;

    private readonly AppDbContext _db;

    public ReportService(AppDbContext db) => _db = db;

    // One booked room: its type, its total, and the dates of its booking
    private record SoldRoom(int RoomTypeId, decimal Total, DateOnly CheckIn, DateOnly CheckOut);

    // ===== Occupancy, ADR and RevPAR =====

    public async Task<Result<PerformanceReportDto>> GetPerformanceAsync(PerformanceQuery query)
    {
        if (query.From == default || query.To == default)
            return Result<PerformanceReportDto>.Invalid("Report.DatesRequired",
                "Give both dates, for example from=2028-03-01&to=2028-03-31");
        if (query.To < query.From)
            return Result<PerformanceReportDto>.Invalid("Report.InvalidRange", "The end date must not be before the start date");

        var days = query.To.DayNumber - query.From.DayNumber + 1;
        if (days > MaxDays)
            return Result<PerformanceReportDto>.Invalid("Report.RangeTooLong", $"A report can cover at most {MaxDays} days");

        if (!await _db.Properties.AnyAsync(p => p.Id == query.PropertyId))
            return Result<PerformanceReportDto>.NotFound("Property.NotFound", "Property not found");

        // Rooms on sale, by type (rooms that are out of service are not on sale)
        var roomsByType = await _db.Rooms.AsNoTracking()
            .Where(r => r.PropertyId == query.PropertyId && r.Status != RoomStatus.OutOfService)
            .GroupBy(r => r.RoomTypeId)
            .Select(g => new { RoomTypeId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoomTypeId, x => x.Count);
        var totalRooms = roomsByType.Values.Sum();

        // Every booked room whose stay touches the period (cancelled bookings do not count)
        var sold = await _db.ReservationItems.AsNoTracking()
            .Where(i => i.Reservation.PropertyId == query.PropertyId
                     && i.Reservation.Status != ReservationStatus.Cancelled
                     && i.Reservation.CheckInDate <= query.To
                     && i.Reservation.CheckOutDate > query.From)
            .Select(i => new SoldRoom(i.RoomTypeId, i.Total, i.Reservation.CheckInDate, i.Reservation.CheckOutDate))
            .ToListAsync();

        // Spread each booking over its nights and add up what falls inside the period
        var occupied = new int[days];
        var revenue = new decimal[days];
        var typeOccupied = new Dictionary<int, int>();
        var typeRevenue = new Dictionary<int, decimal>();

        foreach (var room in sold)
        {
            var nights = room.CheckOut.DayNumber - room.CheckIn.DayNumber;
            if (nights <= 0) continue;

            var perNight = room.Total / nights;
            var first = Math.Max(room.CheckIn.DayNumber, query.From.DayNumber);
            var last = Math.Min(room.CheckOut.DayNumber - 1, query.To.DayNumber);   // the check-out day is not a night

            for (var day = first; day <= last; day++)
            {
                var index = day - query.From.DayNumber;
                occupied[index]++;
                revenue[index] += perNight;
                typeOccupied[room.RoomTypeId] = typeOccupied.GetValueOrDefault(room.RoomTypeId) + 1;
                typeRevenue[room.RoomTypeId] = typeRevenue.GetValueOrDefault(room.RoomTypeId) + perNight;
            }
        }

        // One entry per day, for a chart
        var daily = new List<DailyPerformanceDto>(days);
        for (var i = 0; i < days; i++)
        {
            var f = Figures(totalRooms, occupied[i], revenue[i]);
            daily.Add(new DailyPerformanceDto(
                DateOnly.FromDayNumber(query.From.DayNumber + i),
                f.AvailableRoomNights, f.OccupiedRoomNights, f.OccupancyPercent, f.RoomRevenue, f.Adr, f.RevPar));
        }

        // One entry per room type, cheapest first
        var typeIds = roomsByType.Keys.Union(typeOccupied.Keys).ToList();
        var types = await _db.RoomTypes.AsNoTracking()
            .Where(t => typeIds.Contains(t.Id))
            .OrderBy(t => t.BaseRate)
            .ToListAsync();

        var byType = types.Select(t =>
        {
            var rooms = roomsByType.GetValueOrDefault(t.Id);
            return new RoomTypePerformanceDto(t.Id, t.Name, rooms,
                Figures(rooms * days, typeOccupied.GetValueOrDefault(t.Id), typeRevenue.GetValueOrDefault(t.Id)));
        }).ToList();

        var summary = Figures(totalRooms * days, occupied.Sum(), revenue.Sum());

        return Result<PerformanceReportDto>.Ok(new PerformanceReportDto(
            query.PropertyId, query.From, query.To, days, totalRooms, summary, daily, byType));
    }

    // ===== Day sheet =====

    public async Task<Result<DaySheetDto>> GetDaySheetAsync(DaySheetQuery query)
    {
        if (!await _db.Properties.AnyAsync(p => p.Id == query.PropertyId))
            return Result<DaySheetDto>.NotFound("Property.NotFound", "Property not found");

        var date = query.Date ?? HotelToday();

        // Bookings that arrive that day (cancelled ones are left out)
        var arrivals = await _db.Reservations.AsNoTracking()
            .Include(r => r.Guest)
            .Include(r => r.Items).ThenInclude(i => i.RoomType)
            .Where(r => r.PropertyId == query.PropertyId
                     && r.CheckInDate == date
                     && r.Status != ReservationStatus.Cancelled)
            .OrderBy(r => r.Guest.FullName).ThenBy(r => r.Id)
            .ToListAsync();

        // Guests still in the hotel whose booking ends that day
        var departures = await _db.Stays.AsNoTracking()
            .Where(s => s.Status == StayStatus.CheckedIn
                     && s.ReservationItem.Reservation.PropertyId == query.PropertyId
                     && s.ReservationItem.Reservation.CheckOutDate == date)
            .OrderBy(s => s.ReservationItem.Room!.RoomNo)
            .Select(s => new DepartureDto(
                s.Id,
                s.ReservationItem.Reservation.ReservationNo,
                s.ReservationItem.Reservation.Guest.FullName,
                s.ReservationItem.Room!.RoomNo,
                s.Folio!.Balance))
            .ToListAsync();

        // Rooms with a guest right now
        var inHouse = await _db.Stays.CountAsync(s =>
            s.Status == StayStatus.CheckedIn
            && s.ReservationItem.Reservation.PropertyId == query.PropertyId);

        return Result<DaySheetDto>.Ok(new DaySheetDto(
            date, inHouse, arrivals.Select(r => r.ToArrival()).ToList(), departures));
    }

    // ===== helpers =====

    // The four numbers, from room-nights on sale, room-nights sold and revenue
    private static PerformanceFiguresDto Figures(int availableNights, int occupiedNights, decimal revenue) => new(
        availableNights,
        occupiedNights,
        availableNights > 0 ? Round(occupiedNights * 100m / availableNights) : 0m,
        Round(revenue),
        occupiedNights > 0 ? Round(revenue / occupiedNights) : 0m,        // ADR
        availableNights > 0 ? Round(revenue / availableNights) : 0m);     // RevPAR

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    // Ethiopia is UTC+3 all year
    private static DateOnly HotelToday() => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));
}