using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class StayService : IStayService
{
    private readonly AppDbContext _db;

    public StayService(AppDbContext db) => _db = db;

    public async Task<Result<PagedResult<StayListItemDto>>> SearchAsync(StayQuery query)
    {
        var stays = _db.Stays.AsNoTracking().AsQueryable();

        if (query.PropertyId.HasValue)
            stays = stays.Where(s => s.ReservationItem.Reservation.PropertyId == query.PropertyId.Value);

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            var known = StayStatus.Normalize(query.Status);
            if (known is null)
                return Result<PagedResult<StayListItemDto>>.Invalid("Stay.InvalidStatus",
                    "Unknown status. Use CheckedIn or CheckedOut");
            stays = stays.Where(s => s.Status == known);
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = $"%{query.Q.Trim()}%";
            stays = stays.Where(s =>
                EF.Functions.ILike(s.ReservationItem.Reservation.Guest.FullName, term) ||
                EF.Functions.ILike(s.ReservationItem.Reservation.ReservationNo, term) ||
                EF.Functions.ILike(s.ReservationItem.Room!.RoomNo, term));
        }

        var total = await stays.CountAsync();

        var items = await stays
            .OrderBy(s => s.ReservationItem.Room!.RoomNo)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(s => new StayListItemDto(
                s.Id,
                s.ReservationItem.Reservation.ReservationNo,
                s.ReservationItem.Reservation.Guest.FullName,
                s.ReservationItem.Room!.RoomNo,
                s.ReservationItem.RoomType.Name,
                s.ReservationItem.Reservation.CheckOutDate,
                s.ActualCheckIn,
                s.Status,
                s.Folio!.Balance))
            .ToListAsync();

        return Result<PagedResult<StayListItemDto>>.Ok(
            new PagedResult<StayListItemDto>(items, total, query.Page, query.PageSize));
    }

    public async Task<Result<StayDto>> GetAsync(int id)
    {
        var stay = await _db.Stays.AsNoTracking().WithDetails().FirstOrDefaultAsync(s => s.Id == id);
        if (stay is null)
            return Result<StayDto>.NotFound("Stay.NotFound", "Stay not found");
        return Result<StayDto>.Ok(stay.ToDto());
    }
}