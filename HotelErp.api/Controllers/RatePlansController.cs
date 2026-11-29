using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/rate-plans")]
[Authorize]
public class RatePlansController : ApiControllerBase
{
    private readonly IRatePlanService _ratePlans;

    public RatePlansController(IRatePlanService ratePlans) => _ratePlans = ratePlans;

    // ===== Rate plans =====

    [HttpGet]
    public async Task<ActionResult<List<RatePlanDto>>> GetAll() =>
        await _ratePlans.GetAllAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RatePlanDto>> Get(int id) =>
        ToAction(await _ratePlans.GetAsync(id));

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<RatePlanDto>> Create(RatePlanSaveRequest req) =>
        ToCreated(await _ratePlans.CreateAsync(req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<RatePlanDto>> Update(int id, RatePlanSaveRequest req) =>
        ToAction(await _ratePlans.UpdateAsync(id, req));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        ToAction(await _ratePlans.DeleteAsync(id));

    // ===== Rate rules =====

    [Authorize(Roles = "Manager")]
    [HttpPost("{planId:int}/rules")]
    public async Task<ActionResult<RateRuleDto>> AddRule(int planId, RateRuleSaveRequest req) =>
        ToAction(await _ratePlans.AddRuleAsync(planId, req));

    [Authorize(Roles = "Manager")]
    [HttpPut("{planId:int}/rules/{ruleId:int}")]
    public async Task<ActionResult<RateRuleDto>> UpdateRule(int planId, int ruleId, RateRuleSaveRequest req) =>
        ToAction(await _ratePlans.UpdateRuleAsync(planId, ruleId, req));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{planId:int}/rules/{ruleId:int}")]
    public async Task<IActionResult> DeleteRule(int planId, int ruleId) =>
        ToAction(await _ratePlans.DeleteRuleAsync(planId, ruleId));
}