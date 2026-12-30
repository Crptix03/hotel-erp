namespace HotelErp.Api.Models;

public class Notification
{
    public int Id { get; set; }

    // Addressed to everyone with a role, or to one person
    public string? TargetRole { get; set; }
    public int? TargetUserId { get; set; }

    public string Kind { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Detail { get; set; }
    public string LinkPath { get; set; } = string.Empty;
    public string? DedupeKey { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

// "This person has read this notification" (a role-wide notification is read separately by each person)
public class NotificationRead
{
    public int NotificationId { get; set; }
    public Notification Notification { get; set; } = null!;
    public int UserId { get; set; }
    public DateTime ReadAt { get; set; } = DateTime.UtcNow;
}