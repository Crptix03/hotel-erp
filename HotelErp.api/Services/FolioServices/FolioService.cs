using System.Globalization;
using HotelErp.Api.Data;
using HotelErp.Api.DTOs;
using HotelErp.Api.Mappers;
using HotelErp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HotelErp.Api.Services;

public class FolioService : IFolioService
{
    private static readonly Error TooManyDecimals =
        new("Folio.TooManyDecimals", "Amounts can have at most 2 decimal places", 400);

    private readonly AppDbContext _db;

    public FolioService(AppDbContext db) => _db = db;

    // Charges minus payments. A positive number is what the guest still owes.
    public static decimal BalanceOf(IEnumerable<FolioLine> lines)
    {
        var all = lines.ToList();
        var charges = all.Where(l => l.Type != FolioLineType.Payment).Sum(l => l.Amount);
        var payments = all.Where(l => l.Type == FolioLineType.Payment).Sum(l => l.Amount);
        return charges - payments;
    }

    public async Task<Result<FolioDto>> GetAsync(int folioId)
    {
        var folio = await _db.Folios.AsNoTracking().WithDetails().FirstOrDefaultAsync(f => f.Id == folioId);
        if (folio is null)
            return Result<FolioDto>.NotFound("Folio.NotFound", "Folio not found");
        return Result<FolioDto>.Ok(folio.ToDto());
    }

    public async Task<Result<FolioDto>> GetByStayAsync(int stayId)
    {
        var folio = await _db.Folios.AsNoTracking().WithDetails().FirstOrDefaultAsync(f => f.StayId == stayId);
        if (folio is null)
            return Result<FolioDto>.NotFound("Folio.NotFound", "Folio not found for this stay");
        return Result<FolioDto>.Ok(folio.ToDto());
    }

    // ===== Service charge or tax =====
    public Task<Result<FolioDto>> AddChargeAsync(int folioId, ChargeRequest request, int userId) =>
        PostAsync(folioId, folio =>
        {
            if (!HasAtMostTwoDecimals(request.Amount)) return TooManyDecimals;

            var typeName = string.IsNullOrWhiteSpace(request.Type) ? nameof(FolioLineType.ServiceCharge) : request.Type;
            if (!Enum.TryParse<FolioLineType>(typeName, true, out var type) ||
                (type != FolioLineType.ServiceCharge && type != FolioLineType.Tax))
                return new Error("Folio.InvalidChargeType", "Type must be ServiceCharge or Tax", 400);

            folio.Lines.Add(new FolioLine
            {
                Type = type,
                Description = request.Description.Trim(),
                Amount = request.Amount,
                PostedAt = DateTime.UtcNow,
                PostedById = userId
            });
            return null;
        });

    // ===== Payment =====
    public Task<Result<FolioDto>> AddPaymentAsync(int folioId, PaymentRequest request, int userId) =>
        PostAsync(folioId, folio =>
        {
            if (!HasAtMostTwoDecimals(request.Amount)) return TooManyDecimals;

            if (!Enum.TryParse<PaymentMethod>(request.Method, true, out var method) || !Enum.IsDefined(method))
                return new Error("Folio.InvalidPaymentMethod",
                    "Unknown payment method. Use Cash, Card, MobileMoney or BankTransfer", 400);

            var due = BalanceOf(folio.Lines);
            if (request.Amount > due)
                return new Error("Folio.Overpayment", $"The payment is more than the amount due ({Money(due)})", 409);

            var note = string.IsNullOrWhiteSpace(request.Note) ? "" : $": {request.Note.Trim()}";
            folio.Lines.Add(new FolioLine
            {
                Type = FolioLineType.Payment,
                Description = $"Payment ({method}){note}",
                Amount = request.Amount,
                PaymentMethod = method,
                PostedAt = DateTime.UtcNow,
                PostedById = userId
            });
            return null;
        });

    // ===== Discount or correction (managers only, enforced in the controller) =====
    public Task<Result<FolioDto>> AddAdjustmentAsync(int folioId, AdjustmentRequest request, int userId) =>
        PostAsync(folioId, folio =>
        {
            if (request.Amount == 0)
                return new Error("Folio.ZeroAdjustment", "The adjustment amount cannot be zero", 400);
            if (!HasAtMostTwoDecimals(request.Amount)) return TooManyDecimals;

            if (BalanceOf(folio.Lines) + request.Amount < 0)
                return new Error("Folio.NegativeBalance",
                    "This adjustment would make the balance negative. Refunds are not supported", 409);

            folio.Lines.Add(new FolioLine
            {
                Type = FolioLineType.Adjustment,
                Description = $"Adjustment: {request.Reason.Trim()}",
                Amount = request.Amount,
                PostedAt = DateTime.UtcNow,
                PostedById = userId
            });
            return null;
        });

    // Lock the folio, check it is open, let the caller add a line, recalculate and save
    private async Task<Result<FolioDto>> PostAsync(int folioId, Func<Folio, Error?> change)
    {
        await using var tx = await _db.Database.BeginTransactionAsync();

        // One change at a time per folio, so two payments cannot both pass the "amount due" check
        await _db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(2, {folioId})");

        var folio = await _db.Folios.Include(f => f.Lines).FirstOrDefaultAsync(f => f.Id == folioId);
        if (folio is null)
            return Result<FolioDto>.NotFound("Folio.NotFound", "Folio not found");
        if (folio.Status != FolioStatus.Open)
            return Result<FolioDto>.Conflict("Folio.Closed", "This folio is closed and cannot be changed");

        var error = change(folio);
        if (error is not null)
            return Result<FolioDto>.Fail(error);

        folio.Balance = decimal.Round(BalanceOf(folio.Lines), 2);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        return await GetAsync(folioId);
    }

    private static bool HasAtMostTwoDecimals(decimal value) => decimal.Round(value, 2) == value;

    private static string Money(decimal value) => value.ToString("0.00", CultureInfo.InvariantCulture);
}