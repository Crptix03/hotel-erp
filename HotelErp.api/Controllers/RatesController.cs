using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/rates")]
[Authorize(Roles = "Manager,FrontDesk")]
public class RatesController : ApiControllerBase
{
    private readonly IRateQuoteService _quotes;

    public RatesController(IRateQuoteService quotes) => _quotes = quotes;

    // Example: /api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2026-12-01&checkOut=2026-12-04
    [HttpGet("quote")]
    public async Task<ActionResult<QuoteDto>> Quote([FromQuery] QuoteQuery query) =>
        ToAction(await _quotes.GetQuoteAsync(query));
}