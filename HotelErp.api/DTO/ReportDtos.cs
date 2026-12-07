namespace HotelErp.Api.DTOs;

// The same four numbers are used for the whole period, one day, or one room type
public record PerformanceFiguresDto(
    int AvailableRoomNights, int OccupiedRoomNights, decimal OccupancyPercent,
    decimal RoomRevenue, decimal Adr, decimal RevPar);

public record DailyPerformanceDto(
    DateOnly Date, int AvailableRooms, int OccupiedRooms, decimal OccupancyPercent,
    decimal RoomRevenue, decimal Adr, decimal RevPar);

public record RoomTypePerformanceDto(int RoomTypeId, string RoomTypeName, int Rooms, PerformanceFiguresDto Figures);

public record PerformanceReportDto(
    int PropertyId, DateOnly From, DateOnly To, int Days, int Rooms,
    PerformanceFiguresDto Summary, List<DailyPerformanceDto> Daily, List<RoomTypePerformanceDto> ByRoomType);

public record ArrivalDto(
    int ReservationId, string ReservationNo, string GuestName, string Status,
    int Rooms, string RoomTypes, int Nights, decimal TotalAmount);

public record DepartureDto(int StayId, string ReservationNo, string GuestName, string RoomNo, decimal Balance);

public record DaySheetDto(DateOnly Date, int InHouseRooms, List<ArrivalDto> Arrivals, List<DepartureDto> Departures);