using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class UserService : IUserService
{
    private const string RoleMessage = "Unknown role. Use Manager, FrontDesk or Housekeeping";
    private const string PasswordMessage = "The password must be 8 to 100 characters and contain at least one letter and one digit";

    private readonly AppDbContext _db;

    public UserService(AppDbContext db) => _db = db;

    // ===== List =====

    public async Task<Result<PagedResult<UserDto>>> SearchAsync(UserQuery query)
    {
        var users = _db.Users.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Role))
        {
            var role = Roles.Normalize(query.Role);
            if (role is null)
                return Result<PagedResult<UserDto>>.Invalid("User.InvalidRole", RoleMessage);
            users = users.Where(u => u.Role == role);
        }

        if (query.IsActive.HasValue)
            users = users.Where(u => u.IsActive == query.IsActive.Value);

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = $"%{query.Q.Trim()}%";
            users = users.Where(u => EF.Functions.ILike(u.Name, term) || EF.Functions.ILike(u.Email, term));
        }

        var total = await users.CountAsync();
        var page = await users
            .OrderBy(u => u.Name).ThenBy(u => u.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return Result<PagedResult<UserDto>>.Ok(new PagedResult<UserDto>(
            page.Select(u => u.ToDto()).ToList(), total, query.Page, query.PageSize));
    }

    // ===== One user =====

    public async Task<Result<UserDto>> GetAsync(int id)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound("User.NotFound", "User not found");
        return Result<UserDto>.Ok(user.ToDto());
    }

    // ===== Create =====

    public async Task<Result<UserDto>> CreateAsync(UserCreateRequest request)
    {
        var role = Roles.Normalize(request.Role);
        if (role is null)
            return Invalid("User.InvalidRole", RoleMessage);

        if (!PasswordRules.IsStrong(request.Password))
            return Invalid("User.WeakPassword", PasswordMessage);

        var email = NormalizeEmail(request.Email);
        if (await _db.Users.AnyAsync(u => u.Email == email))
            return Conflict("User.DuplicateEmail", "A user with this email already exists");

        var user = new AppUser
        {
            Name = request.Name.Trim(),
            Email = email,
            Role = role,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            IsActive = true
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Result<UserDto>.Ok(user.ToDto());
    }

    // ===== Update =====

    public async Task<Result<UserDto>> UpdateAsync(int id, UserUpdateRequest request, int actorId)
    {
        var role = Roles.Normalize(request.Role);
        if (role is null)
            return Invalid("User.InvalidRole", RoleMessage);

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound("User.NotFound", "User not found");

        // A manager who could demote himself might leave the hotel without a manager
        if (id == actorId && role != user.Role)
            return Conflict("User.CannotChangeSelf", "You cannot change your own role. Ask another manager");

        var email = NormalizeEmail(request.Email);
        if (await _db.Users.AnyAsync(u => u.Email == email && u.Id != id))
            return Conflict("User.DuplicateEmail", "A user with this email already exists");

        user.Name = request.Name.Trim();
        user.Email = email;
        user.Role = role;
        await _db.SaveChangesAsync();

        return Result<UserDto>.Ok(user.ToDto());
    }

    // ===== Deactivate and activate =====

    public async Task<Result<UserDto>> SetActiveAsync(int id, bool active, int actorId)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound("User.NotFound", "User not found");

        if (id == actorId && !active)
            return Conflict("User.CannotChangeSelf", "You cannot deactivate your own account");

        if (user.IsActive == active)
            return active
                ? Conflict("User.AlreadyActive", "This user is already active")
                : Conflict("User.AlreadyInactive", "This user is already inactive");

        user.IsActive = active;
        await _db.SaveChangesAsync();

        return Result<UserDto>.Ok(user.ToDto());
    }

    // ===== Passwords =====

    public async Task<Result<UserDto>> ResetPasswordAsync(int id, ResetPasswordRequest request)
    {
        if (!PasswordRules.IsStrong(request.NewPassword))
            return Invalid("User.WeakPassword", PasswordMessage);

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound("User.NotFound", "User not found");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await _db.SaveChangesAsync();

        return Result<UserDto>.Ok(user.ToDto());
    }

    public async Task<Result<UserDto>> ChangeOwnPasswordAsync(int userId, ChangePasswordRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId && u.IsActive);
        if (user is null)
            return NotFound("User.NotFound", "User not found");

        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            return Invalid("User.WrongPassword", "The current password is not correct");

        if (!PasswordRules.IsStrong(request.NewPassword))
            return Invalid("User.WeakPassword", PasswordMessage);

        if (BCrypt.Net.BCrypt.Verify(request.NewPassword, user.PasswordHash))
            return Invalid("User.SamePassword", "The new password must be different from the current one");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await _db.SaveChangesAsync();

        return Result<UserDto>.Ok(user.ToDto());
    }

    public async Task<Result<List<AssigneeDto>>> ListAssigneesAsync()
    {
        var people = await _db.Users.AsNoTracking()
            .Where(u => u.IsActive)
            .OrderBy(u => u.Name)
            .Select(u => new AssigneeDto(u.Id, u.Name, u.Role))
            .ToListAsync();

        return Result<List<AssigneeDto>>.Ok(people);
    }

    // ===== helpers =====

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static Result<UserDto> Invalid(string code, string message) =>
        Result<UserDto>.Invalid(code, message);

    private static Result<UserDto> NotFound(string code, string message) =>
        Result<UserDto>.NotFound(code, message);

    private static Result<UserDto> Conflict(string code, string message) =>
        Result<UserDto>.Conflict(code, message);
}