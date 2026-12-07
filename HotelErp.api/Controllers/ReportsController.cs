using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Authorize]
public class ReportsController : ApiControllerBase
{
    private readonly IReportService _reports;

    public ReportsController(IReportService reports) => _reports = reports;

    // Revenue figures: managers only
    [Authorize(Roles = "Manager")]
    [HttpGet("/api/reports/performance")]
    public async Task<ActionResult<PerformanceReportDto>> Performance([FromQuery] PerformanceQuery query) =>
        ToAction(await _reports.GetPerformanceAsync(query));

    // What the front desk needs for a day: who arrives, who leaves, how many rooms are in use
    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpGet("/api/reports/day-sheet")]
    public async Task<ActionResult<DaySheetDto>> DaySheet([FromQuery] DaySheetQuery query) =>
        ToAction(await _reports.GetDaySheetAsync(query));
}