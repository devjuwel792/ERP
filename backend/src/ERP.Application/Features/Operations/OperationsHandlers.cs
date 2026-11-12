using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Logistics;
using ERP.Domain.Entities.SupportAndLegal;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Operations;

// --- Consignments ---
public record GetConsignmentsQuery(Guid TenantId) : IRequest<Result<IEnumerable<Consignment>>>;

public record GetConsignmentByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<Consignment>>;

public record CreateConsignmentCommand(
    Guid TenantId,
    string TrackingCode,
    Guid? SalesOrderId,
    string DestinationCity
) : IRequest<Result<Guid>>;

public record UpdateConsignmentCommand(
    Guid Id,
    Guid TenantId,
    string Status,
    string? CarrierName
) : IRequest<Result<bool>>;

public record DeleteConsignmentCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

// --- Support Tickets ---
public record SupportTicketDto
{
    public Guid Id { get; init; }
    public string TicketNumber { get; init; } = string.Empty;
    public string Subject { get; init; } = string.Empty;
    public string CustomerName { get; init; } = string.Empty;
    public string? CustomerEmail { get; init; }
    public string Priority { get; init; } = string.Empty;
    public string Channel { get; init; } = string.Empty;
    public string? AssignedTo { get; init; }
    public string Status { get; init; } = string.Empty;
    public DateTime CreatedAt { get; init; }
}

public record GetSupportTicketsQuery(Guid TenantId) : IRequest<Result<IEnumerable<SupportTicketDto>>>;

public record GetSupportTicketByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<SupportTicketDto>>;

public record CreateSupportTicketCommand(
    Guid TenantId,
    string TicketNumber,
    string Subject,
    string CustomerName,
    string? CustomerEmail,
    string Priority,
    string Channel
) : IRequest<Result<Guid>>;

public record UpdateSupportTicketCommand(
    Guid Id,
    Guid TenantId,
    string Status,
    string? AssignedTo
) : IRequest<Result<bool>>;

// --- Documents ---
public record DmsDocumentDto
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Folder { get; init; } = string.Empty;
    public string FileName { get; init; } = string.Empty;
    public int FileSizeKb { get; init; }
    public string Version { get; init; } = string.Empty;
    public string? OcrTags { get; init; }
    public string UploadedBy { get; init; } = string.Empty;
    public DateTime UploadedAt { get; init; }
}

public record GetDocumentsQuery(Guid TenantId) : IRequest<Result<IEnumerable<DmsDocumentDto>>>;

public record UploadDocumentMetadataCommand(
    Guid TenantId,
    string Title,
    string Folder,
    string FileName,
    int FileSizeKb,
    string? OcrTags,
    string UploadedBy
) : IRequest<Result<Guid>>;

// --- Fleet Vehicles ---
public record FleetVehicleDto
{
    public Guid Id { get; init; }
    public string RegistrationNumber { get; init; } = string.Empty;
    public string Model { get; init; } = string.Empty;
    public decimal CapacityTons { get; init; }
    public string DriverName { get; init; } = string.Empty;
    public string? DriverPhone { get; init; }
    public string FuelType { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
}

public record GetFleetVehiclesQuery(Guid TenantId) : IRequest<Result<IEnumerable<FleetVehicleDto>>>;

public record CreateFleetVehicleCommand(
    Guid TenantId,
    string RegistrationNumber,
    string Model,
    decimal CapacityTons,
    string DriverName,
    string? DriverPhone,
    string FuelType
) : IRequest<Result<Guid>>;

// --- Handlers ---
public class OperationsHandlers :
    IRequestHandler<GetConsignmentsQuery, Result<IEnumerable<Consignment>>>,
    IRequestHandler<GetConsignmentByIdQuery, Result<Consignment>>,
    IRequestHandler<CreateConsignmentCommand, Result<Guid>>,
    IRequestHandler<UpdateConsignmentCommand, Result<bool>>,
    IRequestHandler<DeleteConsignmentCommand, Result<bool>>,
    IRequestHandler<GetSupportTicketsQuery, Result<IEnumerable<SupportTicketDto>>>,
    IRequestHandler<GetSupportTicketByIdQuery, Result<SupportTicketDto>>,
    IRequestHandler<CreateSupportTicketCommand, Result<Guid>>,
    IRequestHandler<UpdateSupportTicketCommand, Result<bool>>,
    IRequestHandler<GetDocumentsQuery, Result<IEnumerable<DmsDocumentDto>>>,
    IRequestHandler<UploadDocumentMetadataCommand, Result<Guid>>,
    IRequestHandler<GetFleetVehiclesQuery, Result<IEnumerable<FleetVehicleDto>>>,
    IRequestHandler<CreateFleetVehicleCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public OperationsHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<Consignment>>> Handle(GetConsignmentsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""consignments"" 
            WHERE ""TenantId"" = @TenantId 
            ORDER BY ""DispatchedAt"" DESC";
        var consignments = await conn.QueryAsync<Consignment>(sql, new { request.TenantId });
        return Result<IEnumerable<Consignment>>.Success(consignments);
    }

    public async Task<Result<Consignment>> Handle(GetConsignmentByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""consignments"" 
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        var item = await conn.QueryFirstOrDefaultAsync<Consignment>(sql, new { request.Id, request.TenantId });
        if (item == null)
            return Result<Consignment>.Failure("Consignment not found");
        return Result<Consignment>.Success(item);
    }

