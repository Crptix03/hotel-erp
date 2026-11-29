using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class PropertyService : IPropertyService
{
    private readonly AppDbContext _db;

    public PropertyService(AppDbContext db) => _db = db;

    public async Task<List<PropertyDto>> GetAllAsync()
    {
        // The database counts the rooms, so we don't load them all
        var rows = await _db.Properties.AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(p => new { Property = p, RoomCount = p.Rooms.Count })
            .ToListAsync();
        return rows.Select(r => r.Property.ToDto(r.RoomCount)).ToList();
    }

    public async Task<Result<PropertyDto>> GetAsync(int id)
    {
        var row = await _db.Properties.AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new { Property = p, RoomCount = p.Rooms.Count })
            .FirstOrDefaultAsync();

        if (row is null)
            return Result<PropertyDto>.NotFound("Property.NotFound", "Property not found");
        return Result<PropertyDto>.Ok(row.Property.ToDto(row.RoomCount));
    }

    public async Task<Result<PropertyDto>> CreateAsync(PropertySaveRequest request)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (await _db.Properties.AnyAsync(p => p.Code == code))
            return Result<PropertyDto>.Conflict("Property.DuplicateCode", "A property with this code already exists");

        var entity = new Property();
        request.ApplyTo(entity);
        _db.Properties.Add(entity);
        await _db.SaveChangesAsync();
        return Result<PropertyDto>.Ok(entity.ToDto(0));
    }

    public async Task<Result<PropertyDto>> UpdateAsync(int id, PropertySaveRequest request)
    {
        var entity = await _db.Properties.FindAsync(id);
        if (entity is null)
            return Result<PropertyDto>.NotFound("Property.NotFound", "Property not found");

        var code = request.Code.Trim().ToUpperInvariant();
        if (await _db.Properties.AnyAsync(p => p.Code == code && p.Id != id))
            return Result<PropertyDto>.Conflict("Property.DuplicateCode", "A property with this code already exists");

        request.ApplyTo(entity);
        await _db.SaveChangesAsync();

        var roomCount = await _db.Rooms.CountAsync(r => r.PropertyId == id);
        return Result<PropertyDto>.Ok(entity.ToDto(roomCount));
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var entity = await _db.Properties.FindAsync(id);
        if (entity is null)
            return Result.NotFound("Property.NotFound", "Property not found");

        if (await _db.Rooms.AnyAsync(r => r.PropertyId == id))
            return Result.Conflict("Property.HasRooms", "This property still has rooms. Delete or move them first");

        _db.Properties.Remove(entity);
        await _db.SaveChangesAsync();
        return Result.Ok();
    }
}