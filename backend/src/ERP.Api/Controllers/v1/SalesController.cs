using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Application.Features.Sales;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class SalesController : ControllerBase
{
    private readonly ISender _sender;
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public SalesController(ISender sender, IDbConnectionFactory dbConnectionFactory)
    {
        _sender = sender;
        _dbConnectionFactory = dbConnectionFactory;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");

        var result = await _sender.Send(new GetSalesOrdersQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<SalesOrderDto>>.Ok(result.Value));
    }

    [HttpGet("orders/{id:guid}")]
    public async Task<IActionResult> GetOrderById(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSalesOrderByIdQuery(targetTenantId, id), cancellationToken);
        if (result.Value == null)
        {
            return NotFound(ApiResponse<SalesOrderDto?>.Fail("Sales order not found."));
        }

        return Ok(ApiResponse<SalesOrderDto>.Ok(result.Value));
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateSalesOrderCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Sales order created successfully."));
    }

    [HttpPut("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateOrder(Guid id, [FromBody] UpdateSalesOrderCommand command, CancellationToken cancellationToken)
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

        return Ok(ApiResponse<bool>.Ok(result.Value, "Sales order updated successfully."));
    }

    [HttpDelete("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] Guid? tenantId, [FromQuery] Guid? deletedBy, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetDeletedBy = deletedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

        var result = await _sender.Send(new DeleteSalesOrderCommand(targetTenantId, id, targetDeletedBy), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Sales order cancelled and deleted successfully."));
    }

    [HttpGet("quotations")]
    public async Task<IActionResult> GetQuotations([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSalesQuotationsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<SalesQuotationDto>>.Ok(result.Value));
    }

    [HttpPost("quotations")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateQuotation([FromBody] CreateSalesQuotationCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Sales quotation registered successfully."));
    }

    [HttpGet("challans")]
    public async Task<IActionResult> GetChallans([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetDeliveryChallansQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<DeliveryChallanDto>>.Ok(result.Value));
    }

    [HttpPost("challans")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager,SalesManager")]
    public async Task<IActionResult> CreateChallan([FromBody] CreateDeliveryChallanCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Delivery challan dispatched."));
    }

    // --- SALES RETURNS ---
    [HttpGet("returns")]
    public async Task<IActionResult> GetSalesReturns([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT r.""Id"", r.""TenantId"", r.""CompanyId"", r.""ReturnNumber"", r.""SalesOrderId"",
                   r.""CustomerId"", bp.""Name"" AS ""CustomerName"", r.""ReturnDate"", r.""ReturnType"",
                   r.""TotalRefund"", r.""Status"", r.""ApprovalStatus"", r.""Notes"", r.""CreatedAt""
            FROM ""salereturns"" r
            LEFT JOIN ""businesspartners"" bp ON r.""CustomerId"" = bp.""Id""
            WHERE r.""TenantId"" = @TenantId
            ORDER BY r.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<SalesReturnHeaderDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<SalesReturnHeaderDto>>.Ok(list));
    }

    [HttpPost("returns")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier")]
    public async Task<IActionResult> CreateSalesReturn([FromBody] CreateSalesReturnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""salereturns"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""ReturnNumber"", ""SalesOrderId"",
                ""CustomerId"", ""ReturnDate"", ""ReturnType"", ""TotalRefund"", ""Status"",
                ""ApprovalStatus"", ""Notes""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @ReturnNumber, @SalesOrderId,
                @CustomerId, CURRENT_TIMESTAMP, @ReturnType, @TotalRefund, 'PendingApproval',
                'PendingApproval', @Notes
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.ReturnNumber,
            req.SalesOrderId,
            req.CustomerId,
            req.ReturnType,
            req.TotalRefund,
            req.Notes
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Sales return submitted for standard approval."));
    }

    [HttpPost("returns/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> ApproveSalesReturn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""salereturns"" SET ""Status"" = 'Approved', ""ApprovalStatus"" = 'Approved' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Sales return approved and processed."));
    }

    [HttpPost("returns/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> RejectSalesReturn(Guid id, [FromBody] RejectSalesReturnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""salereturns"" SET ""Status"" = 'Rejected', ""ApprovalStatus"" = 'Rejected', ""RejectionReason"" = @Reason WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Sales return rejected."));
    }

    // --- WARRANTIES & CLAIMS ---
    [HttpGet("warranties")]
    public async Task<IActionResult> GetWarranties([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT w.""Id"", w.""TenantId"", w.""ProductId"", p.""Name"" AS ""ProductName"",
                   w.""SerialNumber"", w.""CustomerId"", bp.""Name"" AS ""CustomerName"",
                   w.""PeriodMonths"", w.""ValidStartDate"", w.""ValidEndDate"", w.""Status"", w.""Terms""
            FROM ""warranties"" w
            LEFT JOIN ""products"" p ON w.""ProductId"" = p.""Id""
            LEFT JOIN ""businesspartners"" bp ON w.""CustomerId"" = bp.""Id""
            WHERE w.""TenantId"" = @TenantId
            ORDER BY w.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<WarrantyRecordDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<WarrantyRecordDto>>.Ok(list));
    }

    [HttpGet("warranties/claims")]
    public async Task<IActionResult> GetWarrantyClaims([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT c.""Id"", c.""TenantId"", c.""WarrantyId"", w.""SerialNumber"", p.""Name"" AS ""ProductName"",
                   c.""ClaimNumber"", c.""ClaimDate"", c.""CustomerIssue"", c.""Status"",
                   c.""ApprovalStatus"", c.""Resolution"", c.""CreatedAt""
            FROM ""warrantyclaims"" c
            LEFT JOIN ""warranties"" w ON c.""WarrantyId"" = w.""Id""
            LEFT JOIN ""products"" p ON w.""ProductId"" = p.""Id""
            WHERE c.""TenantId"" = @TenantId
            ORDER BY c.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<WarrantyClaimRecordDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<WarrantyClaimRecordDto>>.Ok(list));
    }

    [HttpPost("warranties/claims")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier")]
    public async Task<IActionResult> CreateWarrantyClaim([FromBody] CreateWarrantyClaimRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""warrantyclaims"" (
                ""Id"", ""TenantId"", ""WarrantyId"", ""ClaimNumber"", ""CustomerIssue"",
                ""Status"", ""ApprovalStatus"", ""Resolution""
            ) VALUES (
                @Id, @TenantId, @WarrantyId, @ClaimNumber, @CustomerIssue,
                'Pending', 'Pending', @Resolution
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            req.WarrantyId,
            req.ClaimNumber,
            req.CustomerIssue,
            Resolution = req.Resolution ?? "Under technical assessment"
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Warranty claim registered."));
    }

    [HttpPost("warranties/claims/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> ApproveWarrantyClaim(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""warrantyclaims"" SET ""Status"" = 'Approved', ""ApprovalStatus"" = 'Approved' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Warranty claim approved."));
    }

    [HttpPost("warranties/claims/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> RejectWarrantyClaim(Guid id, [FromBody] RejectSalesReturnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""warrantyclaims"" SET ""Status"" = 'Rejected', ""ApprovalStatus"" = 'Rejected', ""RejectionReason"" = @Reason WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not covered" });
        return Ok(ApiResponse<bool>.Ok(true, "Warranty claim rejected."));
    }

    // --- SERIAL NUMBER ASSIGNMENT ON SALES / ISSUE ---
    [HttpPost("serials/assign")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,WarehouseManager")]
    public async Task<IActionResult> AssignSerialsOnSale([FromBody] AssignSerialsRequest req, [FromQuery] Guid? tenantId)
    {
        if (req.SerialNumbers == null || req.SerialNumbers.Count == 0)
            return BadRequest(ApiResponse<bool>.Fail("At least one serial number is required."));

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var cleanSerials = req.SerialNumbers.Select(s => s.Trim()).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();

        var validCount = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*) FROM ""productserialnumbers""
            WHERE ""TenantId"" = @TenantId AND ""Status"" = 'InStock'
              AND LOWER(""SerialNumber"") = ANY(@Serials);",
            new { TenantId = targetTenantId, Serials = cleanSerials.Select(s => s.ToLowerInvariant()).ToArray() });

        if (validCount != cleanSerials.Length)
            return BadRequest(ApiResponse<bool>.Fail("One or more serial numbers are not InStock or already assigned."));

        string targetStatus = string.Equals(req.TargetStatus, "Issued", StringComparison.OrdinalIgnoreCase) ? "Issued" : "Sold";
        await conn.ExecuteAsync(@"
            UPDATE ""productserialnumbers""
            SET ""Status"" = @TargetStatus
            WHERE ""TenantId"" = @TenantId AND LOWER(""SerialNumber"") = ANY(@Serials);",
            new { TenantId = targetTenantId, TargetStatus = targetStatus, Serials = cleanSerials.Select(s => s.ToLowerInvariant()).ToArray() });

        return Ok(ApiResponse<bool>.Ok(true, $"{cleanSerials.Length} serial number(s) marked as {targetStatus}."));
    }
}

public record AssignSerialsRequest(List<string> SerialNumbers, string? TargetStatus = "Sold");

public class SalesReturnHeaderDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string ReturnNumber { get; set; } = string.Empty;
    public Guid? SalesOrderId { get; set; }
    public Guid CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public DateTime ReturnDate { get; set; }
    public string ReturnType { get; set; } = "refund";
    public decimal TotalRefund { get; set; }
    public string Status { get; set; } = "Draft";
    public string ApprovalStatus { get; set; } = "Draft";
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class WarrantyRecordDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid ProductId { get; set; }
    public string? ProductName { get; set; }
    public string? SerialNumber { get; set; }
    public Guid? CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public int PeriodMonths { get; set; }
    public DateTime ValidStartDate { get; set; }
    public DateTime ValidEndDate { get; set; }
    public string Status { get; set; } = "Active";
    public string? Terms { get; set; }
}

public class WarrantyClaimRecordDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid WarrantyId { get; set; }
    public string? SerialNumber { get; set; }
    public string? ProductName { get; set; }
    public string ClaimNumber { get; set; } = string.Empty;
    public DateTime ClaimDate { get; set; }
    public string CustomerIssue { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public string ApprovalStatus { get; set; } = "Pending";
    public string? Resolution { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreateSalesReturnRequest(Guid? CompanyId, string ReturnNumber, Guid? SalesOrderId, Guid CustomerId, string ReturnType, decimal TotalRefund, string? Notes);
public record RejectSalesReturnRequest(string? Reason);
public record CreateWarrantyClaimRequest(Guid WarrantyId, string ClaimNumber, string CustomerIssue, string? Resolution);


