namespace HotelErp.Api.DTOs;

// Wraps one page of results, so the client knows how many pages there are
public record PagedResult<T>(List<T> Items, int Total, int Page, int PageSize);