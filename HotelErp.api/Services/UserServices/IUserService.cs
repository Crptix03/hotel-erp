using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IUserService
{
    Task<Result<PagedResult<UserDto>>> SearchAsync(UserQuery query);
    Task<Result<UserDto>> GetAsync(int id);
    Task<Result<UserDto>> CreateAsync(UserCreateRequest request);
    Task<Result<UserDto>> UpdateAsync(int id, UserUpdateRequest request, int actorId);
    Task<Result<UserDto>> SetActiveAsync(int id, bool active, int actorId);
    Task<Result<UserDto>> ResetPasswordAsync(int id, ResetPasswordRequest request);
    Task<Result<UserDto>> ChangeOwnPasswordAsync(int userId, ChangePasswordRequest request);
    Task<Result<List<AssigneeDto>>> ListAssigneesAsync();
}