using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/availability")]
[Authorize(Roles = "Manager,FrontDesk")]
public class AvailabilityController : ApiControllerBase
{
    private readonly IAvailabilityService _availability;

    public AvailabilityController(IAvailabilityService availability) => _availability = availability;

    [HttpGet]
    public async Task<ActionResult<AvailabilityDto>> Search([FromQuery] AvailabilityQuery query) =>
        ToAction(await _availability.SearchAsync(query));

    // The individual free rooms of one type
    [HttpGet("rooms")]
    public async Task<ActionResult<List<FreeRoomDto>>> FreeRooms([FromQuery] FreeRoomsQuery query) =>
        ToAction(await _availability.GetFreeRoomsAsync(query));
}