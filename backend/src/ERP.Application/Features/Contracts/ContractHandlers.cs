using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Contracts;

public record ContractDto
{
    public Guid Id { get; init; }
    public string ContractNumber { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string PartnerName { get; init; } = string.Empty;
    public string Type { get; init; } = string.Empty;
    public DateOnly StartDate { get; init; }
    public DateOnly EndDate { get; init; }
    public decimal TotalValue { get; init; }
    public string Status { get; init; } = string.Empty;
    public bool AutoRenew { get; init; }
}

public record GetContractsQuery(Guid TenantId) : IRequest<Result<IEnumerable<ContractDto>>>;

public record GetContractByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<ContractDto>>;

public record CreateContractCommand(
    Guid TenantId,
    string ContractNumber,
    string Title,
    string PartnerName,
    string Type,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal TotalValue,
    bool AutoRenew
) : IRequest<Result<Guid>>;

public record UpdateContractCommand(
    Guid Id,
    Guid TenantId,
    string Title,
    string Status,
    decimal TotalValue,
    bool AutoRenew
) : IRequest<Result<bool>>;

public record DeleteContractCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public class ContractHandlers :
    IRequestHandler<GetContractsQuery, Result<IEnumerable<ContractDto>>>,
    IRequestHandler<GetContractByIdQuery, Result<ContractDto>>,
    IRequestHandler<CreateContractCommand, Result<Guid>>,
    IRequestHandler<UpdateContractCommand, Result<bool>>,
    IRequestHandler<DeleteContractCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;

    public ContractHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<ContractDto>>> Handle(GetContractsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""ContractNumber"", ""Title"", ""PartnerName"", ""Type"", 
                   ""StartDate"", ""EndDate"", ""TotalValue"", ""Status"", ""AutoRenew""
            FROM ""contracts""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""StartDate"" DESC";

        var contracts = await conn.QueryAsync<ContractDto>(sql, new { request.TenantId });
        return Result<IEnumerable<ContractDto>>.Success(contracts);
    }

    public async Task<Result<ContractDto>> Handle(GetContractByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""ContractNumber"", ""Title"", ""PartnerName"", ""Type"", 
                   ""StartDate"", ""EndDate"", ""TotalValue"", ""Status"", ""AutoRenew""
            FROM ""contracts""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var contract = await conn.QueryFirstOrDefaultAsync<ContractDto>(sql, new { request.Id, request.TenantId });
        if (contract == null)
            return Result<ContractDto>.Failure("Contract not found");

        return Result<ContractDto>.Success(contract);
    }

    public async Task<Result<Guid>> Handle(CreateContractCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""contracts"" (
                ""Id"", ""TenantId"", ""ContractNumber"", ""Title"", ""PartnerName"", 
                ""Type"", ""StartDate"", ""EndDate"", ""TotalValue"", ""Status"", ""AutoRenew""
            ) VALUES (
                @Id, @TenantId, @ContractNumber, @Title, @PartnerName, 
                @Type, @StartDate, @EndDate, @TotalValue, 'Active', @AutoRenew
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.ContractNumber,
            request.Title,
            request.PartnerName,
            request.Type,
            request.StartDate,
            request.EndDate,
            request.TotalValue,
            request.AutoRenew
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateContractCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""contracts""
            SET ""Title"" = @Title,
                ""Status"" = @Status,
                ""TotalValue"" = @TotalValue,
                ""AutoRenew"" = @AutoRenew
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Title,
            request.Status,
            request.TotalValue,
            request.AutoRenew
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Contract not found");
    }

    public async Task<Result<bool>> Handle(DeleteContractCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            DELETE FROM ""contracts""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Contract not found");
    }
}

