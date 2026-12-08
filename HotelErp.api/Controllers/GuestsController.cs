using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;

[Route("api/guests")]
[Authorize(Roles = "Manager,FrontDesk")]
public class GuestsController : ApiControllerBase
{
    private readonly IGuestService _guests;

    public GuestsController(IGuestService guests) => _guests = guests;

    // ===== Guests =====

    [HttpGet]
    public async Task<ActionResult<PagedResult<GuestDto>>> Search([FromQuery] GuestQuery query) =>
        await _guests.SearchAsync(query);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<GuestDetailDto>> Get(int id) =>
        ToAction(await _guests.GetAsync(id));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost]
    public async Task<ActionResult<GuestDetailDto>> Create(GuestSaveRequest req) =>
        ToCreated(await _guests.CreateAsync(req), nameof(Get), dto => new { id = dto.Id });

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<GuestDetailDto>> Update(int id, GuestSaveRequest req) =>
        ToAction(await _guests.UpdateAsync(id, req));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        ToAction(await _guests.DeleteAsync(id));

    // ===== ID documents =====

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("{guestId:int}/id-documents")]
    public async Task<ActionResult<GuestIdDocumentDto>> AddDocument(int guestId, GuestIdDocumentSaveRequest req) =>
        ToAction(await _guests.AddDocumentAsync(guestId, req));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPut("{guestId:int}/id-documents/{docId:int}")]
    public async Task<ActionResult<GuestIdDocumentDto>> UpdateDocument(
        int guestId, int docId, GuestIdDocumentSaveRequest req) =>
        ToAction(await _guests.UpdateDocumentAsync(guestId, docId, req));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("{guestId:int}/id-documents/{docId:int}/verify")]
    public async Task<ActionResult<GuestIdDocumentDto>> VerifyDocument(int guestId, int docId) =>
        ToAction(await _guests.VerifyDocumentAsync(guestId, docId, CurrentUserId()));

    [Authorize(Roles = "Manager")]
    [HttpDelete("{guestId:int}/id-documents/{docId:int}")]
    public async Task<IActionResult> DeleteDocument(int guestId, int docId) =>
        ToAction(await _guests.DeleteDocumentAsync(guestId, docId));
}