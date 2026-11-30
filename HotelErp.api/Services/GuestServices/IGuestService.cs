using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IGuestService
{
    Task<PagedResult<GuestDto>> SearchAsync(GuestQuery query);
    Task<Result<GuestDetailDto>> GetAsync(int id);
    Task<Result<GuestDetailDto>> CreateAsync(GuestSaveRequest request);
    Task<Result<GuestDetailDto>> UpdateAsync(int id, GuestSaveRequest request);
    Task<Result> DeleteAsync(int id);

    Task<Result<GuestIdDocumentDto>> AddDocumentAsync(int guestId, GuestIdDocumentSaveRequest request);
    Task<Result<GuestIdDocumentDto>> UpdateDocumentAsync(int guestId, int docId, GuestIdDocumentSaveRequest request);
    Task<Result<GuestIdDocumentDto>> VerifyDocumentAsync(int guestId, int docId, int userId);
    Task<Result> DeleteDocumentAsync(int guestId, int docId);
}