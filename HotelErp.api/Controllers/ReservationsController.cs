using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/reservations")]
[Authorize(Roles = "Manager,FrontDesk")]
public class ReservationsController : ApiControllerBase
{
    private readonly IReservationService _reservations;

    public ReservationsController(IReservationService reservations) => _reservations = reservations;

    [HttpGet]
    public async Task<ActionResult<PagedResult<ReservationListItemDto>>> Search([FromQuery] ReservationQuery query) =>
        ToAction(await _reservations.SearchAsync(query));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ReservationDto>> Get(int id) =>
        ToAction(await _reservations.GetAsync(id));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost]
    public async Task<ActionResult<ReservationDto>> Create(ReservationCreateRequest req) =>
        ToCreated(await _reservations.CreateAsync(req, CurrentUserId()), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<ReservationDto>> Cancel(int id) =>
        ToAction(await _reservations.CancelAsync(id));
}