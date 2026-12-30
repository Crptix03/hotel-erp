using HotelErp.Api.Services;

namespace HotelErp.Api.Extensions;

public static class ServiceCollectionExtensions
{
    // Registers every service of the application. Call it once from Program.cs.
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        // Hotel setup
        services.AddScoped<IAmenityService, AmenityService>();
        services.AddScoped<IRoomTypeService, RoomTypeService>();
        services.AddScoped<IPropertyService, PropertyService>();
        services.AddScoped<IRoomService, RoomService>();

        // Rates
        services.AddScoped<IRatePlanService, RatePlanService>();
        services.AddScoped<IRateCalculator, RateCalculator>();
        services.AddScoped<IRateQuoteService, RateQuoteService>();

        // Guests and bookings
        services.AddScoped<IGuestService, GuestService>();
        services.AddScoped<IAvailabilityService, AvailabilityService>();
        services.AddScoped<IReservationService, ReservationService>();

        // Stays and billing
        services.AddScoped<ICheckInService, CheckInService>();
        services.AddScoped<IStayService, StayService>();
        services.AddScoped<IFolioService, FolioService>();
        services.AddScoped<ICheckOutService, CheckOutService>();
        services.AddScoped<IGuestRequestService, GuestRequestService>();

        // Login
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IAuthService, AuthService>();

        services.AddScoped<IReportService, ReportService>();
        services.AddScoped<IUserService, UserService>();

        services.AddScoped<INotificationService, NotificationService>();

        services.AddScoped<IArrivalDemandService, ArrivalDemandService>();
        services.AddScoped<IAlertService, AlertService>();
        services.AddHostedService<AlertWorker>();

        return services;
    }
}