    public async Task<Result<Guid>> Handle(CreateConsignmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""consignments"" (
                ""Id"", ""TenantId"", ""TrackingCode"", ""SalesOrderId"", 
                ""CarrierName"", ""DestinationCity"", ""Status"", ""DispatchedAt""
            ) VALUES (
                @Id, @TenantId, @TrackingCode, @SalesOrderId, 
                'Enterprise In-House Fleet', @DestinationCity, 'InTransit', CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.TrackingCode,
            request.SalesOrderId,
            request.DestinationCity
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateConsignmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""consignments""
            SET ""Status"" = @Status,
                ""CarrierName"" = COALESCE(@CarrierName, ""CarrierName"")
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Status,
            request.CarrierName
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Consignment not found");
    }

    public async Task<Result<bool>> Handle(DeleteConsignmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            DELETE FROM ""consignments""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Consignment not found");
    }

    public async Task<Result<IEnumerable<SupportTicketDto>>> Handle(GetSupportTicketsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""TicketNumber"", ""Subject"", ""CustomerName"", ""CustomerEmail"", 
                   ""Priority"", ""Channel"", ""AssignedTo"", ""Status"", ""CreatedAt""
            FROM ""supporttickets""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""CreatedAt"" DESC";

        var tickets = await conn.QueryAsync<SupportTicketDto>(sql, new { request.TenantId });
        return Result<IEnumerable<SupportTicketDto>>.Success(tickets);
    }

    public async Task<Result<SupportTicketDto>> Handle(GetSupportTicketByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""TicketNumber"", ""Subject"", ""CustomerName"", ""CustomerEmail"", 
                   ""Priority"", ""Channel"", ""AssignedTo"", ""Status"", ""CreatedAt""
            FROM ""supporttickets""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var ticket = await conn.QueryFirstOrDefaultAsync<SupportTicketDto>(sql, new { request.Id, request.TenantId });
        if (ticket == null)
            return Result<SupportTicketDto>.Failure("Support ticket not found");

        return Result<SupportTicketDto>.Success(ticket);
    }

    public async Task<Result<Guid>> Handle(CreateSupportTicketCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""supporttickets"" (
                ""Id"", ""TenantId"", ""TicketNumber"", ""Subject"", 
                ""CustomerName"", ""CustomerEmail"", ""Priority"", ""Channel"", ""Status"", ""CreatedAt""
            ) VALUES (
                @Id, @TenantId, @TicketNumber, @Subject, 
                @CustomerName, @CustomerEmail, @Priority, @Channel, 'Open', CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.TicketNumber,
            request.Subject,
            request.CustomerName,
            request.CustomerEmail,
            request.Priority,
            request.Channel
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateSupportTicketCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""supporttickets""
            SET ""Status"" = @Status,
                ""AssignedTo"" = COALESCE(@AssignedTo, ""AssignedTo"")
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Status,
            request.AssignedTo
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Support ticket not found");
    }

    public async Task<Result<IEnumerable<DmsDocumentDto>>> Handle(GetDocumentsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""Title"", ""Folder"", ""FileName"", ""FileSizeKb"", 
                   ""Version"", ""OcrTags"", ""UploadedBy"", ""UploadedAt""
            FROM ""dmsdocuments""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""UploadedAt"" DESC";

        var docs = await conn.QueryAsync<DmsDocumentDto>(sql, new { request.TenantId });
        return Result<IEnumerable<DmsDocumentDto>>.Success(docs);
    }

    public async Task<Result<Guid>> Handle(UploadDocumentMetadataCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""dmsdocuments"" (
                ""Id"", ""TenantId"", ""Title"", ""Folder"", ""FileName"", 
                ""FileSizeKb"", ""Version"", ""OcrTags"", ""UploadedBy"", ""UploadedAt""
            ) VALUES (
                @Id, @TenantId, @Title, @Folder, @FileName, 
                @FileSizeKb, '1.0', @OcrTags, @UploadedBy, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.Title,
            request.Folder,
            request.FileName,
            request.FileSizeKb,
            request.OcrTags,
            request.UploadedBy
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<IEnumerable<FleetVehicleDto>>> Handle(GetFleetVehiclesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""RegistrationNumber"", ""Model"", ""CapacityTons"", 
                   ""DriverName"", ""DriverPhone"", ""FuelType"", ""Status""
            FROM ""fleetvehicles""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""RegistrationNumber"" ASC";

        var vehicles = await conn.QueryAsync<FleetVehicleDto>(sql, new { request.TenantId });
        return Result<IEnumerable<FleetVehicleDto>>.Success(vehicles);
    }

    public async Task<Result<Guid>> Handle(CreateFleetVehicleCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""fleetvehicles"" (
                ""Id"", ""TenantId"", ""RegistrationNumber"", ""Model"", 
                ""CapacityTons"", ""DriverName"", ""DriverPhone"", ""FuelType"", ""Status""
            ) VALUES (
                @Id, @TenantId, @RegistrationNumber, @Model, 
                @CapacityTons, @DriverName, @DriverPhone, @FuelType, 'Available'
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.RegistrationNumber,
            request.Model,
            request.CapacityTons,
            request.DriverName,
            request.DriverPhone,
            request.FuelType
        });

        return Result<Guid>.Success(id);
    }
}
