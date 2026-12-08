using HotelErp.Api.DTOs;
using HotelErp.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelErp.Api.Controllers;
    
[Authorize(Roles = "Manager,FrontDesk")]
public class FoliosController : ApiControllerBase
{
    private readonly IFolioService _folios;

    public FoliosController(IFolioService folios) => _folios = folios;

    [HttpGet("/api/folios/{id:int}")]
    public async Task<ActionResult<FolioDto>> Get(int id) =>
        ToAction(await _folios.GetAsync(id));

    [HttpGet("/api/stays/{stayId:int}/folio")]
    public async Task<ActionResult<FolioDto>> GetByStay(int stayId) =>
        ToAction(await _folios.GetByStayAsync(stayId));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/folios/{id:int}/charges")]
    public async Task<ActionResult<FolioDto>> AddCharge(int id, ChargeRequest req) =>
        ToAction(await _folios.AddChargeAsync(id, req, CurrentUserId()));

    [Authorize(Roles = "Manager,FrontDesk")]
    [HttpPost("/api/folios/{id:int}/payments")]
    public async Task<ActionResult<FolioDto>> AddPayment(int id, PaymentRequest req) =>
        ToAction(await _folios.AddPaymentAsync(id, req, CurrentUserId()));

    [Authorize(Roles = "Manager")]
    [HttpPost("/api/folios/{id:int}/adjustments")]
    public async Task<ActionResult<FolioDto>> AddAdjustment(int id, AdjustmentRequest req) =>
        ToAction(await _folios.AddAdjustmentAsync(id, req, CurrentUserId()));
}