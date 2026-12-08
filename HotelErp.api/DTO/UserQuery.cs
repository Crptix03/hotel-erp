namespace HotelErp.Api.DTOs;

public class UserQuery : PagedQuery
{
    public string? Role { get; set; }
    public bool? IsActive { get; set; }
    public string? Q { get; set; }
}