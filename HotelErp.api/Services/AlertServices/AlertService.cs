using System.Globalization;
using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class AlertService : IAlertService
{
    private readonly AppDbContext _db;
    private readonly IArrivalDemandService _demand;
    private readonly INotificationService _notifications;

    public AlertService(AppDbContext db, IArrivalDemandService demand, INotificationService notifications)
    {
        _db = db;
        _demand = demand;
        _notifications = notifications;
    }

    public async Task<Result<AlertRunDto>> RunAsync(DateOnly? date = null)
    {
        var day = date ?? HotelClock.Today();
        var stamp = day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var created = 0;

        // 1. Arrivals that need a clean room of a kind there is not enough of
        foreach (var s in await _demand.GetShortagesAsync(day))
        {
            var missing = s.Needed - s.CleanRooms;
            var key = $"NoCleanRoom:{stamp}:{s.PropertyId}:{s.RoomTypeId}";

            var title = s.CleanRooms == 0
                ? $"Arriving today, no clean {s.RoomTypeName} room"
                : $"Arriving today, {missing} more clean {s.RoomTypeName} {(missing == 1 ? "room" : "rooms")} needed";

            // The front desk learns who is waiting
            if (await _notifications.NotifyOnceAsync(Roles.FrontDesk, null, key + ":FrontDesk",
                    NotificationKind.NoCleanRoom, title, string.Join(", ", s.Guests), "/checkin"))
                created++;

            // Housekeeping learns which rooms to clean, and never sees a guest name
            var rooms = s.DirtyRooms.Count == 0
                ? "No dirty room of this type to clean."
                : "Rooms to clean: " + string.Join(", ", s.DirtyRooms.Select(d => d.RoomNo));
            if (await _notifications.NotifyOnceAsync(Roles.Housekeeping, null, key + ":Housekeeping",
                    NotificationKind.NoCleanRoom, $"A {s.RoomTypeName} room is needed today", rooms, "/rooms"))
                created++;
        }

        // 2. Guests who leave that day and still owe money
        var owing = await _db.Stays.AsNoTracking()
            .Where(x => x.Status == StayStatus.CheckedIn
                     && x.ReservationItem.Reservation.CheckOutDate == day
                     && x.Folio!.Balance > 0)
            .Select(x => new
            {
                x.Id,
                Guest = x.ReservationItem.Reservation.Guest.FullName,
                RoomNo = x.ReservationItem.Room!.RoomNo,
                Balance = x.Folio!.Balance
            })
            .ToListAsync();

        foreach (var o in owing)
        {
            var money = o.Balance.ToString("0.##", CultureInfo.InvariantCulture);
            if (await _notifications.NotifyOnceAsync(Roles.FrontDesk, null, $"OwesAtDeparture:{stamp}:{o.Id}",
                    NotificationKind.OwesAtDeparture, $"Leaving today with money due: room {o.RoomNo}",
                    $"{o.Guest}, {money} ETB", $"/stays/{o.Id}"))
                created++;
        }

        await _db.SaveChangesAsync();
        return Result<AlertRunDto>.Ok(new AlertRunDto(created));
    }
}