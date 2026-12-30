using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

// Every role has a bell, so any logged-in person may use these. Each sees only their own.
[Authorize]
public class NotificationsController : ApiControllerBase
{
    private readonly INotificationService _notifications;
    private readonly IAlertService _alerts;

    public NotificationsController(INotificationService notifications, IAlertService alerts)
    { 
        _notifications = notifications;
        _alerts = alerts;
    }

    [HttpGet("/api/notifications")]
    public async Task<ActionResult<PagedResult<NotificationDto>>> List([FromQuery] NotificationQuery query) =>
        ToAction(await _notifications.ListAsync(query, CurrentUserId(), CurrentRole()));

    // The bell asks for this number every 30 seconds
    [HttpGet("/api/notifications/unread-count")]
    public async Task<ActionResult<UnreadCountDto>> UnreadCount() =>
        ToAction(await _notifications.UnreadCountAsync(CurrentUserId(), CurrentRole()));

    [HttpPost("/api/notifications/{id:int}/read")]
    public async Task<ActionResult<NotificationDto>> MarkRead(int id) =>
        ToAction(await _notifications.MarkReadAsync(id, CurrentUserId(), CurrentRole()));

    [HttpPost("/api/notifications/read-all")]
    public async Task<ActionResult<ReadAllResultDto>> MarkAllRead() =>
        ToAction(await _notifications.MarkAllReadAsync(CurrentUserId(), CurrentRole()));

    // The same check the background worker runs. "date" previews another day, for example ?date=2026-12-30.
    [Authorize(Roles = Roles.Manager)]
    [HttpPost("/api/notifications/run-checks")]
    public async Task<ActionResult<AlertRunDto>> RunChecks([FromQuery] DateOnly? date) =>
        ToAction(await _alerts.RunAsync(date));
}