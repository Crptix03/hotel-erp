using System.ComponentModel.DataAnnotations;

namespace HotelErp.Api.DTOs;

// Everything is optional: a guest who has already paid in full checks out with an empty body
public class CheckOutRequest
{
    [Range(0.01, 10000000)] public decimal? Amount { get; set; }
    public string? Method { get; set; }       // Cash, Card, MobileMoney or BankTransfer
    [StringLength(200)] public string? Note { get; set; }
}

public record FinalBillDto(int StayId, string StayStatus, FolioDto Bill, decimal AmountDue, bool CanCheckOut);

public record CheckOutResultDto(
    int StayId, string ReservationNo, string GuestName, string RoomNo,
    DateTime CheckedOutAt, string ReservationStatus, FolioDto Receipt);