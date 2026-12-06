using System.ComponentModel.DataAnnotations;

namespace HotelErp.Api.DTOs;

public class GuestRequestCreateRequest
{
    [Required] public string RequestType { get; set; } = string.Empty;   // Housekeeping, Maintenance, RoomService, Laundry or Other
    [Required, StringLength(300)] public string Description { get; set; } = string.Empty;
    public string? Priority { get; set; }                                // Low, Normal (the default), High or Urgent
    [Range(0, 10000000)] public decimal? Charge { get; set; }            // the price, if the request has one
}

public class AssignRequest
{
    [Range(1, int.MaxValue)] public int UserId { get; set; }
}

// Everything is optional: with no charge, the price set when the request was logged (if any) is used
public class CompleteRequest
{
    [Range(0, 10000000)] public decimal? Charge { get; set; }
}

public record GuestRequestDto(
    int Id, int StayId, string ReservationNo, string GuestName, string RoomNo,
    string RequestType, string Description, string Priority, string Status,
    DateTime RequestedAt, DateTime? CompletedAt, int? AssignedToId, string? AssignedToName,
    decimal? Charge, bool ChargePosted);