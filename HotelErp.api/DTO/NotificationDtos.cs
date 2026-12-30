namespace HotelErp.Api.DTOs;

public record NotificationDto(int Id, string Kind, string Title, string? Detail, string LinkPath, DateTime CreatedAt, bool IsRead);

public record UnreadCountDto(int Count);

public record ReadAllResultDto(int Updated);

public class NotificationQuery : PagedQuery
{
    public bool? UnreadOnly { get; set; }
}

public record AlertRunDto(int Created);