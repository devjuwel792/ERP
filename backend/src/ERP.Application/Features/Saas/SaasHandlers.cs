using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Compliance;
using ERP.Domain.Entities.Saas;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Saas;

public record GetSubscriptionPlansQuery : IRequest<Result<IEnumerable<SubscriptionPlan>>>;

public record GetTenantSubscriptionQuery(Guid TenantId) : IRequest<Result<TenantSubscription?>>;

public record GetRiskRegistersQuery(Guid TenantId) : IRequest<Result<IEnumerable<RiskRegister>>>;

public record CreateApiKeyCommand(
    Guid TenantId,
    string Name,
    string KeyPrefix,
    string HashedSecret,
    string Scopes
) : IRequest<Result<Guid>>;

public class SaasHandlers :
    IRequestHandler<GetSubscriptionPlansQuery, Result<IEnumerable<SubscriptionPlan>>>,
    IRequestHandler<GetTenantSubscriptionQuery, Result<TenantSubscription?>>,
    IRequestHandler<GetRiskRegistersQuery, Result<IEnumerable<RiskRegister>>>,
    IRequestHandler<CreateApiKeyCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public SaasHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<SubscriptionPlan>>> Handle(GetSubscriptionPlansQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"SELECT * FROM ""subscriptionplans"" ORDER BY ""MonthlyFee"" ASC";
        var plans = await conn.QueryAsync<SubscriptionPlan>(sql);
        return Result<IEnumerable<SubscriptionPlan>>.Success(plans);
    }

    public async Task<Result<TenantSubscription?>> Handle(GetTenantSubscriptionQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""tenantsubscriptions"" 
            WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Active' 
            LIMIT 1";
        var sub = await conn.QueryFirstOrDefaultAsync<TenantSubscription>(sql, new { request.TenantId });
        return Result<TenantSubscription?>.Success(sub);
    }

    public async Task<Result<IEnumerable<RiskRegister>>> Handle(GetRiskRegistersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""riskregisters"" 
            WHERE ""TenantId"" = @TenantId 
            ORDER BY ""RiskScore"" DESC";
        var risks = await conn.QueryAsync<RiskRegister>(sql, new { request.TenantId });
        return Result<IEnumerable<RiskRegister>>.Success(risks);
    }

    public async Task<Result<Guid>> Handle(CreateApiKeyCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""apikeys"" (
                ""Id"", ""TenantId"", ""KeyPrefix"", ""HashedSecret"", 
                ""Name"", ""Scopes"", ""RateLimitPerMin"", ""IsActive"", ""CreatedAt""
            ) VALUES (
                @Id, @TenantId, @KeyPrefix, @HashedSecret, 
                @Name, @Scopes, 600, TRUE, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.KeyPrefix,
            request.HashedSecret,
            request.Name,
            request.Scopes
        });

        return Result<Guid>.Success(id);
    }
}

