namespace HotelErp.Api.DTOs;

// /api/stays?propertyId=1&status=CheckedIn&q=101&page=1&pageSize=20
public class StayQuery : PagedQuery
{
    public int? PropertyId { get; set; }
    public string? Status { get; set; }
    public string? Q { get; set; }
}