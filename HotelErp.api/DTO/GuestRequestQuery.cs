namespace HotelErp.Api.DTOs;

// /api/guest-requests?propertyId=1&status=Open&requestType=Laundry&priority=High&assignedToId=2&stayId=5&q=towels
public class GuestRequestQuery : PagedQuery
{
    public int? PropertyId { get; set; }
    public int? StayId { get; set; }
    public string? Status { get; set; }
    public string? RequestType { get; set; }
    public string? Priority { get; set; }
    public int? AssignedToId { get; set; }
    public string? Q { get; set; }
}