using System.Globalization;
using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class CheckOutService : ICheckOutService
{
    private readonly AppDbContext _db;

    public CheckOutService(AppDbContext db) => _db = db;

    // ===== requestCheckOut / calculateFinalBill =====

    public async Task<Result<FinalBillDto>> GetFinalBillAsync(int stayId)
    {
        var stayStatus = await _db.Stays.AsNoTracking()
            .Where(s => s.Id == stayId)
            .Select(s => s.Status)
            .FirstOrDefaultAsync();
        if (stayStatus is null)
            return Result<FinalBillDto>.NotFound("Stay.NotFound", "Stay not found");

        var folio = await _db.Folios.AsNoTracking().WithDetails().FirstOrDefaultAsync(f => f.StayId == stayId);
        if (folio is null)
            return Result<FinalBillDto>.NotFound("Folio.NotFound", "Folio not found for this stay");

        var bill = folio.ToDto();
        return Result<FinalBillDto>.Ok(new FinalBillDto(
            stayId, stayStatus, bill, bill.Balance, stayStatus == StayStatus.CheckedIn));
    }

    // ===== submitPayment / settleFolio =====

    public async Task<Result<CheckOutResultDto>> CheckOutAsync(int stayId, CheckOutRequest? request, int userId)
    {
        request ??= new CheckOutRequest();

        // 1. Checks that need no database
        PaymentMethod? method = null;
        if (request.Amount.HasValue)
        {
            if (decimal.Round(request.Amount.Value, 2) != request.Amount.Value)
                return Invalid("Folio.TooManyDecimals", "Amounts can have at most 2 decimal places");

            if (string.IsNullOrWhiteSpace(request.Method))
                return Invalid("CheckOut.PaymentMethodRequired",
                    "Say how the guest pays: Cash, Card, MobileMoney or BankTransfer");

            if (!Enum.TryParse<PaymentMethod>(request.Method, true, out var parsed) || !Enum.IsDefined(parsed))
                return Invalid("Folio.InvalidPaymentMethod",
                    "Unknown payment method. Use Cash, Card, MobileMoney or BankTransfer");

            method = parsed;
        }

        // 2. Which hotel and which folio? We need them for the locks
        var info = await _db.Stays.AsNoTracking()
            .Where(s => s.Id == stayId)
            .Select(s => new { PropertyId = s.ReservationItem.Reservation.PropertyId, FolioId = s.Folio!.Id })
            .FirstOrDefaultAsync();
        if (info is null)
            return NotFound("Stay.NotFound", "Stay not found");

        await using var tx = await _db.Database.BeginTransactionAsync();

        // One check-in or check-out at a time per hotel, and one change at a time per folio
        await _db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({(long)info.PropertyId})");
        await _db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(2, {info.FolioId})");

        // 3. Read everything AFTER the locks, so we see what the previous request left behind
        var stay = await _db.Stays
            .Include(s => s.Folio).ThenInclude(f => f!.Lines)
            .Include(s => s.ReservationItem).ThenInclude(i => i.Reservation)
            .Include(s => s.ReservationItem).ThenInclude(i => i.Room)
            .FirstAsync(s => s.Id == stayId);

        if (stay.Status != StayStatus.CheckedIn)
            return Conflict("CheckOut.NotCheckedIn", "This guest has already checked out");

        var folio = stay.Folio!;
        if (folio.Status != FolioStatus.Open)
            return Conflict("Folio.Closed", "This folio is closed and cannot be changed");

        // 4. Does the payment settle the balance exactly?
        var due = FolioService.BalanceOf(folio.Lines);
        var paying = request.Amount ?? 0m;

        if (paying > due)
            return Conflict("Folio.Overpayment", $"The payment is more than the amount due ({Money(due)})");
        if (paying < due)
            return Conflict("CheckOut.BalanceDue", $"The balance is not fully paid. Still due: {Money(due - paying)}");

        // 5. addPayment, closeStay, updateRoomStatus(DIRTY), closeFolio
        var now = DateTime.UtcNow;

        if (paying > 0)
        {
            var note = string.IsNullOrWhiteSpace(request.Note) ? "" : $": {request.Note.Trim()}";
            folio.Lines.Add(new FolioLine
            {
                Type = FolioLineType.Payment,
                Description = $"Payment ({method}) at check-out{note}",
                Amount = paying,
                PaymentMethod = method,
                PostedAt = now,
                PostedById = userId
            });
        }

        folio.Balance = 0;
        folio.Status = FolioStatus.Closed;

        stay.Status = StayStatus.CheckedOut;
        stay.ActualCheckOut = now;

        var item = stay.ReservationItem;
        item.Room!.Status = RoomStatus.Dirty;      // housekeeping must clean it before the next guest

        // The whole reservation is finished only when its last room has left
        var reservation = item.Reservation;
        var othersStillIn = await _db.Stays.AnyAsync(s =>
            s.ReservationItem.ReservationId == reservation.Id
            && s.Id != stay.Id
            && s.Status == StayStatus.CheckedIn);

        // The guest has left, so requests that are still open can no longer be done (and are not charged)
        if (!othersStillIn)
            reservation.Status = ReservationStatus.CheckedOut;

        // The guest has left, so requests that are still open can no longer be done (and are not charged)
        var openRequests = await _db.GuestRequests
            .Where(r => r.StayId == stay.Id
                     && (r.Status == RequestStatus.Open || r.Status == RequestStatus.InProgress))
            .ToListAsync();
        foreach (var openRequest in openRequests)
            openRequest.Status = RequestStatus.Cancelled;

        // 6. save() and commit()
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var receipt = (await _db.Folios.AsNoTracking().WithDetails().FirstAsync(f => f.Id == folio.Id)).ToDto();

        return Result<CheckOutResultDto>.Ok(new CheckOutResultDto(
            stay.Id, receipt.ReservationNo, receipt.GuestName, receipt.RoomNo,
            now, reservation.Status, receipt));
    }

    private static string Money(decimal value) => value.ToString("0.00", CultureInfo.InvariantCulture);

    private static Result<CheckOutResultDto> Invalid(string code, string message) =>
        Result<CheckOutResultDto>.Invalid(code, message);

    private static Result<CheckOutResultDto> NotFound(string code, string message) =>
        Result<CheckOutResultDto>.NotFound(code, message);

    private static Result<CheckOutResultDto> Conflict(string code, string message) =>
        Result<CheckOutResultDto>.Conflict(code, message);
}