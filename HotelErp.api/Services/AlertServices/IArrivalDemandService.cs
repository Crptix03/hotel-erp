namespace HotelErp.Api.Services;

public record DirtyRoom(int Id, string RoomNo);

public record RoomShortage(
    int PropertyId, int RoomTypeId, string RoomTypeName,
    int Needed, int CleanRooms, List<string> Guests, List<DirtyRoom> DirtyRooms);

public interface IArrivalDemandService
{
    Task<List<RoomShortage>> GetShortagesAsync(DateOnly date, int? propertyId = null);
}