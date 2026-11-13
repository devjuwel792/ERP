using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Application.Features.Purchasing;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class PurchasingController : ControllerBase
{
    private readonly ISender _sender;
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public PurchasingController(ISender sender, IDbConnectionFactory dbConnectionFactory)
    {
        _sender = sender;
        _dbConnectionFactory = dbConnectionFactory;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");

        var result = await _sender.Send(new GetPurchaseOrdersQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<PurchaseOrderDto>>.Ok(result.Value));
    }

    [HttpGet("orders/{id:guid}")]
    public async Task<IActionResult> GetOrderById(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPurchaseOrderByIdQuery(targetTenantId, id), cancellationToken);
        if (result.Value == null)
        {
            return NotFound(ApiResponse<PurchaseOrderDto?>.Fail("Purchase order not found."));
        }

        return Ok(ApiResponse<PurchaseOrderDto>.Ok(result.Value));
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateOrder([FromBody] CreatePurchaseOrderCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Purchase order created successfully."));
    }

    [HttpPut("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> UpdateOrder(Guid id, [FromBody] UpdatePurchaseOrderCommand command, CancellationToken cancellationToken)
    {
        if (id != command.Id)
        {
            return BadRequest(ApiResponse<bool>.Fail("Route ID does not match command ID."));
        }

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Purchase order updated successfully."));
    }

    [HttpDelete("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] Guid? tenantId, [FromQuery] Guid? deletedBy, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetDeletedBy = deletedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

        var result = await _sender.Send(new DeletePurchaseOrderCommand(targetTenantId, id, targetDeletedBy), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Purchase order deleted successfully."));
    }

    [HttpGet("orders/{id}/three-way-match")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,Accountant")]
    public async Task<IActionResult> GetThreeWayMatch(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new ERP.Application.Features.Purchasing.Matching.PerformThreeWayMatchQuery(targetTenantId, id), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<ERP.Application.Features.Purchasing.Matching.ThreeWayMatchResultDto>.Fail(result.Error!));
        }

        return Ok(ApiResponse<ERP.Application.Features.Purchasing.Matching.ThreeWayMatchResultDto>.Ok(result.Value));
    }

    [HttpGet("requisitions")]
    public async Task<IActionResult> GetRequisitions([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPurchaseRequisitionsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<PurchaseRequisitionDto>>.Ok(result.Value));
    }

    [HttpPost("requisitions")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateRequisition([FromBody] CreatePurchaseRequisitionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Purchase requisition submitted."));
    }

    [HttpGet("grn")]
    public async Task<IActionResult> GetGrn([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetGoodsReceivedNotesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<GoodsReceivedNoteDto>>.Ok(result.Value));
    }

    [HttpPost("grn")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager,PurchaseManager")]
    public async Task<IActionResult> CreateGrn([FromBody] CreateGoodsReceivedNoteCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Goods Received Note generated."));
    }

    [HttpPost("3-way-match/audit")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant,PurchaseManager")]
    public async Task<IActionResult> Audit3WayMatch([FromBody] Audit3WayMatchRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new Audit3WayMatchCommand(targetTenantId, request.PurchaseOrderId), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "3-Way Match verified and authorized."));
    }

    // --- PURCHASE REQUISITION APPROVALS (STANDARD WORKFLOW) ---
    [HttpPost("requisitions/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> ApproveRequisition(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""purchaserequisitions"" SET ""Status"" = 'Approved' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase requisition approved."));
    }

    [HttpPost("requisitions/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> RejectRequisition(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""purchaserequisitions"" SET ""Status"" = 'Rejected', ""Notes"" = CONCAT(COALESCE(""Notes"", ''), ' [Rejection Reason: ', @Reason, ']') WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase requisition rejected."));
    }

    // --- SUPPLIER QUOTATIONS ---
    [HttpGet("quotations")]
    public async Task<IActionResult> GetQuotations([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT q.""Id"", q.""TenantId"", q.""CompanyId"", q.""QuotationNumber"", q.""RequisitionId"",
                   q.""SupplierId"", bp.""Name"" AS ""SupplierName"", q.""QuotationDate"", q.""ValidUntil"",
                   q.""SubTotal"", q.""TaxAmount"", q.""GrandTotal"", q.""Status"", q.""Notes"", q.""CreatedAt""
            FROM ""supplierquotations"" q
            LEFT JOIN ""businesspartners"" bp ON q.""SupplierId"" = bp.""Id""
            WHERE q.""TenantId"" = @TenantId
            ORDER BY q.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<SupplierQuotationHeaderDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<SupplierQuotationHeaderDto>>.Ok(list));
    }

    [HttpPost("quotations")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateQuotation([FromBody] CreateSupplierQuotationRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""supplierquotations"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""RequisitionId"",
                ""SupplierId"", ""QuotationDate"", ""ValidUntil"", ""SubTotal"", ""TaxAmount"",
                ""GrandTotal"", ""Status"", ""Notes""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @QuotationNumber, @RequisitionId,
                @SupplierId, CURRENT_TIMESTAMP, @ValidUntil, @SubTotal, @TaxAmount,
                @GrandTotal, 'Pending', @Notes
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.QuotationNumber,
            req.RequisitionId,
            req.SupplierId,
            req.ValidUntil,
            req.SubTotal,
            req.TaxAmount,
            req.GrandTotal,
            req.Notes
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Supplier quotation logged successfully."));
    }

    // --- PURCHASE RETURNS ---
    [HttpGet("returns")]
    public async Task<IActionResult> GetPurchaseReturns([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT r.""Id"", r.""TenantId"", r.""CompanyId"", r.""ReturnNumber"", r.""PurchaseOrderId"",
                   r.""SupplierId"", bp.""Name"" AS ""SupplierName"", r.""ReturnDate"", r.""ReturnType"",
                   r.""TotalAmount"", r.""Status"", r.""ApprovalStatus"", r.""Notes"", r.""CreatedAt""
            FROM ""purchasereturns"" r
            LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
            WHERE r.""TenantId"" = @TenantId
            ORDER BY r.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<PurchaseReturnHeaderDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<PurchaseReturnHeaderDto>>.Ok(list));
    }

    [HttpPost("returns")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> CreatePurchaseReturn([FromBody] CreatePurchaseReturnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""purchasereturns"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""ReturnNumber"", ""PurchaseOrderId"",
                ""SupplierId"", ""ReturnDate"", ""ReturnType"", ""TotalAmount"", ""Status"",
                ""ApprovalStatus"", ""Notes""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @ReturnNumber, @PurchaseOrderId,
                @SupplierId, CURRENT_TIMESTAMP, @ReturnType, @TotalAmount, 'PendingApproval',
                'PendingApproval', @Notes
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.ReturnNumber,
            req.PurchaseOrderId,
            req.SupplierId,
            req.ReturnType,
            req.TotalAmount,
            req.Notes
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Purchase return submitted for standard approval."));
    }

    [HttpPost("returns/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> ApproveReturn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""purchasereturns"" SET ""Status"" = 'Approved', ""ApprovalStatus"" = 'Approved' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase return approved."));
    }

    [HttpPost("returns/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> RejectReturn(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""purchasereturns"" SET ""Status"" = 'Rejected', ""ApprovalStatus"" = 'Rejected', ""RejectionReason"" = @Reason WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase return rejected."));
    }
}

public class SupplierQuotationHeaderDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string QuotationNumber { get; set; } = string.Empty;
    public Guid? RequisitionId { get; set; }
    public Guid SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public DateTime QuotationDate { get; set; }
    public DateTime? ValidUntil { get; set; }
    public decimal SubTotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal GrandTotal { get; set; }
    public string Status { get; set; } = "Pending";
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PurchaseReturnHeaderDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string ReturnNumber { get; set; } = string.Empty;
    public Guid? PurchaseOrderId { get; set; }
    public Guid SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public DateTime ReturnDate { get; set; }
    public string ReturnType { get; set; } = "refund";
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Draft";
    public string ApprovalStatus { get; set; } = "Draft";
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record Audit3WayMatchRequest(Guid PurchaseOrderId);
public record CreateSupplierQuotationRequest(Guid? CompanyId, string QuotationNumber, Guid? RequisitionId, Guid SupplierId, DateTime? ValidUntil, decimal SubTotal, decimal TaxAmount, decimal GrandTotal, string? Notes);
public record CreatePurchaseReturnRequest(Guid? CompanyId, string ReturnNumber, Guid? PurchaseOrderId, Guid SupplierId, string ReturnType, decimal TotalAmount, string? Notes);


