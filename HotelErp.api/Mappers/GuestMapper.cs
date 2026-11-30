using HotelErp.Api.DTOs;
using HotelErp.Api.Models;
using HotelErp.Api.Services;

namespace HotelErp.Api.Mappers;

public static class GuestMapper
{
    // Uses the hotel's own date (UTC+3), the same as everywhere else
    public static bool IsExpired(this GuestIdDocument d) =>
        d.ExpiryDate.HasValue && d.ExpiryDate.Value < StayRules.Today();

    // The document should be loaded together with VerifiedBy
    public static GuestIdDocumentDto ToDto(this GuestIdDocument d) => new(
        d.Id, d.GuestId, d.IdType.ToString(), IdMasking.Mask(d.IdNumber), d.IssuingCountry, d.ExpiryDate,
        d.IsExpired(), d.VerifiedAt.HasValue, d.VerifiedBy?.Name, d.VerifiedAt);

    // The guest should be loaded together with IdDocuments (and their VerifiedBy)
    public static GuestDetailDto ToDetail(this Guest g) => new(
        g.Id, g.FullName, g.Phone, g.Email,
        g.IdDocuments.OrderBy(d => d.Id).Select(d => d.ToDto()).ToList());

    public static void ApplyTo(this GuestSaveRequest r, Guest e)
    {
        e.FullName = r.FullName.Trim();
        e.Phone = r.Phone.Trim();
        e.Email = string.IsNullOrWhiteSpace(r.Email) ? null : r.Email.Trim();
    }

    // The service has already checked the ID type, so it passes the parsed value
    public static void ApplyTo(this GuestIdDocumentSaveRequest r, GuestIdDocument e, GovernmentIdType type)
    {
        e.IdType = type;
        e.IdNumber = r.IdNumber.Trim();
        e.IssuingCountry = r.IssuingCountry.Trim();
        e.ExpiryDate = r.ExpiryDate;
    }
}