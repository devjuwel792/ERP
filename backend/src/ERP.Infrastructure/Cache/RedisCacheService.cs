using System.Text.Json;
using ERP.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using StackExchange.Redis;

namespace ERP.Infrastructure.Cache;

public class RedisCacheService : ICacheService, IDistributedLockService
{
    private readonly IConnectionMultiplexer? _redis;
    private readonly IDatabase? _db;

    public RedisCacheService(IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Redis") ?? "localhost:6379,abortConnect=false";
        try
        {
            _redis = ConnectionMultiplexer.Connect(connectionString);
            _db = _redis.GetDatabase();
        }
        catch
        {
            // Fallback for resilient startup when Redis is not running locally
            _redis = null;
            _db = null;
        }
    }

    public async Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken = default)
    {
        if (_db == null) return default;
        var value = await _db.StringGetAsync(key);
        if (value.IsNullOrEmpty) return default;
        return JsonSerializer.Deserialize<T>(value.ToString());
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan? expiration = null, CancellationToken cancellationToken = default)
    {
        if (_db == null) return;
        var serialized = JsonSerializer.Serialize(value);
        await _db.StringSetAsync(key, serialized, expiration ?? TimeSpan.FromMinutes(60));
    }

    public async Task RemoveAsync(string key, CancellationToken cancellationToken = default)
    {
        if (_db == null) return;
        await _db.KeyDeleteAsync(key);
    }

    public async Task<bool> ExistsAsync(string key, CancellationToken cancellationToken = default)
    {
        if (_db == null) return false;
        return await _db.KeyExistsAsync(key);
    }

    public async Task<bool> AcquireLockAsync(string resource, string lockId, TimeSpan expiration, CancellationToken cancellationToken = default)
    {
        if (_db == null) return true; // optimistic when redis offline
        return await _db.LockTakeAsync(resource, lockId, expiration);
    }

    public async Task<bool> ReleaseLockAsync(string resource, string lockId, CancellationToken cancellationToken = default)
    {
        if (_db == null) return true;
        return await _db.LockReleaseAsync(resource, lockId);
    }
}
