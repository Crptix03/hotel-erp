using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IFolioService
{
    Task<Result<FolioDto>> GetAsync(int folioId);
    Task<Result<FolioDto>> GetByStayAsync(int stayId);
    Task<Result<FolioDto>> AddChargeAsync(int folioId, ChargeRequest request, int userId);
    Task<Result<FolioDto>> AddPaymentAsync(int folioId, PaymentRequest request, int userId);
    Task<Result<FolioDto>> AddAdjustmentAsync(int folioId, AdjustmentRequest request, int userId);
}