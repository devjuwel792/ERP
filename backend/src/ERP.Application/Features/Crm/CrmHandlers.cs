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

public class GetCrmLeadsQueryHandler : IRequestHandler<GetCrmLeadsQuery, Result<IReadOnlyList<CrmLeadDto>>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetCrmLeadsQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IReadOnlyList<CrmLeadDto>>> Handle(GetCrmLeadsQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""Name"", ""CompanyName"", ""Email"", ""Phone"", ""Source"", ""Status"", ""EstimatedValue""
            FROM ""crmleads""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
            ORDER BY ""CreatedAt"" DESC;";

        var list = await connection.QueryAsync<CrmLeadDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IReadOnlyList<CrmLeadDto>>.Success(list.ToList());
    }
}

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

public class CreateCrmLeadCommandHandler : IRequestHandler<CreateCrmLeadCommand, Result<Guid>>
{
    private readonly IUnitOfWork _unitOfWork;

    public CreateCrmLeadCommandHandler(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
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
}
