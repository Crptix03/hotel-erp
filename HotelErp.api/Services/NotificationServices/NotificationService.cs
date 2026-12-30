using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class NotificationService : INotificationService
{
    private const int KeepDays = 30;

    private readonly AppDbContext _db;

    public NotificationService(AppDbContext db) => _db = db;

    // ===== Writing =====

    public void NotifyRole(string role, string kind, string title, string? detail, string linkPath) =>
        _db.Notifications.Add(new Notification
        {
            TargetRole = role,
            Kind = kind,
            Title = title,
            Detail = detail,
            LinkPath = linkPath
        });

    public void NotifyUser(int userId, string kind, string title, string? detail, string linkPath) =>
        _db.Notifications.Add(new Notification
        {
            TargetUserId = userId,
            Kind = kind,
            Title = title,
            Detail = detail,
            LinkPath = linkPath
        });

    // ===== Reading =====

    // What this person may see: addressed to them or to their role, from the last 30 days
    private IQueryable<Notification> Mine(int userId, string role)
    {
        var since = DateTime.UtcNow.AddDays(-KeepDays);
        return _db.Notifications.AsNoTracking()
            .Where(n => n.CreatedAt >= since
                     && (n.TargetUserId == userId || (n.TargetRole != null && n.TargetRole == role)));
    }

    public async Task<Result<PagedResult<NotificationDto>>> ListAsync(NotificationQuery query, int userId, string role)
    {
        var mine = Mine(userId, role);

        if (query.UnreadOnly == true)
            mine = mine.Where(n => !_db.NotificationReads.Any(r => r.NotificationId == n.Id && r.UserId == userId));

        var total = await mine.CountAsync();
        var page = await mine
            .OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(n => new NotificationDto(
                n.Id, n.Kind, n.Title, n.Detail, n.LinkPath, n.CreatedAt,
                _db.NotificationReads.Any(r => r.NotificationId == n.Id && r.UserId == userId)))
            .ToListAsync();

        return Result<PagedResult<NotificationDto>>.Ok(
            new PagedResult<NotificationDto>(page, total, query.Page, query.PageSize));
    }

    public async Task<Result<UnreadCountDto>> UnreadCountAsync(int userId, string role)
    {
        var count = await Mine(userId, role)
            .CountAsync(n => !_db.NotificationReads.Any(r => r.NotificationId == n.Id && r.UserId == userId));
        return Result<UnreadCountDto>.Ok(new UnreadCountDto(count));
    }

    public async Task<Result<NotificationDto>> MarkReadAsync(int id, int userId, string role)
    {
        // A notification that is not addressed to this person does not exist for them
        var n = await Mine(userId, role).FirstOrDefaultAsync(x => x.Id == id);
        if (n is null)
            return Result<NotificationDto>.NotFound("Notification.NotFound", "Notification not found");

        var alreadyRead = await _db.NotificationReads.AnyAsync(r => r.NotificationId == id && r.UserId == userId);
        if (!alreadyRead)
        {
            _db.NotificationReads.Add(new NotificationRead { NotificationId = id, UserId = userId });
            await _db.SaveChangesAsync();
        }

        return Result<NotificationDto>.Ok(
            new NotificationDto(n.Id, n.Kind, n.Title, n.Detail, n.LinkPath, n.CreatedAt, true));
    }

    public async Task<Result<ReadAllResultDto>> MarkAllReadAsync(int userId, string role)
    {
        var unreadIds = await Mine(userId, role)
            .Where(n => !_db.NotificationReads.Any(r => r.NotificationId == n.Id && r.UserId == userId))
            .Select(n => n.Id)
            .ToListAsync();

        _db.NotificationReads.AddRange(unreadIds.Select(id => new NotificationRead { NotificationId = id, UserId = userId }));
        await _db.SaveChangesAsync();

        return Result<ReadAllResultDto>.Ok(new ReadAllResultDto(unreadIds.Count));
    }

    public async Task<bool> NotifyOnceAsync(
    string? role, int? userId, string key, string kind, string title, string? detail, string linkPath)
    {
        // Already added in this same run, or stored by an earlier one
        if (_db.Notifications.Local.Any(n => n.DedupeKey == key)) return false;
        if (await _db.Notifications.AnyAsync(n => n.DedupeKey == key)) return false;

        _db.Notifications.Add(new Notification
        {
            TargetRole = role,
            TargetUserId = userId,
            DedupeKey = key,
            Kind = kind,
            Title = title,
            Detail = detail,
            LinkPath = linkPath
        });
        return true;
    }
}