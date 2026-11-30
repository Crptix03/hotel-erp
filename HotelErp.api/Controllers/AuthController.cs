using System.Security.Claims;
using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/auth")]
public class AuthController : ApiControllerBase
{
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth) => _auth = auth;

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest req) =>
        ToAction(await _auth.LoginAsync(req));

    // Who am I? Reads the answer straight from the login token
    [Authorize]
    [HttpGet("me")]
    public ActionResult<CurrentUserDto> Me() =>
        new CurrentUserDto(User.Identity?.Name, User.FindFirst(ClaimTypes.Role)?.Value);
}