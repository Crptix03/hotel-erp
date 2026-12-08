using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Authorize]
public class GuestRequestsController : ApiControllerBase
{
    private readonly IGuestRequestService _requests;

    public GuestRequestsController(IGuestRequestService requests) => _requests = requests;

    [HttpGet("/api/guest-requests")]
    public async Task<ActionResult<PagedResult<GuestRequestDto>>> Search([FromQuery] GuestRequestQuery query) =>
        ToAction(await _requests.SearchAsync(query));

    [HttpGet("/api/guest-requests/{id:int}")]
    public async Task<ActionResult<GuestRequestDto>> Get(int id) =>
        ToAction(await _requests.GetAsync(id));

    // A request belongs to a stay: it is created from the stay
    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/stays/{stayId:int}/requests")]
    public async Task<ActionResult<GuestRequestDto>> Create(int stayId, GuestRequestCreateRequest req) =>
        ToCreated(await _requests.CreateAsync(stayId, req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/guest-requests/{id:int}/assign")]
    public async Task<ActionResult<GuestRequestDto>> Assign(int id, AssignRequest req) =>
        ToAction(await _requests.AssignAsync(id, req));

    // Housekeeping may complete requests assigned to them (the service checks that)
    [Authorize(Roles = "Manager,FrontDesk,Housekeeping")]
    [HttpPost("/api/guest-requests/{id:int}/complete")]
    public async Task<ActionResult<GuestRequestDto>> Complete(int id, CompleteRequest? req) =>
        ToAction(await _requests.CompleteAsync(id, req, CurrentUserId(), CurrentRole()));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/guest-requests/{id:int}/cancel")]
    public async Task<ActionResult<GuestRequestDto>> Cancel(int id) =>
        ToAction(await _requests.CancelAsync(id));
}