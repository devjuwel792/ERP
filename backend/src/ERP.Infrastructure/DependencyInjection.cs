using ERP.Application.Common.Interfaces;
using ERP.Domain.Interfaces;
using ERP.Infrastructure.Cache;
using ERP.Infrastructure.Identity;
using ERP.Infrastructure.Persistence;
using ERP.Infrastructure.Persistence.Repositories;
using ERP.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ERP.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        // Register Dapper Connection Factory (PostgreSQL)
        services.AddSingleton<IDbConnectionFactory, NpgsqlConnectionFactory>();

        // Register Dapper Repository and UnitOfWork
        services.AddScoped(typeof(IRepository<>), typeof(DapperGenericRepository<>));
        services.AddScoped<IUnitOfWork, DapperUnitOfWork>();

        // Identity & Security
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IPasswordHasher, PasswordHasher>();

        // Redis Cache & Distributed Lock
        services.AddSingleton<RedisCacheService>();
        services.AddSingleton<ICacheService>(sp => sp.GetRequiredService<RedisCacheService>());
        services.AddSingleton<IDistributedLockService>(sp => sp.GetRequiredService<RedisCacheService>());

        // Current User & Audit Services
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<AuditService>();

        // Export and Document Management Services
        services.AddScoped<IExcelExportService, ExcelExportService>();
        services.AddScoped<IPdfExportService, PdfExportService>();
        services.AddScoped<IFileStorageService, LocalFileStorageService>();

        return services;
    }
}
