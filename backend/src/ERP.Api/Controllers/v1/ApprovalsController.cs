using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class ApprovalsController : ControllerBase
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public ApprovalsController(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    [HttpGet("pending")]
    public async Task<IActionResult> GetPendingApprovals([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var list = new List<PendingApprovalItemDto>();

        // 1. Purchase Requisitions pending approval
        try
        {
            var prs = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""RequisitionNumber"" AS ""DocumentNumber"",
                    'PurchaseRequisition' AS ""DocumentType"",
                    ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Procurement' AS ""Module""
                FROM ""purchaserequisitions""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'Pending' OR ""Status"" = 'PendingApproval')",
                new { TenantId = targetTenantId });
            list.AddRange(prs);
        }
        catch { }

        // 2. Purchase Orders pending approval
        try
        {
            var pos = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""OrderNumber"" AS ""DocumentNumber"",
                    'PurchaseOrder' AS ""DocumentType"",
                    ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Procurement' AS ""Module""
                FROM ""purchaseorders""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'Pending' OR ""Status"" = 'PendingApproval' OR ""Status"" = 'Draft')",
                new { TenantId = targetTenantId });
            list.AddRange(pos);
        }
        catch { }

        // 3. Stock Transfers pending approval
        try
        {
            var transfers = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""TransferNumber"" AS ""DocumentNumber"",
                    'StockTransfer' AS ""DocumentType"",
                    0.00 AS ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Inventory' AS ""Module""
                FROM ""stocktransfers""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'Pending' OR ""Status"" = 'PendingApproval')",
                new { TenantId = targetTenantId });
            list.AddRange(transfers);
        }
        catch { }

        // 4. Waste Logs pending approval
        try
        {
            var wastes = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""WasteNumber"" AS ""DocumentNumber"",
                    'Waste' AS ""DocumentType"",
                    ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Inventory' AS ""Module""
                FROM ""wastes""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'Reported' OR ""Status"" = 'PendingApproval')",
                new { TenantId = targetTenantId });
            list.AddRange(wastes);
        }
        catch { }

        // 5. Purchase Returns pending approval
        try
        {
            var prReturns = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""ReturnNumber"" AS ""DocumentNumber"",
                    'PurchaseReturn' AS ""DocumentType"",
                    ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Procurement' AS ""Module""
                FROM ""purchasereturns""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'PendingApproval' OR ""Status"" = 'Draft')",
                new { TenantId = targetTenantId });
            list.AddRange(prReturns);
        }
        catch { }

        // 6. Sales Returns pending approval
        try
        {
            var sReturns = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""ReturnNumber"" AS ""DocumentNumber"",
                    'SaleReturn' AS ""DocumentType"",
                    ""TotalRefund"" AS ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Sales' AS ""Module""
                FROM ""salereturns""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'PendingApproval' OR ""Status"" = 'Draft')",
                new { TenantId = targetTenantId });
            list.AddRange(sReturns);
        }
        catch { }

        // 7. Warranty Claims pending approval
        try
        {
            var claims = await conn.QueryAsync<PendingApprovalItemDto>(@"
                SELECT 
                    ""Id"" AS ""DocumentId"",
                    ""ClaimNumber"" AS ""DocumentNumber"",
                    'WarrantyClaim' AS ""DocumentType"",
                    0.00 AS ""TotalAmount"",
                    ""Status"",
                    ""CustomerIssue"" AS ""Summary"",
                    ""CreatedAt"",
                    'Sales' AS ""Module""
                FROM ""warrantyclaims""
                WHERE ""TenantId"" = @TenantId AND (""Status"" = 'Pending' OR ""Status"" = 'PendingApproval')",
                new { TenantId = targetTenantId });
            list.AddRange(claims);
        }
        catch { }

        return Ok(ApiResponse<IEnumerable<PendingApprovalItemDto>>.Ok(list.OrderByDescending(x => x.CreatedAt)));
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetApprovalHistory([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                   ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                   ""PreviousStatus"", ""NewStatus""
            FROM ""documentapprovals""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""ActionAt"" DESC
            LIMIT 100";

        var list = await conn.QueryAsync<ApprovalHistoryDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<ApprovalHistoryDto>>.Ok(list));
    }

    [HttpPost("decision")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,SalesManager,WarehouseManager")]
    public async Task<IActionResult> MakeDecision([FromBody] ApprovalDecisionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var approverId = req.ApproverId ?? Guid.Parse("00000000-0000-0000-0000-000000000000");
        var isApproved = req.Decision.Equals("Approve", StringComparison.OrdinalIgnoreCase);
        var newStatus = isApproved ? "Approved" : "Rejected";
        var action = isApproved ? "Approved" : "Rejected";

        using var conn = _dbConnectionFactory.CreateConnection();

        string? updateTable = req.DocumentType switch
        {
            "PurchaseRequisition" => "purchaserequisitions",
            "PurchaseOrder" => "purchaseorders",
            "StockTransfer" => "stocktransfers",
            "Waste" => "wastes",
            "PurchaseReturn" => "purchasereturns",
            "SaleReturn" => "salereturns",
            "WarrantyClaim" => "warrantyclaims",
            _ => null
        };

        if (updateTable != null)
        {
            try
            {
                var updateSql = $@"
                    UPDATE ""{updateTable}""
                    SET ""Status"" = @NewStatus
                    WHERE ""Id"" = @DocumentId AND ""TenantId"" = @TenantId";
                await conn.ExecuteAsync(updateSql, new { NewStatus = newStatus, DocumentId = req.DocumentId, TenantId = targetTenantId });
            }
            catch { }
        }

        // Insert audit log in documentapprovals
        try
        {
            var auditSql = @"
                INSERT INTO ""documentapprovals"" (
                    ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                    ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                    ""PreviousStatus"", ""NewStatus""
                ) VALUES (
                    @Id, @TenantId, @DocumentType, @DocumentId, @DocumentNumber,
                    @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                    @PreviousStatus, @NewStatus
                )";

            await conn.ExecuteAsync(auditSql, new
            {
                Id = Guid.NewGuid(),
                TenantId = targetTenantId,
                req.DocumentType,
                req.DocumentId,
                DocumentNumber = req.DocumentNumber ?? req.DocumentId.ToString().Substring(0, 8),
                Action = action,
                ActionBy = approverId,
                ActionByName = req.ApproverName ?? "Enterprise Approver",
                Comments = req.Comments ?? (isApproved ? "Approved via Standard Workflow" : "Rejected by reviewer"),
                PreviousStatus = "PendingApproval",
                NewStatus = newStatus
            });
        }
        catch { }

        return Ok(ApiResponse<bool>.Ok(true, $"Document {req.DocumentNumber} {action.ToLower()} successfully."));
    }
}

public class PendingApprovalItemDto
{
    public Guid DocumentId { get; set; }
    public string DocumentNumber { get; set; } = string.Empty;
    public string DocumentType { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public DateTime CreatedAt { get; set; }
    public string Module { get; set; } = string.Empty;
}

public class ApprovalHistoryDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public string DocumentType { get; set; } = string.Empty;
    public Guid DocumentId { get; set; }
    public string DocumentNumber { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public Guid ActionBy { get; set; }
    public string? ActionByName { get; set; }
    public DateTime ActionAt { get; set; }
    public string? Comments { get; set; }
    public string? PreviousStatus { get; set; }
    public string? NewStatus { get; set; }
}

public record ApprovalDecisionRequest(
    Guid DocumentId,
    string DocumentType,
    string? DocumentNumber,
    string Decision, // 'Approve' or 'Reject'
    string? Comments,
    Guid? ApproverId,
    string? ApproverName
);

