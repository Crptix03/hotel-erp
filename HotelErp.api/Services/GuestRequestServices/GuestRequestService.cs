using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class GuestRequestService : IGuestRequestService
{
    private const string TypeMessage = "Unknown request type. Use Housekeeping, Maintenance, RoomService, Laundry or Other";
    private const string PriorityMessage = "Unknown priority. Use Low, Normal, High or Urgent";

    private readonly AppDbContext _db;
    private readonly INotificationService _notifications;

    public GuestRequestService(AppDbContext db, INotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    // ===== List =====

    public async Task<Result<PagedResult<GuestRequestDto>>> SearchAsync(GuestRequestQuery query)
    {
        var requests = _db.GuestRequests.AsNoTracking().AsQueryable();

        if (query.PropertyId.HasValue)
            requests = requests.Where(r => r.Stay.ReservationItem.Reservation.PropertyId == query.PropertyId.Value);
        if (query.StayId.HasValue)
            requests = requests.Where(r => r.StayId == query.StayId.Value);
        if (query.AssignedToId.HasValue)
            requests = requests.Where(r => r.AssignedToId == query.AssignedToId.Value);

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            var status = RequestStatus.Normalize(query.Status);
            if (status is null)
                return Result<PagedResult<GuestRequestDto>>.Invalid("GuestRequest.InvalidStatus",
                    "Unknown status. Use Open, InProgress, Completed or Cancelled");
            requests = requests.Where(r => r.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(query.RequestType))
        {
            if (!TryParseType(query.RequestType, out var type))
                return Result<PagedResult<GuestRequestDto>>.Invalid("GuestRequest.InvalidType", TypeMessage);
            requests = requests.Where(r => r.RequestType == type);
        }

        if (!string.IsNullOrWhiteSpace(query.Priority))
        {
            var priority = RequestPriority.Normalize(query.Priority);
            if (priority is null)
                return Result<PagedResult<GuestRequestDto>>.Invalid("GuestRequest.InvalidPriority", PriorityMessage);
            requests = requests.Where(r => r.Priority == priority);
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = $"%{query.Q.Trim()}%";
            requests = requests.Where(r =>
                EF.Functions.ILike(r.Description, term) ||
                EF.Functions.ILike(r.Stay.ReservationItem.Reservation.Guest.FullName, term) ||
                EF.Functions.ILike(r.Stay.ReservationItem.Room!.RoomNo, term));
        }

        var total = await requests.CountAsync();

        // Open work first, urgent before high before normal, oldest first
        var page = await requests.WithDetails()
            .OrderBy(r => r.Status == RequestStatus.Open ? 0
                        : r.Status == RequestStatus.InProgress ? 1
                        : r.Status == RequestStatus.Completed ? 2 : 3)
            .ThenBy(r => r.Priority == RequestPriority.Urgent ? 0
                       : r.Priority == RequestPriority.High ? 1
                       : r.Priority == RequestPriority.Normal ? 2 : 3)
            .ThenBy(r => r.RequestedAt)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return Result<PagedResult<GuestRequestDto>>.Ok(new PagedResult<GuestRequestDto>(
            page.Select(r => r.ToDto()).ToList(), total, query.Page, query.PageSize));
    }

    // ===== One request =====

    public async Task<Result<GuestRequestDto>> GetAsync(int id)
    {
        var request = await LoadAsync(id);
        if (request is null)
            return NotFound("GuestRequest.NotFound", "Guest request not found");
        return Result<GuestRequestDto>.Ok(request.ToDto());
    }

    // ===== Create =====

    public async Task<Result<GuestRequestDto>> CreateAsync(int stayId, GuestRequestCreateRequest request)
    {
        if (!TryParseType(request.RequestType, out var type))
            return Invalid("GuestRequest.InvalidType", TypeMessage);

        var priority = string.IsNullOrWhiteSpace(request.Priority)
            ? RequestPriority.Normal
            : RequestPriority.Normalize(request.Priority);
        if (priority is null)
            return Invalid("GuestRequest.InvalidPriority", PriorityMessage);

        if (request.Charge.HasValue && !HasAtMostTwoDecimals(request.Charge.Value))
            return Invalid("Folio.TooManyDecimals", "Amounts can have at most 2 decimal places");

        var stay = await _db.Stays.AsNoTracking().FirstOrDefaultAsync(s => s.Id == stayId);
        if (stay is null)
            return NotFound("Stay.NotFound", "Stay not found");
        if (stay.Status != StayStatus.CheckedIn)
            return Conflict("GuestRequest.StayNotCheckedIn", "This guest is not checked in, so no request can be added");

        var entity = new GuestRequest
        {
            StayId = stayId,
            RequestType = type,
            Description = request.Description.Trim(),
            Priority = priority,
            Status = RequestStatus.Open,
            RequestedAt = DateTime.UtcNow,
            Charge = request.Charge
        };
        _db.GuestRequests.Add(entity);

        if (priority == RequestPriority.Urgent)
        {
            var roomNo = await _db.Stays.AsNoTracking()
                .Where(s => s.Id == stayId)
                .Select(s => s.ReservationItem.Room!.RoomNo)
                .FirstAsync();
            var title = $"Urgent request: {type}, room {roomNo}";
            _notifications.NotifyRole(Roles.FrontDesk, NotificationKind.UrgentRequest, title, entity.Description, "/requests");
            _notifications.NotifyRole(Roles.Manager, NotificationKind.UrgentRequest, title, entity.Description, "/requests");
        }

        await _db.SaveChangesAsync();

        var created = await LoadAsync(entity.Id);
        return Result<GuestRequestDto>.Ok(created!.ToDto());
    }

    // ===== Assign =====

    public async Task<Result<GuestRequestDto>> AssignAsync(int id, AssignRequest request)
    {
        var entity = await _db.GuestRequests.FirstOrDefaultAsync(r => r.Id == id);
        if (entity is null)
            return NotFound("GuestRequest.NotFound", "Guest request not found");
        if (RequestStatus.IsClosed(entity.Status))
            return Conflict("GuestRequest.Closed", $"This request is already {entity.Status}");

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == request.UserId && u.IsActive);
        if (user is null)
            return Invalid("GuestRequest.UnknownUser", "That staff member does not exist or is not active");

        var changedPerson = entity.AssignedToId != user.Id;
        entity.AssignedToId = user.Id;
        entity.Status = RequestStatus.InProgress;

        // The person who got the work is told about it
        if (changedPerson)
        {
            var roomNo = await _db.GuestRequests.AsNoTracking()
                .Where(r => r.Id == id)
                .Select(r => r.Stay.ReservationItem.Room!.RoomNo)
                .FirstAsync();
            _notifications.NotifyUser(user.Id, NotificationKind.RequestAssigned,
                $"New request: {entity.RequestType}, room {roomNo}", entity.Description, "/requests");
        }

        await _db.SaveChangesAsync();

        var updated = await LoadAsync(id);
        return Result<GuestRequestDto>.Ok(updated!.ToDto());
    }

    // ===== Complete (and put the price on the bill) =====

    public async Task<Result<GuestRequestDto>> CompleteAsync(int id, CompleteRequest? request, int userId, string role)
    {
        request ??= new CompleteRequest();

        if (request.Charge.HasValue && !HasAtMostTwoDecimals(request.Charge.Value))
            return Invalid("Folio.TooManyDecimals", "Amounts can have at most 2 decimal places");

        // We need the folio id for the lock
        var folioId = await _db.GuestRequests.AsNoTracking()
            .Where(r => r.Id == id)
            .Select(r => (int?)r.Stay.Folio!.Id)
            .FirstOrDefaultAsync();
        if (folioId is null)
            return NotFound("GuestRequest.NotFound", "Guest request not found");

        await using var tx = await _db.Database.BeginTransactionAsync();

        // The same folio lock that payments and check-out use, so the bill cannot change underneath us
        await _db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(2, {folioId.Value})");

        var entity = await _db.GuestRequests
            .Include(r => r.Stay).ThenInclude(s => s.Folio).ThenInclude(f => f!.Lines)
            .FirstAsync(r => r.Id == id);

        if (RequestStatus.IsClosed(entity.Status))
            return Conflict("GuestRequest.Closed", $"This request is already {entity.Status}");

        if (role == Roles.Housekeeping)
        {
            if (entity.AssignedToId != userId)
                return Result<GuestRequestDto>.Fail("GuestRequest.NotAssignedToYou",
                    "Housekeeping can only complete requests assigned to them", 403);
            if (request.Charge.HasValue)
                return Result<GuestRequestDto>.Fail("GuestRequest.PriceNotAllowed",
                    "Housekeeping cannot change the price of a request", 403);
        }

        // The price given now wins over the one set when the request was logged
        var charge = request.Charge ?? entity.Charge ?? 0m;
        if (charge > 0)
        {
            var folio = entity.Stay.Folio!;
            if (entity.Stay.Status != StayStatus.CheckedIn || folio.Status != FolioStatus.Open)
                return Conflict("GuestRequest.FolioClosed",
                    "The guest's bill is closed, so a charge cannot be added. Complete the request without a charge");

            folio.Lines.Add(new FolioLine
            {
                Type = FolioLineType.ServiceCharge,
                Description = $"{entity.RequestType}: {entity.Description}",
                Amount = charge,
                PostedAt = DateTime.UtcNow,
                PostedById = userId
            });
            folio.Balance = decimal.Round(FolioService.BalanceOf(folio.Lines), 2);
        }

        entity.Charge = request.Charge ?? entity.Charge;
        entity.Status = RequestStatus.Completed;
        entity.CompletedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var done = await LoadAsync(id);
        return Result<GuestRequestDto>.Ok(done!.ToDto());
    }

    // ===== Cancel =====

    public async Task<Result<GuestRequestDto>> CancelAsync(int id)
    {
        var entity = await _db.GuestRequests.FirstOrDefaultAsync(r => r.Id == id);
        if (entity is null)
            return NotFound("GuestRequest.NotFound", "Guest request not found");
        if (RequestStatus.IsClosed(entity.Status))
            return Conflict("GuestRequest.Closed", $"This request is already {entity.Status}");

        entity.Status = RequestStatus.Cancelled;
        await _db.SaveChangesAsync();

        var cancelled = await LoadAsync(id);
        return Result<GuestRequestDto>.Ok(cancelled!.ToDto());
    }

    // ===== helpers =====

    private Task<GuestRequest?> LoadAsync(int id) =>
        _db.GuestRequests.AsNoTracking().WithDetails().FirstOrDefaultAsync(r => r.Id == id);

    private static bool TryParseType(string value, out RequestType type) =>
        Enum.TryParse(value, true, out type) && Enum.IsDefined(type);

    private static bool HasAtMostTwoDecimals(decimal value) => decimal.Round(value, 2) == value;

    private static Result<GuestRequestDto> Invalid(string code, string message) =>
        Result<GuestRequestDto>.Invalid(code, message);

    private static Result<GuestRequestDto> NotFound(string code, string message) =>
        Result<GuestRequestDto>.NotFound(code, message);

    private static Result<GuestRequestDto> Conflict(string code, string message) =>
        Result<GuestRequestDto>.Conflict(code, message);
}