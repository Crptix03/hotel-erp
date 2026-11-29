using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class RatePlanService : IRatePlanService
{
    private readonly AppDbContext _db;

    public RatePlanService(AppDbContext db) => _db = db;

    // ===== Rate plans =====

    public async Task<List<RatePlanDto>> GetAllAsync()
    {
        var plans = await _db.RatePlans.AsNoTracking()
            .Include(p => p.Rules)
            .OrderBy(p => p.Name)
            .ToListAsync();
        return plans.Select(p => p.ToDto()).ToList();
    }

    public async Task<Result<RatePlanDto>> GetAsync(int id)
    {
        var plan = await _db.RatePlans.AsNoTracking()
            .Include(p => p.Rules)
            .FirstOrDefaultAsync(p => p.Id == id);
        if (plan is null)
            return Result<RatePlanDto>.NotFound("RatePlan.NotFound", "Rate plan not found");
        return Result<RatePlanDto>.Ok(plan.ToDto());
    }

    public async Task<Result<RatePlanDto>> CreateAsync(RatePlanSaveRequest request)
    {
        var error = await ValidatePlanAsync(request, 0);
        if (error is not null) return Result<RatePlanDto>.Fail(error);

        var entity = new RatePlan();
        request.ApplyTo(entity);
        _db.RatePlans.Add(entity);
        await _db.SaveChangesAsync();
        return Result<RatePlanDto>.Ok(entity.ToDto());
    }

    public async Task<Result<RatePlanDto>> UpdateAsync(int id, RatePlanSaveRequest request)
    {
        var entity = await _db.RatePlans.Include(p => p.Rules).FirstOrDefaultAsync(p => p.Id == id);
        if (entity is null)
            return Result<RatePlanDto>.NotFound("RatePlan.NotFound", "Rate plan not found");

        var error = await ValidatePlanAsync(request, id);
        if (error is not null) return Result<RatePlanDto>.Fail(error);

        request.ApplyTo(entity);
        await _db.SaveChangesAsync();
        return Result<RatePlanDto>.Ok(entity.ToDto());
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var entity = await _db.RatePlans.FindAsync(id);
        if (entity is null)
            return Result.NotFound("RatePlan.NotFound", "Rate plan not found");

        if (await _db.ReservationItems.AnyAsync(i => i.RatePlanId == id))
            return Result.Conflict("RatePlan.InUse", "This rate plan is used by reservations and cannot be deleted");

        _db.RatePlans.Remove(entity);   // its rules are deleted with it
        await _db.SaveChangesAsync();
        return Result.Ok();
    }

    // ===== Rate rules (they belong to one plan) =====

    public async Task<Result<RateRuleDto>> AddRuleAsync(int planId, RateRuleSaveRequest request)
    {
        if (!await _db.RatePlans.AnyAsync(p => p.Id == planId))
            return Result<RateRuleDto>.NotFound("RatePlan.NotFound", "Rate plan not found");

        var error = ValidateRule(request, out var type, out var adjustmentType);
        if (error is not null) return Result<RateRuleDto>.Fail(error);

        var rule = new RateRule { RatePlanId = planId };
        request.ApplyTo(rule, type, adjustmentType);
        _db.RateRules.Add(rule);
        await _db.SaveChangesAsync();
        return Result<RateRuleDto>.Ok(rule.ToDto());
    }

    public async Task<Result<RateRuleDto>> UpdateRuleAsync(int planId, int ruleId, RateRuleSaveRequest request)
    {
        var rule = await _db.RateRules.FirstOrDefaultAsync(r => r.Id == ruleId && r.RatePlanId == planId);
        if (rule is null)
            return Result<RateRuleDto>.NotFound("RateRule.NotFound", "Rate rule not found");

        var error = ValidateRule(request, out var type, out var adjustmentType);
        if (error is not null) return Result<RateRuleDto>.Fail(error);

        request.ApplyTo(rule, type, adjustmentType);
        await _db.SaveChangesAsync();
        return Result<RateRuleDto>.Ok(rule.ToDto());
    }

    public async Task<Result> DeleteRuleAsync(int planId, int ruleId)
    {
        var rule = await _db.RateRules.FirstOrDefaultAsync(r => r.Id == ruleId && r.RatePlanId == planId);
        if (rule is null)
            return Result.NotFound("RateRule.NotFound", "Rate rule not found");

        _db.RateRules.Remove(rule);
        await _db.SaveChangesAsync();
        return Result.Ok();
    }

    // ===== helpers =====

    private async Task<Error?> ValidatePlanAsync(RatePlanSaveRequest r, int id)
    {
        if (r.ValidFrom == default || r.ValidTo == default)
            return new Error("RatePlan.DatesRequired", "Valid from and valid to dates are required", 400);

        if (r.ValidFrom > r.ValidTo)
            return new Error("RatePlan.InvalidDates", "Valid from must be before valid to", 400);

        var name = r.Name.Trim();
        if (await _db.RatePlans.AnyAsync(p => p.Name == name && p.Id != id))
            return new Error("RatePlan.DuplicateName", "A rate plan with this name already exists", 409);

        return null;
    }

    // Returns the first problem found, or null. Also hands back the cleaned-up rule type and adjustment type.
    private static Error? ValidateRule(RateRuleSaveRequest r, out RateRuleType type, out string adjustmentType)
    {
        adjustmentType = "";

        if (!Enum.TryParse(r.RuleType, true, out type) || !Enum.IsDefined(type))
            return new Error("RateRule.InvalidType", "Unknown rule type. Use LengthOfStay, Weekend or Seasonal", 400);

        if (r.AdjustmentType.Equals("Percent", StringComparison.OrdinalIgnoreCase)) adjustmentType = "Percent";
        else if (r.AdjustmentType.Equals("Fixed", StringComparison.OrdinalIgnoreCase)) adjustmentType = "Fixed";
        else return new Error("RateRule.InvalidAdjustmentType", "Adjustment type must be Percent or Fixed", 400);

        if (adjustmentType == "Percent" && (r.AdjustmentValue < -100 || r.AdjustmentValue > 1000))
            return new Error("RateRule.InvalidPercent", "A percent adjustment must be between -100 and 1000", 400);

        if (r.MaxNights.HasValue && r.MaxNights.Value < r.MinNights)
            return new Error("RateRule.InvalidNights", "Max nights cannot be less than min nights", 400);

        if (r.ValidFrom.HasValue && r.ValidTo.HasValue && r.ValidFrom.Value > r.ValidTo.Value)
            return new Error("RateRule.InvalidDates", "Valid from must be before valid to", 400);

        if (type == RateRuleType.Seasonal && (!r.ValidFrom.HasValue || !r.ValidTo.HasValue))
            return new Error("RateRule.SeasonalNeedsDates", "A seasonal rule needs both valid from and valid to dates", 400);

        return null;
    }
}