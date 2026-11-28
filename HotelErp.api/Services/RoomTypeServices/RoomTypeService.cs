using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class RoomTypeService : IRoomTypeService
{
    private readonly AppDbContext _db;

    public RoomTypeService(AppDbContext db) => _db = db;

    public async Task<List<RoomTypeDto>> GetAllAsync()
    {
        var items = await _db.RoomTypes.AsNoTracking()
            .Include(r => r.Amenities)    // also load each room type's amenities
            .OrderBy(r => r.Name)
            .ToListAsync();
        return items.Select(r => r.ToDto()).ToList();
    }

    public async Task<Result<RoomTypeDto>> GetAsync(int id)
    {
        var entity = await _db.RoomTypes.AsNoTracking()
            .Include(r => r.Amenities)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (entity is null)
            return Result<RoomTypeDto>.NotFound("RoomType.NotFound", "Room type not found");
        return Result<RoomTypeDto>.Ok(entity.ToDto());
    }

    public async Task<Result<RoomTypeDto>> CreateAsync(RoomTypeSaveRequest request)
    {
        var name = request.Name.Trim();
        if (await _db.RoomTypes.AnyAsync(r => r.Name == name))
            return Result<RoomTypeDto>.Conflict("RoomType.Duplicate", "A room type with this name already exists");

        var amenities = await LoadAmenitiesAsync(request.AmenityIds);
        if (amenities is null)
            return Result<RoomTypeDto>.Invalid("RoomType.UnknownAmenity", "One or more amenities do not exist");

        var entity = new RoomType();
        request.ApplyTo(entity);
        entity.Amenities.AddRange(amenities);

        _db.RoomTypes.Add(entity);
        await _db.SaveChangesAsync();
        return Result<RoomTypeDto>.Ok(entity.ToDto());
    }

    public async Task<Result<RoomTypeDto>> UpdateAsync(int id, RoomTypeSaveRequest request)
    {
        var entity = await _db.RoomTypes
            .Include(r => r.Amenities)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (entity is null)
            return Result<RoomTypeDto>.NotFound("RoomType.NotFound", "Room type not found");

        var name = request.Name.Trim();
        if (await _db.RoomTypes.AnyAsync(r => r.Name == name && r.Id != id))
            return Result<RoomTypeDto>.Conflict("RoomType.Duplicate", "A room type with this name already exists");

        var amenities = await LoadAmenitiesAsync(request.AmenityIds);
        if (amenities is null)
            return Result<RoomTypeDto>.Invalid("RoomType.UnknownAmenity", "One or more amenities do not exist");

        request.ApplyTo(entity);
        entity.Amenities.Clear();
        entity.Amenities.AddRange(amenities);

        await _db.SaveChangesAsync();
        return Result<RoomTypeDto>.Ok(entity.ToDto());
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var entity = await _db.RoomTypes.FindAsync(id);
        if (entity is null)
            return Result.NotFound("RoomType.NotFound", "Room type not found");

        var inUse = await _db.Rooms.AnyAsync(r => r.RoomTypeId == id)
                 || await _db.ReservationItems.AnyAsync(i => i.RoomTypeId == id);
        if (inUse)
            return Result.Conflict("RoomType.InUse", "This room type is used by rooms or reservations and cannot be deleted");

        _db.RoomTypes.Remove(entity);
        await _db.SaveChangesAsync();
        return Result.Ok();
    }

    // Returns null when any of the ids does not exist
    private async Task<List<Amenity>?> LoadAmenitiesAsync(List<int> ids)
    {
        var distinct = ids.Distinct().ToList();
        var amenities = await _db.Amenities.Where(a => distinct.Contains(a.Id)).ToListAsync();
        return amenities.Count == distinct.Count ? amenities : null;
    }
}