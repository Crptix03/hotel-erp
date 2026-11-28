using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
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

    private ObjectResult ErrorResponse(Error error) =>
        StatusCode(error.Status, new { code = error.Code, message = error.Message });
}