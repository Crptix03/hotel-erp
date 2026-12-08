using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly ITokenService _tokens;

    public AuthService(AppDbContext db, ITokenService tokens)
    {
        _db = db;
        _tokens = tokens;
    }

    public async Task<Result<LoginResponse>> LoginAsync(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email && u.IsActive);

        // Same message for an unknown email and a wrong password, so nobody can probe which emails exist
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Result<LoginResponse>.Fail("Auth.InvalidCredentials", "Invalid email or password", 401);

        return Result<LoginResponse>.Ok(new LoginResponse(_tokens.CreateToken(user), user.Name, user.Role));
    }
}