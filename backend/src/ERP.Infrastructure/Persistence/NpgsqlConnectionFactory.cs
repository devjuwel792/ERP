using System.Data;
using ERP.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace ERP.Infrastructure.Persistence;

public class NpgsqlConnectionFactory : IDbConnectionFactory
{
    private readonly string _connectionString;

    public NpgsqlConnectionFactory(IConfiguration configuration)
    {
        var raw = configuration.GetConnectionString("DefaultConnection")
            ?? Environment.GetEnvironmentVariable("DATABASE_URL")
            ?? configuration["DATABASE_URL"]
            ?? "Host=localhost;Port=5432;Database=erp_core;Username=postgres;Password=postgres";

        _connectionString = NormalizeConnectionString(raw);
    }

    public IDbConnection CreateConnection()
    {
        return new NpgsqlConnection(_connectionString);
    }

    private static string NormalizeConnectionString(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return raw;

        if (raw.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) ||
            raw.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            try
            {
                var uri = new Uri(raw);
                var userInfo = uri.UserInfo.Split(':');
                var user = Uri.UnescapeDataString(userInfo[0]);
                var pass = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "";
                var host = uri.Host;
                var port = uri.Port > 0 ? uri.Port : 5432;
                var db = uri.AbsolutePath.TrimStart('/');

                var builder = new NpgsqlConnectionStringBuilder
                {
                    Host = host,
                    Port = port,
                    Database = string.IsNullOrEmpty(db) ? "erp" : db,
                    Username = user,
                    Password = pass,
                    SslMode = SslMode.Require,
                    Pooling = true,
                    KeepAlive = 30,
                    Timeout = 15,
                    CommandTimeout = 30
                };

                return builder.ConnectionString;
            }
            catch
            {
                return raw;
            }
        }

        return raw;
    }
}
