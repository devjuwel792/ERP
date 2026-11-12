using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Governance;

public record RiskDto
{
    public Guid Id { get; init; }
    public string RiskTitle { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public int Probability { get; init; }
    public int Impact { get; init; }
    public int RiskScore { get; init; }
    public string? MitigationPlan { get; init; }
    public string Owner { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
}

public record GetRisksQuery(Guid TenantId) : IRequest<Result<IEnumerable<RiskDto>>>;

public record GetRiskByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<RiskDto>>;

public record CreateRiskCommand(
    Guid TenantId,
    string RiskTitle,
    string Category,
    int Probability,
    int Impact,
    string? MitigationPlan,
    string Owner
) : IRequest<Result<Guid>>;

public record UpdateRiskCommand(
    Guid Id,
    Guid TenantId,
    string RiskTitle,
    int Probability,
    int Impact,
    string? MitigationPlan,
    string Status
) : IRequest<Result<bool>>;

public record DeleteRiskCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record ComplianceRecordDto
{
    public Guid Id { get; init; }
    public string StandardName { get; init; } = string.Empty;
    public string AuditPeriod { get; init; } = string.Empty;
    public decimal ComplianceScore { get; init; }
    public string Status { get; init; } = string.Empty;
    public DateOnly NextAuditDate { get; init; }
}

public record GetComplianceRecordsQuery(Guid TenantId) : IRequest<Result<IEnumerable<ComplianceRecordDto>>>;

public record CreateComplianceRecordCommand(
    Guid TenantId,
    string StandardName,
    string AuditPeriod,
    decimal ComplianceScore,
    string Status,
    DateOnly NextAuditDate
) : IRequest<Result<Guid>>;

public class GovernanceHandlers :
    IRequestHandler<GetRisksQuery, Result<IEnumerable<RiskDto>>>,
    IRequestHandler<GetRiskByIdQuery, Result<RiskDto>>,
    IRequestHandler<CreateRiskCommand, Result<Guid>>,
    IRequestHandler<UpdateRiskCommand, Result<bool>>,
    IRequestHandler<DeleteRiskCommand, Result<bool>>,
    IRequestHandler<GetComplianceRecordsQuery, Result<IEnumerable<ComplianceRecordDto>>>,
    IRequestHandler<CreateComplianceRecordCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public GovernanceHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<RiskDto>>> Handle(GetRisksQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""RiskTitle"", ""Category"", ""Probability"", ""Impact"", 
                   ""RiskScore"", ""MitigationPlan"", ""Owner"", ""Status""
            FROM ""riskregisters""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""RiskScore"" DESC";

        var risks = await conn.QueryAsync<RiskDto>(sql, new { request.TenantId });
        return Result<IEnumerable<RiskDto>>.Success(risks);
    }

    public async Task<Result<RiskDto>> Handle(GetRiskByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""RiskTitle"", ""Category"", ""Probability"", ""Impact"", 
                   ""RiskScore"", ""MitigationPlan"", ""Owner"", ""Status""
            FROM ""riskregisters""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var risk = await conn.QueryFirstOrDefaultAsync<RiskDto>(sql, new { request.Id, request.TenantId });
        if (risk == null)
            return Result<RiskDto>.Failure("Risk record not found");

        return Result<RiskDto>.Success(risk);
    }

    public async Task<Result<Guid>> Handle(CreateRiskCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""riskregisters"" (
                ""Id"", ""TenantId"", ""RiskTitle"", ""Category"", 
                ""Probability"", ""Impact"", ""MitigationPlan"", ""Owner"", ""Status""
            ) VALUES (
                @Id, @TenantId, @RiskTitle, @Category, 
                @Probability, @Impact, @MitigationPlan, @Owner, 'Mitigating'
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.RiskTitle,
            request.Category,
            request.Probability,
            request.Impact,
            request.MitigationPlan,
            request.Owner
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateRiskCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""riskregisters""
            SET ""RiskTitle"" = @RiskTitle,
                ""Probability"" = @Probability,
                ""Impact"" = @Impact,
                ""MitigationPlan"" = @MitigationPlan,
                ""Status"" = @Status
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.RiskTitle,
            request.Probability,
            request.Impact,
            request.MitigationPlan,
            request.Status
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Risk record not found");
    }

    public async Task<Result<bool>> Handle(DeleteRiskCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            DELETE FROM ""riskregisters""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Risk record not found");
    }

    public async Task<Result<IEnumerable<ComplianceRecordDto>>> Handle(GetComplianceRecordsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""StandardName"", ""AuditPeriod"", ""ComplianceScore"", ""Status"", ""NextAuditDate""
            FROM ""compliancerecords""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""NextAuditDate"" ASC";

        var records = await conn.QueryAsync<ComplianceRecordDto>(sql, new { request.TenantId });
        return Result<IEnumerable<ComplianceRecordDto>>.Success(records);
    }

    public async Task<Result<Guid>> Handle(CreateComplianceRecordCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""compliancerecords"" (
                ""Id"", ""TenantId"", ""StandardName"", ""AuditPeriod"", 
                ""ComplianceScore"", ""Status"", ""NextAuditDate""
            ) VALUES (
                @Id, @TenantId, @StandardName, @AuditPeriod, 
                @ComplianceScore, @Status, @NextAuditDate
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.StandardName,
            request.AuditPeriod,
            request.ComplianceScore,
            request.Status,
            request.NextAuditDate
        });

        return Result<Guid>.Success(id);
    }
}

