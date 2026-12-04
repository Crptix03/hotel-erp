using System.Diagnostics;
using System.Security.Claims;

namespace HotelErp.Api.Middleware;

public class RequestLoggingMiddleware
{
    private static readonly string[] SkippedPrefixes = { "/openapi", "/scalar" };

    private readonly RequestDelegate _next;
    private readonly ILogger<RequestLoggingMiddleware> _logger;

    public RequestLoggingMiddleware(RequestDelegate next, ILogger<RequestLoggingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path.Value ?? "";
        if (SkippedPrefixes.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
        {
            await _next(context);
            return;
        }

        // Every answer carries the trace id, so a problem report can be matched to the log line
        context.Response.OnStarting(() =>
        {
            context.Response.Headers["X-Trace-Id"] = context.TraceIdentifier;
            return Task.CompletedTask;
        });

        var stopwatch = Stopwatch.StartNew();
        try
        {
            await _next(context);
        }
        finally
        {
            stopwatch.Stop();
            var userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "anonymous";
            var status = context.Response.StatusCode;
            var level = status >= 500 ? LogLevel.Error : status >= 400 ? LogLevel.Warning : LogLevel.Information;

            _logger.Log(level, "{Method} {Path}{Query} answered {Status} in {Elapsed} ms (user {UserId}, trace {TraceId})",
                context.Request.Method, path, context.Request.QueryString, status,
                stopwatch.ElapsedMilliseconds, userId, context.TraceIdentifier);
        }
    }
}