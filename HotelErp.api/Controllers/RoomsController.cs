using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/rooms")]
[Authorize]
public class RoomsController : ApiControllerBase
{
    private readonly IRoomService _rooms;

    public RoomsController(IRoomService rooms) => _rooms = rooms;

    // [FromQuery] tells ASP.NET to fill RoomQuery from the address (?propertyId=1&status=Clean)
    [HttpGet]
    public async Task<ActionResult<List<RoomDto>>> GetAll([FromQuery] RoomQuery query) =>
        ToAction(await _rooms.GetAllAsync(query));

    [HttpGet("summary")]
    public async Task<ActionResult<Dictionary<string, int>>> Summary(int? propertyId) =>
        await _rooms.GetSummaryAsync(propertyId);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RoomDto>> Get(int id) =>
        ToAction(await _rooms.GetAsync(id));

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<RoomDto>> Create(RoomSaveRequest req) =>
        ToCreated(await _rooms.CreateAsync(req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<RoomDto>> Update(int id, RoomSaveRequest req) =>
        ToAction(await _rooms.UpdateAsync(id, req));

    [Authorize(Roles = "Manager,FrontDesk,Housekeeping")]
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<RoomDto>> ChangeStatus(int id, RoomStatusRequest req) =>
    ToAction(await _rooms.ChangeStatusAsync(id, req, CurrentRole()));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        ToAction(await _rooms.DeleteAsync(id));
}