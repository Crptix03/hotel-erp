using System.Security.Claims;
using System.Text;
using HotelErp.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace HotelErp.Api.Extensions;

public static class AuthenticationExtensions
{
    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(o =>
            {
                o.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = "HotelErp",
                    ValidateAudience = true,
                    ValidAudience = "HotelErp",
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(configuration["Jwt:Key"]!)),
                    ValidateLifetime = true
                };

                o.Events = new JwtBearerEvents
                {
                    // The token is genuine. Is the account still the same as when the token was made?
                    OnTokenValidated = async context =>
                    {
                        var idText = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                        var tokenRole = context.Principal?.FindFirstValue(ClaimTypes.Role);

                        if (!int.TryParse(idText, out var userId))
                        {
                            context.Fail("The token has no valid user");
                            return;
                        }

                        var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                        var user = await db.Users.AsNoTracking()
                            .Where(u => u.Id == userId)
                            .Select(u => new { u.IsActive, u.Role })
                            .FirstOrDefaultAsync();

                        // Deactivated, deleted, or given another role since the login: the person must log in again
                        if (user is null || !user.IsActive || user.Role != tokenRole)
                            context.Fail("The account was changed or deactivated");
                    },

                    // 401 and 403 answer in the same { code, message, traceId } shape as every other error
                    OnChallenge = async context =>
                    {
                        context.HandleResponse();   // we write the answer ourselves
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsJsonAsync(new
                        {
                            code = "Auth.Unauthorized",
                            message = context.AuthenticateFailure is null
                                ? "You must log in to use this endpoint"
                                : "Your session is no longer valid. Please log in again",
                            traceId = context.HttpContext.TraceIdentifier
                        });
                    },
                    OnForbidden = async context =>
                    {
                        context.Response.StatusCode = StatusCodes.Status403Forbidden;
                        await context.Response.WriteAsJsonAsync(new
                        {
                            code = "Auth.Forbidden",
                            message = "Your role is not allowed to do this",
                            traceId = context.HttpContext.TraceIdentifier
                        });
                    }
                };
            });

        services.AddAuthorization();
        return services;
    }
}