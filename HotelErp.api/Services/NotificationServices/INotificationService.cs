using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface INotificationService
{
    // Writing: these only ADD to the database context. The caller's SaveChangesAsync stores
    // the notification together with the change that caused it.
    void NotifyRole(string role, string kind, string title, string? detail, string linkPath);
    void NotifyUser(int userId, string kind, string title, string? detail, string linkPath);

    // Reading: always for the person who is logged in
    Task<Result<PagedResult<NotificationDto>>> ListAsync(NotificationQuery query, int userId, string role);
    Task<Result<UnreadCountDto>> UnreadCountAsync(int userId, string role);
    Task<Result<NotificationDto>> MarkReadAsync(int id, int userId, string role);
    Task<Result<ReadAllResultDto>> MarkAllReadAsync(int userId, string role);
}