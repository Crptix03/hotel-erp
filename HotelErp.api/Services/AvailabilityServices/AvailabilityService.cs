using HotelErp.Api.Common;
using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class AvailabilityService : IAvailabilityService
{
    private readonly AppDbContext _db;
    private readonly IRateCalculator _calculator;

    public AvailabilityService(AppDbContext db, IRateCalculator calculator)
    {
        _db = db;
        _calculator = calculator;
    }

    public async Task<Result<AvailabilityDto>> SearchAsync(AvailabilityQuery query)
    {
        var dateError = StayRules.ValidateDates(query.CheckIn, query.CheckOut);
        if (dateError is not null)
            return Result<AvailabilityDto>.Invalid("Stay.InvalidDates", dateError);

        if (query.Adults < 1 || query.Children < 0)
            return Result<AvailabilityDto>.Invalid("Availability.InvalidGuests",
                "Adults must be at least 1 and children cannot be negative");

        if (!await _db.Properties.AnyAsync(p => p.Id == query.PropertyId && p.IsActive))
            return Result<AvailabilityDto>.NotFound("Property.NotFound", "Property not found");

        RatePlan? plan = null;
        if (query.RatePlanId.HasValue)
        {
            plan = await _db.RatePlans.AsNoTracking().Include(p => p.Rules)
                .FirstOrDefaultAsync(p => p.Id == query.RatePlanId.Value);
            if (plan is null)
                return Result<AvailabilityDto>.NotFound("RatePlan.NotFound", "Rate plan not found");

            if (query.CheckIn < plan.ValidFrom || query.CheckOut.AddDays(-1) > plan.ValidTo)
                return Result<AvailabilityDto>.Invalid("RatePlan.NotValidForDates",
                    $"This rate plan is only valid from {plan.ValidFrom} to {plan.ValidTo}");
        }

        var (roomCounts, reservedCounts) = await LoadCountsAsync(query.PropertyId, query.CheckIn, query.CheckOut);

        var roomTypes = await _db.RoomTypes.AsNoTracking()
            .Include(t => t.Amenities)
            .Where(t => t.MaxAdults >= query.Adults && t.MaxChildren >= query.Children)
            .OrderBy(t => t.BaseRate)
            .ToListAsync();

        var items = new List<RoomTypeAvailabilityDto>();
        foreach (var t in roomTypes)
        {
            roomCounts.TryGetValue(t.Id, out var total);
            if (total == 0) continue;   // this property has no sellable rooms of this type

            reservedCounts.TryGetValue(t.Id, out var reserved);

            QuoteSummaryDto? quote = null;
            if (plan is not null && total - reserved > 0)
            {
                var q = _calculator.Calculate(t, plan, query.CheckIn, query.CheckOut);
                quote = new QuoteSummaryDto(plan.Id, plan.Name, q.Total, q.AverageNightly);
            }

            items.Add(t.ToAvailability(total, reserved, quote));
        }

        var nights = query.CheckOut.DayNumber - query.CheckIn.DayNumber;
        return Result<AvailabilityDto>.Ok(
            new AvailabilityDto(query.PropertyId, query.CheckIn, query.CheckOut, nights, items));
    }

    public async Task<Result<List<FreeRoomDto>>> GetFreeRoomsAsync(FreeRoomsQuery query)
    {
        var dateError = StayRules.ValidateDates(query.CheckIn, query.CheckOut);
        if (dateError is not null)
            return Result<List<FreeRoomDto>>.Invalid("Stay.InvalidDates", dateError);

        if (!await _db.Properties.AnyAsync(p => p.Id == query.PropertyId && p.IsActive))
            return Result<List<FreeRoomDto>>.NotFound("Property.NotFound", "Property not found");
        if (!await _db.RoomTypes.AnyAsync(t => t.Id == query.RoomTypeId))
            return Result<List<FreeRoomDto>>.NotFound("RoomType.NotFound", "Room type not found");

        var blocking = ReservationStatus.Blocking;

        // rooms that a booking has already taken for these dates (a subquery: it is never run on its own)
        var taken = _db.ReservationItems.AsNoTracking()
            .Where(i => i.RoomId != null
                     && blocking.Contains(i.Reservation.Status)
                     && i.Reservation.CheckInDate < query.CheckOut
                     && query.CheckIn < i.Reservation.CheckOutDate)
            .Select(i => i.RoomId!.Value);

        var rooms = await _db.Rooms.AsNoTracking()
            .Where(r => r.PropertyId == query.PropertyId
                     && r.RoomTypeId == query.RoomTypeId
                     && r.Status != RoomStatus.OutOfService
                     && !taken.Contains(r.Id))
            .OrderBy(r => r.RoomNo)
            .ToListAsync();

        return Result<List<FreeRoomDto>>.Ok(rooms.Select(r => r.ToFreeRoom()).ToList());
    }

    public async Task<int> CountAvailableAsync(int propertyId, int roomTypeId, DateOnly checkIn, DateOnly checkOut)
    {
        var (rooms, reserved) = await LoadCountsAsync(propertyId, checkIn, checkOut);
        rooms.TryGetValue(roomTypeId, out var total);
        reserved.TryGetValue(roomTypeId, out var held);
        return Math.Max(0, total - held);
    }

    // The one place that knows the availability rule:
    // sellable rooms per type, minus bookings that overlap these dates and hold a room
    private async Task<(Dictionary<int, int> Rooms, Dictionary<int, int> Reserved)> LoadCountsAsync(
        int propertyId, DateOnly checkIn, DateOnly checkOut)
    {
        var blocking = ReservationStatus.Blocking;

        var rooms = await _db.Rooms.AsNoTracking()
            .Where(r => r.PropertyId == propertyId && r.Status != RoomStatus.OutOfService)
            .GroupBy(r => r.RoomTypeId)
            .Select(g => new { RoomTypeId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoomTypeId, x => x.Count);

        // a stay that ends on the day another begins does not overlap it
        var reserved = await _db.ReservationItems.AsNoTracking()
            .Where(i => blocking.Contains(i.Reservation.Status)
                     && i.Reservation.PropertyId == propertyId
                     && i.Reservation.CheckInDate < checkOut
                     && checkIn < i.Reservation.CheckOutDate)
            .GroupBy(i => i.RoomTypeId)
            .Select(g => new { RoomTypeId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoomTypeId, x => x.Count);

        return (rooms, reserved);
    }
}