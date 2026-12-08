using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Authorize(Roles = "Manager,FrontDesk")]
public class StaysController : ApiControllerBase
{
    private readonly ICheckInService _checkIn;
    private readonly ICheckOutService _checkOut;
    private readonly IStayService _stays;

    public StaysController(ICheckInService checkIn, ICheckOutService checkOut, IStayService stays)
    {
        _checkIn = checkIn;
        _checkOut = checkOut;
        _stays = stays;
    }

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/reservations/{reservationId:int}/check-in")]
    public async Task<ActionResult<CheckInResultDto>> CheckIn(int reservationId, CheckInRequest req) =>
        ToAction(await _checkIn.CheckInAsync(reservationId, req, CurrentUserId()));

    // The bill and the amount due, before the guest pays
    [HttpGet("/api/stays/{stayId:int}/final-bill")]
    public async Task<ActionResult<FinalBillDto>> FinalBill(int stayId) =>
        ToAction(await _checkOut.GetFinalBillAsync(stayId));

    // The body is optional: a guest who has already paid in full checks out with nothing to send
    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/stays/{stayId:int}/check-out")]
    public async Task<ActionResult<CheckOutResultDto>> CheckOut(int stayId, CheckOutRequest? req) =>
        ToAction(await _checkOut.CheckOutAsync(stayId, req, CurrentUserId()));

    // Who is in the hotel? Example: /api/stays?propertyId=1&status=CheckedIn
    [HttpGet("/api/stays")]
    public async Task<ActionResult<PagedResult<StayListItemDto>>> Search([FromQuery] StayQuery query) =>
        ToAction(await _stays.SearchAsync(query));

    [HttpGet("/api/stays/{id:int}")]
    public async Task<ActionResult<StayDto>> Get(int id) =>
        ToAction(await _stays.GetAsync(id));
}