using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/room-types")]
[Authorize]   // every endpoint here needs a logged-in user
public class RoomTypesController : ApiControllerBase
{
    private readonly IRoomTypeService _roomTypes;

    public RoomTypesController(IRoomTypeService roomTypes) => _roomTypes = roomTypes;

    [HttpGet]
    public async Task<ActionResult<List<RoomTypeDto>>> GetAll() =>
        await _roomTypes.GetAllAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RoomTypeDto>> Get(int id) =>
        ToAction(await _roomTypes.GetAsync(id));

    [Authorize(Roles = "Manager")]   // only managers can add
    [HttpPost]
    public async Task<ActionResult<RoomTypeDto>> Create(RoomTypeSaveRequest req) =>
        ToCreated(await _roomTypes.CreateAsync(req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<RoomTypeDto>> Update(int id, RoomTypeSaveRequest req) =>
        ToAction(await _roomTypes.UpdateAsync(id, req));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        ToAction(await _roomTypes.DeleteAsync(id));
}