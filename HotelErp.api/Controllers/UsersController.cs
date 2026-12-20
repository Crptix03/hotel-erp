using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Authorize]
public class UsersController : ApiControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users) => _users = users;

    // ===== Managing staff: managers only =====

    [Authorize(Roles = Roles.Manager)]
    [HttpGet("/api/users")]
    public async Task<ActionResult<PagedResult<UserDto>>> Search([FromQuery] UserQuery query) =>
        ToAction(await _users.SearchAsync(query));

    [Authorize(Roles = Roles.Manager)]
    [HttpGet("/api/users/{id:int}")]
    public async Task<ActionResult<UserDto>> Get(int id) =>
        ToAction(await _users.GetAsync(id));

    [Authorize(Roles = Roles.Manager)]
    [HttpPost("/api/users")]
    public async Task<ActionResult<UserDto>> Create(UserCreateRequest req) =>
        ToCreated(await _users.CreateAsync(req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = Roles.Manager)]
    [HttpPut("/api/users/{id:int}")]
    public async Task<ActionResult<UserDto>> Update(int id, UserUpdateRequest req) =>
        ToAction(await _users.UpdateAsync(id, req, CurrentUserId()));

    [Authorize(Roles = Roles.Manager)]
    [HttpPost("/api/users/{id:int}/deactivate")]
    public async Task<ActionResult<UserDto>> Deactivate(int id) =>
        ToAction(await _users.SetActiveAsync(id, false, CurrentUserId()));

    [Authorize(Roles = Roles.Manager)]
    [HttpPost("/api/users/{id:int}/activate")]
    public async Task<ActionResult<UserDto>> Activate(int id) =>
        ToAction(await _users.SetActiveAsync(id, true, CurrentUserId()));

    [Authorize(Roles = Roles.Manager)]
    [HttpPost("/api/users/{id:int}/reset-password")]
    public async Task<ActionResult<UserDto>> ResetPassword(int id, ResetPasswordRequest req) =>
        ToAction(await _users.ResetPasswordAsync(id, req));

    // ===== Your own account: everybody =====
    // "me" cannot be confused with {id:int}, because "me" is not a number

    [HttpGet("/api/users/me")]
    public async Task<ActionResult<UserDto>> Me() =>
        ToAction(await _users.GetAsync(CurrentUserId()));

    [HttpPost("/api/users/me/change-password")]
    public async Task<ActionResult<UserDto>> ChangeOwnPassword(ChangePasswordRequest req) =>
        ToAction(await _users.ChangeOwnPasswordAsync(CurrentUserId(), req));

    // Front desk needs the names to assign guest requests, but may not manage users
    [Authorize(Roles = Roles.Staff)]
    [HttpGet("/api/users/assignable")]
    public async Task<ActionResult<List<AssigneeDto>>> Assignable() =>
        ToAction(await _users.ListAssigneesAsync());
}