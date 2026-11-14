using System.Text;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Interfaces;
using ERP.Infrastructure.Cache;
using ERP.Infrastructure.Identity;
using ERP.Infrastructure.Persistence;
using ERP.Infrastructure.Persistence.Repositories;
using ERP.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ERP.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        // Register Dapper Connection Factory (PostgreSQL)
        services.AddSingleton<IDbConnectionFactory, NpgsqlConnectionFactory>();

        // Register Entity Framework Core DbContext
        var rawConn = configuration.GetConnectionString("DefaultConnection")
            ?? Environment.GetEnvironmentVariable("DATABASE_URL")
            ?? configuration["DATABASE_URL"]
            ?? "Host=localhost;Port=5432;Database=erp_core;Username=postgres;Password=postgres";

        var normalizedConn = NpgsqlConnectionFactory.NormalizeConnectionString(rawConn);

        services.AddDbContext<ApplicationDbContext>(options =>
        {
            options.UseNpgsql(normalizedConn, npgsqlOptions =>
            {
                npgsqlOptions.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName);
            });
        });

        // Register Dapper Repository and UnitOfWork
        services.AddScoped(typeof(IRepository<>), typeof(DapperGenericRepository<>));
        services.AddScoped<IUnitOfWork, DapperUnitOfWork>();

        // Identity & Security
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IPasswordHasher, PasswordHasher>();

        var jwtSecret = configuration["JwtSettings:Secret"] ?? "ENTERPRISE_ERP_ULTRA_SECURE_256_BIT_SECRET_KEY_CHANGE_IN_PROD";
        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.RequireHttpsMetadata = false;
            options.SaveToken = true;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                ValidateIssuer = true,
                ValidIssuer = configuration["JwtSettings:Issuer"] ?? "ERP.Api",
                ValidateAudience = true,
                ValidAudience = configuration["JwtSettings:Audience"] ?? "ERP.WebClient",
                ValidateLifetime = true,
                ClockSkew = TimeSpan.Zero
            };
        });

        services.AddAuthorization();

        // Redis Cache & Distributed Lock
        services.AddSingleton<RedisCacheService>();
        services.AddSingleton<ICacheService>(sp => sp.GetRequiredService<RedisCacheService>());
        services.AddSingleton<IDistributedLockService>(sp => sp.GetRequiredService<RedisCacheService>());

        // Database Initializer & Demo Data Seeder
        services.AddScoped<DatabaseInitializer>();
        services.AddScoped<DemoDataSeeder>();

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
