using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    // The id of the logged-in user, read from the login token
    protected int CurrentUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    // The role of the logged-in user, read from the login token
    protected string CurrentRole() => User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    protected ActionResult<T> ToAction<T>(Result<T> result)
    {
        if (!result.IsSuccess) return ErrorResponse(result.Error!);
        return result.Value!;
    }

    protected IActionResult ToAction(Result result)
    {
        if (!result.IsSuccess) return ErrorResponse(result.Error!);
        return NoContent();
    }

    // For POST endpoints that create something: answers 201 and a link to the new item
    protected ActionResult<T> ToCreated<T>(Result<T> result, string getActionName, Func<T, object> routeValues)
    {
        if (!result.IsSuccess) return ErrorResponse(result.Error!);
        return CreatedAtAction(getActionName, routeValues(result.Value!), result.Value);
    }

    private ObjectResult ErrorResponse(Error error) =>
        StatusCode(error.Status, new { code = error.Code, message = error.Message });
}