using HotelErp.Api.Data;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class ArrivalDemandService : IArrivalDemandService
{
    private readonly AppDbContext _db;

    public ArrivalDemandService(AppDbContext db) => _db = db;

    public async Task<List<RoomShortage>> GetShortagesAsync(DateOnly date, int? propertyId = null)
    {
        // The rooms still to be given to bookings that arrive on that day
        var arrivals = _db.ReservationItems.AsNoTracking()
            .Where(i => i.Reservation.CheckInDate == date && i.Reservation.Status == ReservationStatus.Confirmed);
        if (propertyId.HasValue)
            arrivals = arrivals.Where(i => i.Reservation.PropertyId == propertyId.Value);

        var needed = await arrivals
            .Select(i => new
            {
                i.Reservation.PropertyId,
                i.RoomTypeId,
                TypeName = i.RoomType.Name,
                Guest = i.Reservation.Guest.FullName
            })
            .ToListAsync();

        if (needed.Count == 0) return new List<RoomShortage>();

        var propertyIds = needed.Select(n => n.PropertyId).Distinct().ToList();
        var rooms = await _db.Rooms.AsNoTracking()
            .Where(r => propertyIds.Contains(r.PropertyId)
                     && (r.Status == RoomStatus.Clean || r.Status == RoomStatus.Dirty))
            .Select(r => new { r.Id, r.PropertyId, r.RoomTypeId, r.RoomNo, r.Status })
            .ToListAsync();

        var result = new List<RoomShortage>();
        foreach (var group in needed.GroupBy(n => new { n.PropertyId, n.RoomTypeId, n.TypeName }))
        {
            var ofType = rooms
                .Where(r => r.PropertyId == group.Key.PropertyId && r.RoomTypeId == group.Key.RoomTypeId)
                .ToList();
            var clean = ofType.Count(r => r.Status == RoomStatus.Clean);

            if (group.Count() <= clean) continue;  

            result.Add(new RoomShortage(
                group.Key.PropertyId, group.Key.RoomTypeId, group.Key.TypeName,
                group.Count(), clean,
                group.Select(g => g.Guest).Distinct().ToList(),
                ofType.Where(r => r.Status == RoomStatus.Dirty)
                      .OrderBy(r => r.RoomNo)
                      .Select(r => new DirtyRoom(r.Id, r.RoomNo))
                      .ToList()));
        }
        return result;
    }
}