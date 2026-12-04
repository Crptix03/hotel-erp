using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace HotelErp.Api.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public ExceptionHandlingMiddleware(
        RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger, IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The caller closed the connection, so there is nobody to answer
            context.Response.StatusCode = 499;
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted) throw;

            var (status, code, message) = Describe(ex);
            _logger.LogError(ex, "Unhandled exception, answered {Status} {Code} (trace {TraceId})",
                status, code, context.TraceIdentifier);

            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(new
            {
                code,
                message,
                traceId = context.TraceIdentifier,
                detail = _env.IsDevelopment() ? ex.ToString() : null   // technical detail only while developing
            });
        }
    }

    private static (int Status, string Code, string Message) Describe(Exception ex) => ex switch
    {
        DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } =>
            (409, "Database.UniqueViolation", "A record with the same unique value already exists"),
        DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } } =>
            (409, "Database.ForeignKeyViolation", "This record is linked to other records and cannot be changed this way"),
        _ => (500, "Server.Error", "Something went wrong on the server. If it keeps happening, give the trace id to support")
    };
}