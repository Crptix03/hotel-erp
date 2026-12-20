using System.ComponentModel.DataAnnotations;

namespace HotelErp.Api.DTOs;

public class UserCreateRequest
{
    [Required, StringLength(100)] public string Name { get; set; } = string.Empty;
    [Required, EmailAddress, StringLength(200)] public string Email { get; set; } = string.Empty;
    [Required, StringLength(100, MinimumLength = 8)] public string Password { get; set; } = string.Empty;
    [Required] public string Role { get; set; } = string.Empty;       // Manager, FrontDesk or Housekeeping
}

public class UserUpdateRequest
{
    [Required, StringLength(100)] public string Name { get; set; } = string.Empty;
    [Required, EmailAddress, StringLength(200)] public string Email { get; set; } = string.Empty;
    [Required] public string Role { get; set; } = string.Empty;
}

// A manager sets a new password for someone else
public class ResetPasswordRequest
{
    [Required, StringLength(100, MinimumLength = 8)] public string NewPassword { get; set; } = string.Empty;
}

// Everybody changes their own password
public class ChangePasswordRequest
{
    [Required] public string CurrentPassword { get; set; } = string.Empty;
    [Required, StringLength(100, MinimumLength = 8)] public string NewPassword { get; set; } = string.Empty;
}

// The password hash is never sent out
public record UserDto(int Id, string Name, string Email, string Role, bool IsActive);
public record AssigneeDto(int Id, string Name, string Role);