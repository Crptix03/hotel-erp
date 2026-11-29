using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IRatePlanService
{
    Task<List<RatePlanDto>> GetAllAsync();
    Task<Result<RatePlanDto>> GetAsync(int id);
    Task<Result<RatePlanDto>> CreateAsync(RatePlanSaveRequest request);
    Task<Result<RatePlanDto>> UpdateAsync(int id, RatePlanSaveRequest request);
    Task<Result> DeleteAsync(int id);

    Task<Result<RateRuleDto>> AddRuleAsync(int planId, RateRuleSaveRequest request);
    Task<Result<RateRuleDto>> UpdateRuleAsync(int planId, int ruleId, RateRuleSaveRequest request);
    Task<Result> DeleteRuleAsync(int planId, int ruleId);
}