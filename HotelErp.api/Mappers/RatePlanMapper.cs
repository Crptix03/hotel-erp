using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Mappers;

public static class RatePlanMapper
{
    public static RateRuleDto ToDto(this RateRule r) => new(
        r.Id, r.RatePlanId, r.RuleType.ToString(), r.MinNights, r.MaxNights,
        r.AdjustmentType, r.AdjustmentValue, r.ValidFrom, r.ValidTo);

    // The plan must be loaded together with its rules
    public static RatePlanDto ToDto(this RatePlan p) => new(
        p.Id, p.Name, p.MealPlan, p.Price, p.ValidFrom, p.ValidTo,
        p.Rules.OrderBy(r => r.Id).Select(r => r.ToDto()).ToList());

    public static void ApplyTo(this RatePlanSaveRequest r, RatePlan e)
    {
        e.Name = r.Name.Trim();
        e.MealPlan = r.MealPlan.Trim();
        e.Price = r.Price;
        e.ValidFrom = r.ValidFrom;
        e.ValidTo = r.ValidTo;
    }

    // The service has already checked the rule type and adjustment type, so it passes the cleaned values
    public static void ApplyTo(this RateRuleSaveRequest r, RateRule e, RateRuleType type, string adjustmentType)
    {
        e.RuleType = type;
        e.MinNights = r.MinNights;
        e.MaxNights = r.MaxNights;
        e.AdjustmentType = adjustmentType;
        e.AdjustmentValue = r.AdjustmentValue;
        e.ValidFrom = r.ValidFrom;
        e.ValidTo = r.ValidTo;
    }
}