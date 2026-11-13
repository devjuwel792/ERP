using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Crm;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Crm;

public record CrmLeadDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string? CompanyName { get; init; }
    public string? Email { get; init; }
    public string? Phone { get; init; }
    public string Source { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public decimal EstimatedValue { get; init; }
}

public record GetCrmLeadsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<CrmLeadDto>>>;

public record GetCrmLeadByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<CrmLeadDto>>;

public record CreateCrmLeadCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid? BranchId,
    string Name,
    string? CompanyName,
    string? Email,
    string? Phone,
    string Source,
    decimal EstimatedValue,
    Guid CreatedBy
) : IRequest<Result<Guid>>;

public record UpdateCrmLeadCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    string? CompanyName,
    string? Email,
    string? Phone,
    string Status,
    decimal EstimatedValue
) : IRequest<Result<bool>>;

public record DeleteCrmLeadCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record CrmOpportunityDto
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Stage { get; init; } = string.Empty;
    public decimal Probability { get; init; }
    public decimal ExpectedRevenue { get; init; }
    public DateOnly? ExpectedCloseDate { get; init; }
}

public record GetCrmOpportunitiesQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<CrmOpportunityDto>>>;

public record CreateCrmOpportunityCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid? LeadId,
    string Title,
    string Stage,
    decimal Probability,
    decimal ExpectedRevenue,
    DateOnly? ExpectedCloseDate
) : IRequest<Result<Guid>>;

public class CrmHandlers :
    IRequestHandler<GetCrmLeadsQuery, Result<IReadOnlyList<CrmLeadDto>>>,
    IRequestHandler<GetCrmLeadByIdQuery, Result<CrmLeadDto>>,
    IRequestHandler<CreateCrmLeadCommand, Result<Guid>>,
    IRequestHandler<UpdateCrmLeadCommand, Result<bool>>,
    IRequestHandler<DeleteCrmLeadCommand, Result<bool>>,
    IRequestHandler<GetCrmOpportunitiesQuery, Result<IEnumerable<CrmOpportunityDto>>>,
    IRequestHandler<CreateCrmOpportunityCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly IUnitOfWork _unitOfWork;

    public CrmHandlers(IDbConnectionFactory connectionFactory, IUnitOfWork unitOfWork)
    {
        _connectionFactory = connectionFactory;
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<IReadOnlyList<CrmLeadDto>>> Handle(GetCrmLeadsQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""Name"", ""CompanyName"", ""Email"", ""Phone"", ""Source"", ""Status"", ""EstimatedValue""
            FROM ""crmleads""
            WHERE ""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR ""CompanyId"" = @CompanyId)
              AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC;";

        var list = await connection.QueryAsync<CrmLeadDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IReadOnlyList<CrmLeadDto>>.Success(list.ToList());
    }

    public async Task<Result<CrmLeadDto>> Handle(GetCrmLeadByIdQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""Name"", ""CompanyName"", ""Email"", ""Phone"", ""Source"", ""Status"", ""EstimatedValue""
            FROM ""crmleads""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var lead = await connection.QueryFirstOrDefaultAsync<CrmLeadDto>(sql, new { request.Id, request.TenantId });
        if (lead == null)
            return Result<CrmLeadDto>.Failure("Lead not found");

        return Result<CrmLeadDto>.Success(lead);
    }

    public async Task<Result<Guid>> Handle(CreateCrmLeadCommand request, CancellationToken cancellationToken)
    {
        var lead = new CrmLead
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            Name = request.Name,
            CompanyName = request.CompanyName,
            Email = request.Email,
            Phone = request.Phone,
            Source = request.Source,
            Status = "New",
            EstimatedValue = request.EstimatedValue,
            CreatedBy = request.CreatedBy
        };

        var repo = _unitOfWork.Repository<CrmLead>();
        await repo.AddAsync(lead, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<Guid>.Success(lead.Id);
    }

    public async Task<Result<bool>> Handle(UpdateCrmLeadCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            UPDATE ""crmleads""
            SET ""Name"" = @Name,
                ""CompanyName"" = @CompanyName,
                ""Email"" = @Email,
                ""Phone"" = @Phone,
                ""Status"" = @Status,
                ""EstimatedValue"" = @EstimatedValue,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.CompanyName,
            request.Email,
            request.Phone,
            request.Status,
            request.EstimatedValue
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Lead not found");
    }

    public async Task<Result<bool>> Handle(DeleteCrmLeadCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            DELETE FROM ""crmleads""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Lead not found");
    }

    public async Task<Result<IEnumerable<CrmOpportunityDto>>> Handle(GetCrmOpportunitiesQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""Title"", ""Stage"", ""Probability"", ""ExpectedRevenue"", ""ExpectedCloseDate""
            FROM ""crmopportunities""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
            ORDER BY ""CreatedAt"" DESC";

        var list = await connection.QueryAsync<CrmOpportunityDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<CrmOpportunityDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateCrmOpportunityCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""crmopportunities"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""LeadId"", ""Title"", 
                ""Stage"", ""Probability"", ""ExpectedRevenue"", ""ExpectedCloseDate"", 
                ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @LeadId, @Title, 
                @Stage, @Probability, @ExpectedRevenue, @ExpectedCloseDate, 
                CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.LeadId,
            request.Title,
            request.Stage,
            request.Probability,
            request.ExpectedRevenue,
            request.ExpectedCloseDate
        });

        return Result<Guid>.Success(id);
    }
}
