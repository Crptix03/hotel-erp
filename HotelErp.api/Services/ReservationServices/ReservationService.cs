using HotelErp.Api.Common;
using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class ReservationService : IReservationService
{
    private readonly AppDbContext _db;
    private readonly IRateCalculator _calculator;
    private readonly IAvailabilityService _availability;
    private readonly INotificationService _notifications;

    public ReservationService(AppDbContext db, IRateCalculator calculator, IAvailabilityService availability,
        INotificationService notifications)
    {
        _db = db;
        _calculator = calculator;
        _availability = availability;
        _notifications = notifications;
    }

    // ===== List =====

    public async Task<Result<PagedResult<ReservationListItemDto>>> SearchAsync(ReservationQuery query)
    {
        var reservations = _db.Reservations.AsNoTracking().AsQueryable();

        if (query.PropertyId.HasValue) reservations = reservations.Where(r => r.PropertyId == query.PropertyId.Value);
        if (query.GuestId.HasValue) reservations = reservations.Where(r => r.GuestId == query.GuestId.Value);

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            var known = ReservationStatus.Normalize(query.Status);
            if (known is null)
                return Result<PagedResult<ReservationListItemDto>>.Invalid("Reservation.InvalidStatus",
                    "Unknown status. Use Confirmed, CheckedIn, CheckedOut or Cancelled");
            reservations = reservations.Where(r => r.Status == known);
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = $"%{query.Q.Trim()}%";
            reservations = reservations.Where(r =>
                EF.Functions.ILike(r.ReservationNo, term) || EF.Functions.ILike(r.Guest.FullName, term));
        }

        if (query.ArrivingFrom.HasValue) reservations = reservations.Where(r => r.CheckInDate >= query.ArrivingFrom.Value);
        if (query.ArrivingTo.HasValue) reservations = reservations.Where(r => r.CheckInDate <= query.ArrivingTo.Value);

        var total = await reservations.CountAsync();

        var rows = await reservations
            .OrderByDescending(r => r.CheckInDate).ThenByDescending(r => r.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(r => new
            {
                r.Id,
                r.ReservationNo,
                GuestName = r.Guest.FullName,
                r.Source,
                r.CheckInDate,
                r.CheckOutDate,
                r.Status,
                r.TotalAmount,
                RoomCount = r.Items.Count
            })
            .ToListAsync();

        var items = rows.Select(r => ReservationMapper.ToListItem(
            r.Id, r.ReservationNo, r.GuestName, r.Source,
            r.CheckInDate, r.CheckOutDate, r.Status, r.TotalAmount, r.RoomCount)).ToList();

        return Result<PagedResult<ReservationListItemDto>>.Ok(
            new PagedResult<ReservationListItemDto>(items, total, query.Page, query.PageSize));
    }

    // ===== One reservation =====

    public async Task<Result<ReservationDto>> GetAsync(int id)
    {
        var reservation = await LoadFullAsync(id);
        if (reservation is null)
            return Result<ReservationDto>.NotFound("Reservation.NotFound", "Reservation not found");
        return Result<ReservationDto>.Ok(reservation.ToDto());
    }

    // ===== Create =====

    public async Task<Result<ReservationDto>> CreateAsync(ReservationCreateRequest request, int userId)
    {
        // 1. Checks that need no database
        var dateError = StayRules.ValidateDates(request.CheckIn, request.CheckOut);
        if (dateError is not null)
            return Result<ReservationDto>.Invalid("Stay.InvalidDates", dateError);

        if (!Enum.TryParse<BookingSource>(request.Source, true, out var source) || !Enum.IsDefined(source))
            return Result<ReservationDto>.Invalid("Reservation.InvalidSource", "Unknown source. Use Phone, WalkIn or Online");

        var today = StayRules.Today();
        if (request.CheckIn < today)
            return Result<ReservationDto>.Invalid("Reservation.CheckInInPast", "Check-in cannot be in the past");

        if (source == BookingSource.WalkIn && request.CheckIn != today)
            return Result<ReservationDto>.Invalid("Reservation.WalkInMustBeToday", "A walk-in guest must check in today");

        // 2. Checks that look things up
        if (!await _db.Properties.AnyAsync(p => p.Id == request.PropertyId && p.IsActive))
            return Result<ReservationDto>.NotFound("Property.NotFound", "Property not found");

        if (!await _db.Guests.AnyAsync(g => g.Id == request.GuestId))
            return Result<ReservationDto>.NotFound("Guest.NotFound", "Guest not found");

        var typeIds = request.Items.Select(i => i.RoomTypeId).Distinct().ToList();
        var planIds = request.Items.Select(i => i.RatePlanId).Distinct().ToList();

        var roomTypes = await _db.RoomTypes.AsNoTracking()
            .Where(t => typeIds.Contains(t.Id)).ToDictionaryAsync(t => t.Id);
        var plans = await _db.RatePlans.AsNoTracking().Include(p => p.Rules)
            .Where(p => planIds.Contains(p.Id)).ToDictionaryAsync(p => p.Id);

        if (roomTypes.Count != typeIds.Count)
            return Result<ReservationDto>.Invalid("Reservation.UnknownRoomType", "One or more room types do not exist");
        if (plans.Count != planIds.Count)
            return Result<ReservationDto>.Invalid("Reservation.UnknownRatePlan", "One or more rate plans do not exist");

        foreach (var plan in plans.Values)
        {
            if (request.CheckIn < plan.ValidFrom || request.CheckOut.AddDays(-1) > plan.ValidTo)
                return Result<ReservationDto>.Invalid("RatePlan.NotValidForDates",
                    $"Rate plan '{plan.Name}' is only valid from {plan.ValidFrom} to {plan.ValidTo}");
        }

        // 3. Check availability and save, one booking at a time for this hotel
        await using var tx = await _db.Database.BeginTransactionAsync();

        // The lock is released automatically when the transaction ends
        await _db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({(long)request.PropertyId})");

        var wanted = request.Items
            .GroupBy(i => i.RoomTypeId)
            .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

        foreach (var (roomTypeId, quantity) in wanted)
        {
            var free = await _availability.CountAvailableAsync(
                request.PropertyId, roomTypeId, request.CheckIn, request.CheckOut);
            if (free < quantity)
                return Result<ReservationDto>.Conflict("Reservation.NoAvailability",
                    $"Only {free} '{roomTypes[roomTypeId].Name}' room(s) available for these dates, but {quantity} requested");
        }

        var nights = request.CheckOut.DayNumber - request.CheckIn.DayNumber;

        var reservation = new Reservation
        {
            ReservationNo = $"TMP-{Guid.NewGuid():N}",   // replaced below, once we know the id
            PropertyId = request.PropertyId,
            GuestId = request.GuestId,
            Source = source,
            CheckInDate = request.CheckIn,
            CheckOutDate = request.CheckOut,
            Status = ReservationStatus.Confirmed,
            CreatedById = userId
        };

        foreach (var line in request.Items)
        {
            var quote = _calculator.Calculate(
                roomTypes[line.RoomTypeId], plans[line.RatePlanId], request.CheckIn, request.CheckOut);

            for (var n = 0; n < line.Quantity; n++)
            {
                reservation.Items.Add(new ReservationItem
                {
                    RoomTypeId = line.RoomTypeId,
                    RatePlanId = line.RatePlanId,
                    Nights = nights,
                    NightlyRate = quote.AverageNightly,
                    Total = quote.Total
                });
            }
        }
        reservation.TotalAmount = reservation.Items.Sum(i => i.Total);

        _db.Reservations.Add(reservation);
        await _db.SaveChangesAsync();   // now the reservation has an id

        reservation.ReservationNo = $"RES-{today.Year}-{reservation.Id:D6}";
        await _db.SaveChangesAsync();

        await tx.CommitAsync();

        var created = await LoadFullAsync(reservation.Id);
        return Result<ReservationDto>.Ok(created!.ToDto());
    }

    // ===== Cancel =====

    public async Task<Result<ReservationDto>> CancelAsync(int id)
    {
        var reservation = await _db.Reservations.FirstOrDefaultAsync(r => r.Id == id);
        if (reservation is null)
            return Result<ReservationDto>.NotFound("Reservation.NotFound", "Reservation not found");

        if (reservation.Status != ReservationStatus.Confirmed)
            return Result<ReservationDto>.Conflict("Reservation.CannotCancel",
                $"A {reservation.Status} reservation cannot be cancelled");

        reservation.Status = ReservationStatus.Cancelled;

        var title = $"Booking {reservation.ReservationNo} was cancelled";
        var detail = $"{reservation.CheckInDate:yyyy-MM-dd} to {reservation.CheckOutDate:yyyy-MM-dd}";
        _notifications.NotifyRole(Roles.FrontDesk, NotificationKind.BookingCancelled, title, detail, "/reservations");
        _notifications.NotifyRole(Roles.Manager, NotificationKind.BookingCancelled, title, detail, "/reservations");

        await _db.SaveChangesAsync();

        var updated = await LoadFullAsync(id);
        return Result<ReservationDto>.Ok(updated!.ToDto());
    }

    // ===== helpers =====

    private Task<Reservation?> LoadFullAsync(int id) =>
        _db.Reservations.AsNoTracking()
            .Include(r => r.Property)
            .Include(r => r.Guest)
            .Include(r => r.CreatedBy)
            .Include(r => r.Items).ThenInclude(i => i.RoomType)
            .Include(r => r.Items).ThenInclude(i => i.RatePlan)
            .Include(r => r.Items).ThenInclude(i => i.Room)
            .FirstOrDefaultAsync(r => r.Id == id);
}