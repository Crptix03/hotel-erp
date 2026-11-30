using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class GuestService : IGuestService
{
    private const string InvalidIdTypeMessage = "Unknown ID type. Use NationalId, Passport or DrivingLicense";

    private readonly AppDbContext _db;

    public GuestService(AppDbContext db) => _db = db;

    // ===== Guests =====

    public async Task<PagedResult<GuestDto>> SearchAsync(GuestQuery query)
    {
        var guests = _db.Guests.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = $"%{query.Q.Trim()}%";
            // ILike is a case-insensitive "contains" search in PostgreSQL
            guests = guests.Where(g =>
                EF.Functions.ILike(g.FullName, term) ||
                EF.Functions.ILike(g.Phone, term) ||
                (g.Email != null && EF.Functions.ILike(g.Email, term)));
        }

        var total = await guests.CountAsync();
        var items = await guests
            .OrderBy(g => g.FullName)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(g => new GuestDto(g.Id, g.FullName, g.Phone, g.Email, g.IdDocuments.Count))
            .ToListAsync();

        return new PagedResult<GuestDto>(items, total, query.Page, query.PageSize);
    }

    public async Task<Result<GuestDetailDto>> GetAsync(int id)
    {
        var guest = await _db.Guests.AsNoTracking()
            .Include(g => g.IdDocuments).ThenInclude(d => d.VerifiedBy)
            .FirstOrDefaultAsync(g => g.Id == id);
        if (guest is null)
            return Result<GuestDetailDto>.NotFound("Guest.NotFound", "Guest not found");
        return Result<GuestDetailDto>.Ok(guest.ToDetail());
    }

    public async Task<Result<GuestDetailDto>> CreateAsync(GuestSaveRequest request)
    {
        var name = request.FullName.Trim();
        var phone = request.Phone.Trim();
        if (await _db.Guests.AnyAsync(g => g.Phone == phone && g.FullName.ToLower() == name.ToLower()))
            return Result<GuestDetailDto>.Conflict("Guest.Duplicate", "A guest with this name and phone already exists");

        var entity = new Guest();
        request.ApplyTo(entity);
        _db.Guests.Add(entity);
        await _db.SaveChangesAsync();
        return Result<GuestDetailDto>.Ok(entity.ToDetail());
    }

    public async Task<Result<GuestDetailDto>> UpdateAsync(int id, GuestSaveRequest request)
    {
        var entity = await _db.Guests
            .Include(g => g.IdDocuments).ThenInclude(d => d.VerifiedBy)
            .FirstOrDefaultAsync(g => g.Id == id);
        if (entity is null)
            return Result<GuestDetailDto>.NotFound("Guest.NotFound", "Guest not found");

        var name = request.FullName.Trim();
        var phone = request.Phone.Trim();
        if (await _db.Guests.AnyAsync(g =>
                g.Phone == phone && g.FullName.ToLower() == name.ToLower() && g.Id != id))
            return Result<GuestDetailDto>.Conflict("Guest.Duplicate", "A guest with this name and phone already exists");

        request.ApplyTo(entity);
        await _db.SaveChangesAsync();
        return Result<GuestDetailDto>.Ok(entity.ToDetail());
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var entity = await _db.Guests.FindAsync(id);
        if (entity is null)
            return Result.NotFound("Guest.NotFound", "Guest not found");

        if (await _db.Reservations.AnyAsync(r => r.GuestId == id))
            return Result.Conflict("Guest.HasReservations", "This guest has reservations and cannot be deleted");

        _db.Guests.Remove(entity);   // their ID documents are deleted with them
        await _db.SaveChangesAsync();
        return Result.Ok();
    }

    // ===== ID documents =====

    public async Task<Result<GuestIdDocumentDto>> AddDocumentAsync(int guestId, GuestIdDocumentSaveRequest request)
    {
        if (!await _db.Guests.AnyAsync(g => g.Id == guestId))
            return Result<GuestIdDocumentDto>.NotFound("Guest.NotFound", "Guest not found");

        if (!TryParseType(request.IdType, out var type))
            return Result<GuestIdDocumentDto>.Invalid("IdDocument.InvalidType", InvalidIdTypeMessage);

        var number = request.IdNumber.Trim();
        var country = request.IssuingCountry.Trim();
        if (await _db.GuestIdDocuments.AnyAsync(d =>
                d.IdType == type && d.IdNumber == number && d.IssuingCountry == country))
            return Result<GuestIdDocumentDto>.Conflict("IdDocument.Duplicate", "This ID is already registered");

        var doc = new GuestIdDocument { GuestId = guestId };
        request.ApplyTo(doc, type);
        _db.GuestIdDocuments.Add(doc);
        await _db.SaveChangesAsync();
        return Result<GuestIdDocumentDto>.Ok(doc.ToDto());
    }

    public async Task<Result<GuestIdDocumentDto>> UpdateDocumentAsync(
        int guestId, int docId, GuestIdDocumentSaveRequest request)
    {
        var doc = await _db.GuestIdDocuments.Include(d => d.VerifiedBy)
            .FirstOrDefaultAsync(d => d.Id == docId && d.GuestId == guestId);
        if (doc is null)
            return Result<GuestIdDocumentDto>.NotFound("IdDocument.NotFound", "ID document not found");

        if (!TryParseType(request.IdType, out var type))
            return Result<GuestIdDocumentDto>.Invalid("IdDocument.InvalidType", InvalidIdTypeMessage);

        var number = request.IdNumber.Trim();
        var country = request.IssuingCountry.Trim();
        if (await _db.GuestIdDocuments.AnyAsync(d =>
                d.IdType == type && d.IdNumber == number && d.IssuingCountry == country && d.Id != docId))
            return Result<GuestIdDocumentDto>.Conflict("IdDocument.Duplicate", "This ID is already registered");

        // if anything about the ID changed, it must be checked again
        var changed = doc.IdType != type || doc.IdNumber != number
                   || doc.IssuingCountry != country || doc.ExpiryDate != request.ExpiryDate;

        request.ApplyTo(doc, type);
        if (changed)
        {
            doc.VerifiedBy = null;
            doc.VerifiedById = null;
            doc.VerifiedAt = null;
        }

        await _db.SaveChangesAsync();
        return Result<GuestIdDocumentDto>.Ok(doc.ToDto());
    }

    public async Task<Result<GuestIdDocumentDto>> VerifyDocumentAsync(int guestId, int docId, int userId)
    {
        var doc = await _db.GuestIdDocuments
            .FirstOrDefaultAsync(d => d.Id == docId && d.GuestId == guestId);
        if (doc is null)
            return Result<GuestIdDocumentDto>.NotFound("IdDocument.NotFound", "ID document not found");

        if (doc.IsExpired())
            return Result<GuestIdDocumentDto>.Invalid("IdDocument.Expired", "This ID has expired and cannot be verified");

        doc.VerifiedBy = await _db.Users.FindAsync(userId);
        doc.VerifiedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Result<GuestIdDocumentDto>.Ok(doc.ToDto());
    }

    public async Task<Result> DeleteDocumentAsync(int guestId, int docId)
    {
        var doc = await _db.GuestIdDocuments
            .FirstOrDefaultAsync(d => d.Id == docId && d.GuestId == guestId);
        if (doc is null)
            return Result.NotFound("IdDocument.NotFound", "ID document not found");

        if (await _db.Stays.AnyAsync(s => s.IdDocumentId == docId))
            return Result.Conflict("IdDocument.InUse", "This ID was used for a stay and cannot be deleted");

        _db.GuestIdDocuments.Remove(doc);
        await _db.SaveChangesAsync();
        return Result.Ok();
    }

    private static bool TryParseType(string value, out GovernmentIdType type) =>
        Enum.TryParse(value, true, out type) && Enum.IsDefined(type);
}