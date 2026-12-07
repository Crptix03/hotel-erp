using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IReportService
{
    Task<Result<PerformanceReportDto>> GetPerformanceAsync(PerformanceQuery query);
    Task<Result<DaySheetDto>> GetDaySheetAsync(DaySheetQuery query);
}