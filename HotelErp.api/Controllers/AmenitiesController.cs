using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/amenities")]
[Authorize]
public class AmenitiesController : ApiControllerBase
{
    private readonly IAmenityService _amenities;

    public AmenitiesController(IAmenityService amenities) => _amenities = amenities;

    [HttpGet]
    public async Task<ActionResult<List<AmenityDto>>> GetAll() =>
        await _amenities.GetAllAsync();

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<AmenityDto>> Create(AmenitySaveRequest req) =>
        ToAction(await _amenities.CreateAsync(req));

    [Authorize(Roles = "Manager")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AmenityDto>> Update(int id, AmenitySaveRequest req) =>
        ToAction(await _amenities.UpdateAsync(id, req));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        ToAction(await _amenities.DeleteAsync(id));
}