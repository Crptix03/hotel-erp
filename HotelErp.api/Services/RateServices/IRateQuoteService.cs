using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IRateQuoteService
{
    Task<Result<QuoteDto>> GetQuoteAsync(QuoteQuery query);
}