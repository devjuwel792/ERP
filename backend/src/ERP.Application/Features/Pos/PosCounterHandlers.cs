using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Pos;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Pos;

public class PosCounterDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid BranchId { get; set; }
    public string BranchName { get; set; } = string.Empty;
    public string BranchCode { get; set; } = string.Empty;
    public string CounterName { get; set; } = string.Empty;
    public string CounterCode { get; set; } = string.Empty;
    public Guid? TerminalId { get; set; }
    public string PrinterName { get; set; } = "EPSON-TM-T82III";
    public string DefaultPaymentMethod { get; set; } = "CASH";
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}

public record GetPosCountersQuery(Guid TenantId, Guid? BranchId = null) : IRequest<Result<IEnumerable<PosCounterDto>>>;

public record GetPosCounterByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<PosCounterDto>>;

public record CreatePosCounterCommand(
    Guid TenantId,
    Guid BranchId,
    string CounterName,
    string CounterCode,
    string? PrinterName = "EPSON-TM-T82III",
    string? DefaultPaymentMethod = "CASH",
    string? Description = null
) : IRequest<Result<Guid>>;

public record UpdatePosCounterCommand(
    Guid Id,
    Guid TenantId,
    string CounterName,
    string? PrinterName,
    string? DefaultPaymentMethod,
    string? Description,
    bool IsActive
) : IRequest<Result<bool>>;

public record DeletePosCounterCommand(Guid Id, Guid TenantId) : IRequest<Result<bool>>;

public record TogglePosCounterStatusCommand(Guid Id, Guid TenantId, bool IsActive) : IRequest<Result<bool>>;

public class PosCounterHandlers :
    IRequestHandler<GetPosCountersQuery, Result<IEnumerable<PosCounterDto>>>,
    IRequestHandler<GetPosCounterByIdQuery, Result<PosCounterDto>>,
    IRequestHandler<CreatePosCounterCommand, Result<Guid>>,
    IRequestHandler<UpdatePosCounterCommand, Result<bool>>,
    IRequestHandler<DeletePosCounterCommand, Result<bool>>,
    IRequestHandler<TogglePosCounterStatusCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public PosCounterHandlers(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IEnumerable<PosCounterDto>>> Handle(GetPosCountersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT 
                pc.""Id"",
                pc.""TenantId"",
                pc.""BranchId"",
                COALESCE(b.""Name"", 'Central Branch') AS ""BranchName"",
                COALESCE(b.""Code"", 'HQ') AS ""BranchCode"",
                pc.""CounterName"",
                pc.""CounterCode"",
                pc.""TerminalId"",
                COALESCE(pc.""PrinterName"", 'EPSON-TM-T82III') AS ""PrinterName"",
                COALESCE(pc.""DefaultPaymentMethod"", 'CASH') AS ""DefaultPaymentMethod"",
                pc.""Description"",
                pc.""IsActive"",
                pc.""CreatedAt""
            FROM ""poscounters"" pc
            LEFT JOIN ""branches"" b ON pc.""BranchId"" = b.""Id""
            WHERE pc.""TenantId"" = @TenantId";

        var parameters = new DynamicParameters();
        parameters.Add("TenantId", request.TenantId);

        if (request.BranchId.HasValue && request.BranchId.Value != Guid.Empty)
        {
            sql += @" AND pc.""BranchId"" = @BranchId";
            parameters.Add("BranchId", request.BranchId.Value);
        }

        sql += @" ORDER BY b.""IsHeadquarters"" DESC, b.""Code"" ASC, pc.""CounterCode"" ASC";

        var counters = await conn.QueryAsync<PosCounterDto>(sql, parameters);
        return Result<IEnumerable<PosCounterDto>>.Success(counters);
    }

    public async Task<Result<PosCounterDto>> Handle(GetPosCounterByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                pc.""Id"",
                pc.""TenantId"",
                pc.""BranchId"",
                COALESCE(b.""Name"", 'Central Branch') AS ""BranchName"",
                COALESCE(b.""Code"", 'HQ') AS ""BranchCode"",
                pc.""CounterName"",
                pc.""CounterCode"",
                pc.""TerminalId"",
                COALESCE(pc.""PrinterName"", 'EPSON-TM-T82III') AS ""PrinterName"",
                COALESCE(pc.""DefaultPaymentMethod"", 'CASH') AS ""DefaultPaymentMethod"",
                pc.""Description"",
                pc.""IsActive"",
                pc.""CreatedAt""
            FROM ""poscounters"" pc
            LEFT JOIN ""branches"" b ON pc.""BranchId"" = b.""Id""
            WHERE pc.""Id"" = @Id AND pc.""TenantId"" = @TenantId";

        var counter = await conn.QueryFirstOrDefaultAsync<PosCounterDto>(sql, new { request.Id, request.TenantId });
        if (counter == null)
            return Result<PosCounterDto>.Failure("Counter not found");

        return Result<PosCounterDto>.Success(counter);
    }

    public async Task<Result<Guid>> Handle(CreatePosCounterCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        // Check duplicate code in branch
        const string checkSql = @"
            SELECT COUNT(1) FROM ""poscounters""
            WHERE ""BranchId"" = @BranchId AND LOWER(""CounterCode"") = LOWER(@CounterCode) AND ""TenantId"" = @TenantId";

        var exists = await conn.ExecuteScalarAsync<int>(checkSql, new { request.BranchId, request.CounterCode, request.TenantId });
        if (exists > 0)
        {
            return Result<Guid>.Failure($"Counter code '{request.CounterCode}' already exists in this branch.");
        }

        var newId = Guid.NewGuid();
        const string insertSql = @"
            INSERT INTO ""poscounters"" (
                ""Id"", ""TenantId"", ""BranchId"", ""CounterName"", ""CounterCode"", 
                ""PrinterName"", ""DefaultPaymentMethod"", ""Description"", ""IsActive"", ""CreatedAt""
            ) VALUES (
                @Id, @TenantId, @BranchId, @CounterName, @CounterCode, 
                @PrinterName, @DefaultPaymentMethod, @Description, TRUE, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(insertSql, new
        {
            Id = newId,
            request.TenantId,
            request.BranchId,
            request.CounterName,
            request.CounterCode,
            PrinterName = request.PrinterName ?? "EPSON-TM-T82III",
            DefaultPaymentMethod = request.DefaultPaymentMethod ?? "CASH",
            request.Description
        });

        return Result<Guid>.Success(newId);
    }

    public async Task<Result<bool>> Handle(UpdatePosCounterCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            UPDATE ""poscounters""
            SET ""CounterName"" = @CounterName,
                ""PrinterName"" = @PrinterName,
                ""DefaultPaymentMethod"" = @DefaultPaymentMethod,
                ""Description"" = @Description,
                ""IsActive"" = @IsActive
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var affected = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.CounterName,
            PrinterName = request.PrinterName ?? "EPSON-TM-T82III",
            DefaultPaymentMethod = request.DefaultPaymentMethod ?? "CASH",
            request.Description,
            request.IsActive
        });

        if (affected == 0)
            return Result<bool>.Failure("Counter not found or could not be updated.");

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(DeletePosCounterCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"DELETE FROM ""poscounters"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        var affected = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });

        if (affected == 0)
            return Result<bool>.Failure("Counter not found.");

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(TogglePosCounterStatusCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            UPDATE ""poscounters""
            SET ""IsActive"" = @IsActive
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var affected = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId, request.IsActive });
        if (affected == 0)
            return Result<bool>.Failure("Counter not found.");

        return Result<bool>.Success(true);
    }
}

