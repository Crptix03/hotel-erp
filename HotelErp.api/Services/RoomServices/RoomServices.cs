using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class RoomService : IRoomService
{
    private readonly AppDbContext _db;
    private readonly INotificationService _notifications;
    private readonly IArrivalDemandService _demand;

    public RoomService(AppDbContext db, INotificationService notifications, IArrivalDemandService demand)
    {
        _db = db;
        _notifications = notifications;
        _demand = demand;
    }

    public async Task<Result<List<RoomDto>>> GetAllAsync(RoomQuery query)
    {
        var rooms = _db.Rooms.AsNoTracking()
            .Include(r => r.Property)
            .Include(r => r.RoomType)
            .AsQueryable();

        if (query.PropertyId.HasValue) rooms = rooms.Where(r => r.PropertyId == query.PropertyId.Value);
        if (query.RoomTypeId.HasValue) rooms = rooms.Where(r => r.RoomTypeId == query.RoomTypeId.Value);

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (!Enum.TryParse<RoomStatus>(query.Status, true, out var status) || !Enum.IsDefined(status))
                return Result<List<RoomDto>>.Invalid("Room.InvalidStatus",
                    "Unknown status. Use Clean, Dirty, Occupied or OutOfService");
            rooms = rooms.Where(r => r.Status == status);
        }

        var list = await rooms.OrderBy(r => r.Property.Name).ThenBy(r => r.RoomNo).ToListAsync();
        var dtos = list.Select(r => r.ToDto()).ToList();

        // Housekeeping learns which dirty rooms are needed today, without seeing any booking
        if (dtos.Any(r => r.Status == nameof(RoomStatus.Dirty)))
        {
            var shortages = await _demand.GetShortagesAsync(HotelClock.Today(), query.PropertyId);
            var needed = shortages
                .SelectMany(s => s.DirtyRooms.Take(s.Needed - s.CleanRooms))   // as many dirty rooms as are missing
                .Select(d => d.Id)
                .ToHashSet();
            dtos = dtos.Select(r => needed.Contains(r.Id) ? r with { NeededToday = true } : r).ToList();
        }

        return Result<List<RoomDto>>.Ok(dtos);
    }

    public async Task<Dictionary<string, int>> GetSummaryAsync(int? propertyId)
    {
        var rooms = _db.Rooms.AsNoTracking().AsQueryable();
        if (propertyId.HasValue) rooms = rooms.Where(r => r.PropertyId == propertyId.Value);

        var counts = await rooms
            .GroupBy(r => r.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        // make sure every status appears, even with 0 rooms
        return Enum.GetValues<RoomStatus>().ToDictionary(
            s => s.ToString(),
            s => counts.FirstOrDefault(c => c.Status == s)?.Count ?? 0);
    }

    public async Task<Result<RoomDto>> GetAsync(int id)
    {
        var room = await LoadAsync(id);
        if (room is null)
            return Result<RoomDto>.NotFound("Room.NotFound", "Room not found");
        return Result<RoomDto>.Ok(room.ToDto());
    }

    public async Task<Result<RoomDto>> CreateAsync(RoomSaveRequest request)
    {
        var error = await ValidateAsync(request, 0);
        if (error is not null) return Result<RoomDto>.Fail(error);

        var entity = new Room { Status = RoomStatus.Clean };
        request.ApplyTo(entity);
        _db.Rooms.Add(entity);
        await _db.SaveChangesAsync();

        var created = await LoadAsync(entity.Id);
        return Result<RoomDto>.Ok(created!.ToDto());
    }

    public async Task<Result<RoomDto>> UpdateAsync(int id, RoomSaveRequest request)
    {
        var entity = await _db.Rooms.FindAsync(id);
        if (entity is null)
            return Result<RoomDto>.NotFound("Room.NotFound", "Room not found");

        var error = await ValidateAsync(request, id);
        if (error is not null) return Result<RoomDto>.Fail(error);

        request.ApplyTo(entity);
        await _db.SaveChangesAsync();

        var updated = await LoadAsync(id);
        return Result<RoomDto>.Ok(updated!.ToDto());
    }

    public async Task<Result<RoomDto>> ChangeStatusAsync(int id, RoomStatusRequest request, string role)
    {
        if (!Enum.TryParse<RoomStatus>(request.Status, true, out var newStatus) || !Enum.IsDefined(newStatus))
            return Result<RoomDto>.Invalid("Room.InvalidStatus", "Unknown status. Use Clean, Dirty or OutOfService");

        if (role == Roles.Housekeeping && newStatus != RoomStatus.Clean && newStatus != RoomStatus.Dirty)
            return Result<RoomDto>.Fail("Room.StatusNotAllowed", "Housekeeping can only mark a room Clean or Dirty", 403);

        if (newStatus == RoomStatus.Occupied)
            return Result<RoomDto>.Invalid("Room.CannotSetOccupied", "A room becomes Occupied automatically at check-in");

        var room = await _db.Rooms
            .Include(r => r.Property)
            .Include(r => r.RoomType)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (room is null)
            return Result<RoomDto>.NotFound("Room.NotFound", "Room not found");

        if (room.Status == RoomStatus.Occupied)
            return Result<RoomDto>.Conflict("Room.Occupied", "This room is occupied. Check the guest out first");

        var previous = room.Status;
        room.Status = newStatus;

        // Tell the people who act on it, saved together with the change
        if (previous == RoomStatus.Dirty && newStatus == RoomStatus.Clean)
            _notifications.NotifyRole(Roles.FrontDesk, NotificationKind.RoomClean,
                $"Room {room.RoomNo} is clean and ready", $"{room.RoomType.Name}, floor {room.Floor}", "/rooms");

        if (newStatus == RoomStatus.OutOfService)
        {
            var title = $"Room {room.RoomNo} is out of service";
            _notifications.NotifyRole(Roles.FrontDesk, NotificationKind.RoomOutOfService, title, null, "/rooms");
            _notifications.NotifyRole(Roles.Manager, NotificationKind.RoomOutOfService, title, null, "/rooms");
        }

        await _db.SaveChangesAsync();
        return Result<RoomDto>.Ok(room.ToDto());
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var entity = await _db.Rooms.FindAsync(id);
        if (entity is null)
            return Result.NotFound("Room.NotFound", "Room not found");

        if (await _db.ReservationItems.AnyAsync(i => i.RoomId == id))
            return Result.Conflict("Room.InUse", "This room is used by reservations and cannot be deleted");

        _db.Rooms.Remove(entity);
        await _db.SaveChangesAsync();
        return Result.Ok();
    }

    // ---- helpers ----

    private Task<Room?> LoadAsync(int id) =>
        _db.Rooms.AsNoTracking()
            .Include(r => r.Property)
            .Include(r => r.RoomType)
            .FirstOrDefaultAsync(r => r.Id == id);

    // roomId is 0 when adding a new room. Returns the first problem found, or null.
    private async Task<Error?> ValidateAsync(RoomSaveRequest request, int roomId)
    {
        if (!await _db.Properties.AnyAsync(p => p.Id == request.PropertyId))
            return new Error("Room.UnknownProperty", "Property does not exist", 400);

        if (!await _db.RoomTypes.AnyAsync(t => t.Id == request.RoomTypeId))
            return new Error("Room.UnknownRoomType", "Room type does not exist", 400);

        var roomNo = request.RoomNo.Trim();
        if (await _db.Rooms.AnyAsync(r =>
                r.PropertyId == request.PropertyId && r.RoomNo == roomNo && r.Id != roomId))
            return new Error("Room.Duplicate", "This room number already exists in this property", 409);

        return null;
    }
}