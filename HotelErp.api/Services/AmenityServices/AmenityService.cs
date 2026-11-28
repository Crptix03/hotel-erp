using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class AmenityService : IAmenityService
{
    private readonly AppDbContext _db;

    public AmenityService(AppDbContext db) => _db = db;

    public async Task<List<AmenityDto>> GetAllAsync()
    {
        var amenities = await _db.Amenities.AsNoTracking().OrderBy(a => a.Name).ToListAsync();
        return amenities.Select(a => a.ToDto()).ToList();
    }

    public async Task<Result<AmenityDto>> CreateAsync(AmenitySaveRequest request)
    {
        var name = request.Name.Trim();
        if (await _db.Amenities.AnyAsync(a => a.Name == name))
            return Result<AmenityDto>.Conflict("Amenity.Duplicate", "This amenity already exists");

        var entity = request.ToEntity();
        _db.Amenities.Add(entity);
        await _db.SaveChangesAsync();
        return Result<AmenityDto>.Ok(entity.ToDto());
    }

    public async Task<Result<AmenityDto>> UpdateAsync(int id, AmenitySaveRequest request)
    {
        var entity = await _db.Amenities.FindAsync(id);
        if (entity is null)
            return Result<AmenityDto>.NotFound("Amenity.NotFound", "Amenity not found");

        var name = request.Name.Trim();
        if (await _db.Amenities.AnyAsync(a => a.Name == name && a.Id != id))
            return Result<AmenityDto>.Conflict("Amenity.Duplicate", "This amenity already exists");

        request.ApplyTo(entity);
        await _db.SaveChangesAsync();
        return Result<AmenityDto>.Ok(entity.ToDto());
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var entity = await _db.Amenities.FindAsync(id);
        if (entity is null)
            return Result.NotFound("Amenity.NotFound", "Amenity not found");

        _db.Amenities.Remove(entity);
        await _db.SaveChangesAsync();
        return Result.Ok();
    }
}