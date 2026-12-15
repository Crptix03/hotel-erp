using HotelErp.Api.Data;
using HotelErp.Api.Extensions;
using HotelErp.Api.Middleware;
using HotelErp.Api.Validation;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using Swashbuckle.AspNetCore.SwaggerUI;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddApplicationServices();
builder.Services.AddJwtAuthentication(builder.Configuration);
builder.Services.AddOpenApiWithBearer();

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(o => o.InvalidModelStateResponseFactory = ValidationResponse.Create);

builder.Services.AddCors(o => o.AddPolicy("web", p =>
    p.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

// The order matters: each middleware wraps the ones below it
app.UseMiddleware<RequestLoggingMiddleware>();      // outermost, so it sees the final status of every request
app.UseMiddleware<ExceptionHandlingMiddleware>();   // turns unexpected errors into clean JSON

if (!app.Environment.IsDevelopment())
    app.UseHttpsRedirection();

app.UseCors("web");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

if (app.Environment.IsDevelopment())
{
    // Demo data and demo users exist only while developing
    using (var scope = app.Services.CreateScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await DbSeeder.SeedAsync(db);
    }

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Hotel ERP v1");
    });

    app.MapOpenApi();
    app.MapScalarApiReference();

    // Only for the test pass: it always fails, to prove the error handler works
    app.MapGet("/api/debug/error", IResult () => throw new InvalidOperationException("Test failure"));
}

app.Run();