namespace HotelErp.Api.DTOs;

public record NotificationDto(int Id, string Kind, string Title, string? Detail, string LinkPath, DateTime CreatedAt, bool IsRead);

public record UnreadCountDto(int Count);

public record ReadAllResultDto(int Updated);

// /api/notifications?unreadOnly=true&page=1&pageSize=20
public class NotificationQuery : PagedQuery
{
    public bool? UnreadOnly { get; set; }
}