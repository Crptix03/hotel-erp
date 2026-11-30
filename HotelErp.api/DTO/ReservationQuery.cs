namespace HotelErp.Api.DTOs;

// /api/reservations?propertyId=1&status=Confirmed&q=RES-2026&arrivingFrom=2027-03-01&arrivingTo=2027-03-31&page=1&pageSize=20
public class ReservationQuery : PagedQuery
{
    public int? PropertyId { get; set; }
    public int? GuestId { get; set; }
    public string? Status { get; set; }
    public string? Q { get; set; }
    public DateOnly? ArrivingFrom { get; set; }
    public DateOnly? ArrivingTo { get; set; }
}