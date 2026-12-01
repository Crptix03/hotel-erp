using HotelErp.Api.Common;
using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class RateQuoteService : IRateQuoteService
{
    private readonly AppDbContext _db;
    private readonly IRateCalculator _calculator;

    public RateQuoteService(AppDbContext db, IRateCalculator calculator)
    {
        _db = db;
        _calculator = calculator;
    }

    public async Task<Result<QuoteDto>> GetQuoteAsync(QuoteQuery query)
    {
        var dateError = StayRules.ValidateDates(query.CheckIn, query.CheckOut);
        if (dateError is not null)
            return Result<QuoteDto>.Invalid("Stay.InvalidDates", dateError);

        var roomType = await _db.RoomTypes.AsNoTracking().FirstOrDefaultAsync(r => r.Id == query.RoomTypeId);
        if (roomType is null)
            return Result<QuoteDto>.NotFound("RoomType.NotFound", "Room type not found");

        var plan = await _db.RatePlans.AsNoTracking()
            .Include(p => p.Rules)
            .FirstOrDefaultAsync(p => p.Id == query.RatePlanId);
        if (plan is null)
            return Result<QuoteDto>.NotFound("RatePlan.NotFound", "Rate plan not found");

        // the last night of the stay is the day before check-out
        if (query.CheckIn < plan.ValidFrom || query.CheckOut.AddDays(-1) > plan.ValidTo)
            return Result<QuoteDto>.Invalid("RatePlan.NotValidForDates",
                $"This rate plan is only valid from {plan.ValidFrom} to {plan.ValidTo}");

        return Result<QuoteDto>.Ok(_calculator.Calculate(roomType, plan, query.CheckIn, query.CheckOut));
    }
}