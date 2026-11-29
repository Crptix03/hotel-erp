using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/properties")]
[Authorize]
public class PropertiesController : ApiControllerBase
{
    private readonly IPropertyService _properties;

    public PropertiesController(IPropertyService properties) => _properties = properties;

    [HttpGet]
    public async Task<ActionResult<List<PropertyDto>>> GetAll() =>
        await _properties.GetAllAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PropertyDto>> Get(int id) =>
        ToAction(await _properties.GetAsync(id));

    [Authorize(Roles = "Manager")]
    [HttpPost]
    public async Task<ActionResult<PropertyDto>> Create(PropertySaveRequest req) =>
        ToCreated(await _properties.CreateAsync(req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PropertyDto>> Update(int id, PropertySaveRequest req) =>
        ToAction(await _properties.UpdateAsync(id, req));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        ToAction(await _properties.DeleteAsync(id));
}