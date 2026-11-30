namespace HotelErp.Api.DTOs;

// /api/guests?q=abebe&page=1&pageSize=20
public class GuestQuery : PagedQuery
{
    public string? Q { get; set; }
}