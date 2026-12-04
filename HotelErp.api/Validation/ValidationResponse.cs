using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Validation;

public static class ValidationResponse
{
    // Turns the field errors into { code, message, errors: { field: [messages] }, traceId }
    public static IActionResult Create(ActionContext context)
    {
        var errors = context.ModelState
            .Where(e => e.Value is { Errors.Count: > 0 })
            .ToDictionary(
                e => string.IsNullOrEmpty(e.Key) ? "request" : e.Key,
                e => e.Value!.Errors
                    .Select(x => string.IsNullOrWhiteSpace(x.ErrorMessage) ? "Invalid value" : x.ErrorMessage)
                    .ToArray());

        return new BadRequestObjectResult(new
        {
            code = "Validation.Failed",
            message = "One or more fields are invalid",
            errors,
            traceId = context.HttpContext.TraceIdentifier
        });
    }
}