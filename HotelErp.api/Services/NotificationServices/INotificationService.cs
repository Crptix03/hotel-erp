using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface INotificationService
{
    void NotifyRole(string role, string kind, string title, string? detail, string linkPath);
    void NotifyUser(int userId, string kind, string title, string? detail, string linkPath);

    // Reading: always for the person who is logged in
    Task<Result<PagedResult<NotificationDto>>> ListAsync(NotificationQuery query, int userId, string role);
    Task<Result<UnreadCountDto>> UnreadCountAsync(int userId, string role);
    Task<Result<NotificationDto>> MarkReadAsync(int id, int userId, string role);
    Task<Result<ReadAllResultDto>> MarkAllReadAsync(int userId, string role);
    Task<bool> NotifyOnceAsync(string? role, int? userId, string key, string kind, string title, string? detail, string linkPath);
}