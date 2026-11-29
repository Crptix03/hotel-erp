using HotelErp.Api.DTOs;
using HotelErp.Api.Models;

namespace HotelErp.Api.Services;

public interface IRateCalculator
{
    // Works out the price of each night and the total. It never touches the database.
    QuoteDto Calculate(RoomType roomType, RatePlan plan, DateOnly checkIn, DateOnly checkOut);
}