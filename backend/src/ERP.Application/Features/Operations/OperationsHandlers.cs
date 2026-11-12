using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Logistics;
using ERP.Domain.Entities.SupportAndLegal;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Operations;

public record GetConsignmentsQuery(Guid TenantId) : IRequest<Result<IEnumerable<Consignment>>>;

public record CreateConsignmentCommand(
    Guid TenantId,
    string TrackingCode,
    Guid? SalesOrderId,
    string DestinationCity
) : IRequest<Result<Guid>>;

public record CreateSupportTicketCommand(
    Guid TenantId,
    string TicketNumber,
    string Subject,
    string CustomerName,
    string? CustomerEmail,
    string Priority,
    string Channel
) : IRequest<Result<Guid>>;

public record UploadDocumentMetadataCommand(
    Guid TenantId,
    string Title,
    string Folder,
    string FileName,
    int FileSizeKb,
    string? OcrTags,
    string UploadedBy
) : IRequest<Result<Guid>>;

public class OperationsHandlers :
    IRequestHandler<GetConsignmentsQuery, Result<IEnumerable<Consignment>>>,
    IRequestHandler<CreateConsignmentCommand, Result<Guid>>,
    IRequestHandler<CreateSupportTicketCommand, Result<Guid>>,
    IRequestHandler<UploadDocumentMetadataCommand, Result<Guid>>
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

    public async Task<Result<Guid>> Handle(UploadDocumentMetadataCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""dmsdocuments"" (
                ""Id"", ""TenantId"", ""Title"", ""Folder"", ""FileName"", 
                ""FileSizeKb"", ""Version"", ""OcrTags"", ""UploadedBy"", ""UploadedAt"", ""Status""
            ) VALUES (
                @Id, @TenantId, @Title, @Folder, @FileName, 
                @FileSizeKb, '1.0', @OcrTags, @UploadedBy, CURRENT_TIMESTAMP, 'Active'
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
}
