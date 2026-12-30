using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IAlertService
{
	// Runs the time-based checks for a day (today when no date is given)
	Task<Result<AlertRunDto>> RunAsync(DateOnly? date = null);
}