using HotelErp.Api.DTOs;

namespace HotelErp.Api.Services;

public interface IPropertyService
{
    Task<List<PropertyDto>> GetAllAsync();
    Task<Result<PropertyDto>> GetAsync(int id);
    Task<Result<PropertyDto>> CreateAsync(PropertySaveRequest request);
    Task<Result<PropertyDto>> UpdateAsync(int id, PropertySaveRequest request);
    Task<Result> DeleteAsync(int id);
}