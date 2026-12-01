using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Authorize]
public class StaysController : ApiControllerBase
{
    private readonly ICheckInService _checkIn;
    private readonly IStayService _stays;

    public StaysController(ICheckInService checkIn, IStayService stays)
    {
        _checkIn = checkIn;
        _stays = stays;
    }

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/reservations/{reservationId:int}/check-in")]
    public async Task<ActionResult<CheckInResultDto>> CheckIn(int reservationId, CheckInRequest req) =>
        ToAction(await _checkIn.CheckInAsync(reservationId, req, CurrentUserId()));

    // Who is in the hotel? Example: /api/stays?propertyId=1&status=CheckedIn
    [HttpGet("/api/stays")]
    public async Task<ActionResult<PagedResult<StayListItemDto>>> Search([FromQuery] StayQuery query) =>
        ToAction(await _stays.SearchAsync(query));

    [HttpGet("/api/stays/{id:int}")]
    public async Task<ActionResult<StayDto>> Get(int id) =>
        ToAction(await _stays.GetAsync(id));
}