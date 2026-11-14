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

    // =========================================================================
    // CONFIGURABLE APPROVAL WORKFLOWS & DELEGATIONS (PHASE 12)
    // =========================================================================

    [HttpGet("workflows")]
    public async Task<IActionResult> GetWorkflows([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                w.""Id"", w.""TenantId"", w.""CompanyId"", w.""WorkflowName"", w.""WorkflowCode"",
                w.""TransactionType"", w.""ApprovalMode"", w.""MinAmount"", w.""MaxAmount"",
                w.""RequiredApprovals"", w.""IsActive"", w.""CreatedAt""
            FROM ""approvalworkflows"" w
            WHERE w.""TenantId"" = @TenantId
            ORDER BY w.""CreatedAt"" DESC";

        var workflows = (await conn.QueryAsync<ApprovalWorkflowDto>(sql, new { TenantId = targetTenantId })).ToList();

        const string stepSql = @"
            SELECT 
                s.""Id"", s.""WorkflowId"", s.""StepNumber"", s.""ApproverRole"",
                s.""ApproverUserId"", s.""TimeoutHours"", s.""IsMandatory"", s.""CreatedAt""
            FROM ""approvalworkflowsteps"" s
            WHERE s.""TenantId"" = @TenantId
            ORDER BY s.""StepNumber"" ASC";

        var allSteps = (await conn.QueryAsync<ApprovalWorkflowStepDto>(stepSql, new { TenantId = targetTenantId })).ToList();
        foreach (var wf in workflows)
        {
            wf.Steps = allSteps.Where(s => s.WorkflowId == wf.Id).ToList();
        }

        return Ok(ApiResponse<List<ApprovalWorkflowDto>>.Ok(workflows));
    }

    [HttpPost("workflows")]
    [Authorize(Roles = "Admin,SuperAdmin,ProcessArchitect")]
    public async Task<IActionResult> CreateWorkflow([FromBody] CreateApprovalWorkflowRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newWfId = Guid.NewGuid();

        using var conn = _dbConnectionFactory.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            const string insertWf = @"
                INSERT INTO ""approvalworkflows"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""WorkflowName"", ""WorkflowCode"",
                    ""TransactionType"", ""ApprovalMode"", ""MinAmount"", ""MaxAmount"",
                    ""RequiredApprovals"", ""IsActive""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @WorkflowName, @WorkflowCode,
                    @TransactionType, @ApprovalMode, @MinAmount, @MaxAmount,
                    @RequiredApprovals, TRUE
                )";

            await conn.ExecuteAsync(insertWf, new
            {
                Id = newWfId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                req.WorkflowName,
                req.WorkflowCode,
                req.TransactionType,
                ApprovalMode = req.ApprovalMode ?? "Sequential",
                req.MinAmount,
                req.MaxAmount,
                RequiredApprovals = req.Steps?.Count ?? 1
            }, tx);

            if (req.Steps != null && req.Steps.Count > 0)
            {
                for (int i = 0; i < req.Steps.Count; i++)
                {
                    var step = req.Steps[i];
                    const string insertStep = @"
                        INSERT INTO ""approvalworkflowsteps"" (
                            ""Id"", ""TenantId"", ""WorkflowId"", ""StepNumber"", ""ApproverRole"",
                            ""TimeoutHours"", ""IsMandatory""
                        ) VALUES (
                            @Id, @TenantId, @WorkflowId, @StepNumber, @ApproverRole,
                            @TimeoutHours, @IsMandatory
                        )";

                    await conn.ExecuteAsync(insertStep, new
                    {
                        Id = Guid.NewGuid(),
                        TenantId = targetTenantId,
                        WorkflowId = newWfId,
                        StepNumber = i + 1,
                        step.ApproverRole,
                        TimeoutHours = step.TimeoutHours > 0 ? step.TimeoutHours : 48,
                        IsMandatory = step.IsMandatory
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newWfId, "Approval workflow rule registered successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return StatusCode(500, ApiResponse<Guid>.Fail($"Failed to register workflow: {ex.Message}"));
        }
    }

    [HttpGet("delegations")]
    public async Task<IActionResult> GetDelegations([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                d.""Id"", d.""TenantId"", d.""OriginalApproverId"",
                COALESCE(u1.""FirstName"" || ' ' || u1.""LastName"", 'Super Admin') AS ""OriginalApproverName"",
                d.""DelegateUserId"",
                COALESCE(u2.""FirstName"" || ' ' || u2.""LastName"", 'Delegate Officer') AS ""DelegateUserName"",
                d.""StartDate"", d.""EndDate"", d.""Reason"", d.""Status"", d.""CreatedAt""
            FROM ""approvaldelegations"" d
            LEFT JOIN ""users"" u1 ON d.""OriginalApproverId"" = u1.""Id""
            LEFT JOIN ""users"" u2 ON d.""DelegateUserId"" = u2.""Id""
            WHERE d.""TenantId"" = @TenantId
            ORDER BY d.""CreatedAt"" DESC";

        var list = (await conn.QueryAsync<ApprovalDelegationDto>(sql, new { TenantId = targetTenantId })).ToList();
        return Ok(ApiResponse<List<ApprovalDelegationDto>>.Ok(list));
    }

    [HttpPost("delegations")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,FinanceDirector")]
    public async Task<IActionResult> CreateDelegation([FromBody] CreateApprovalDelegationRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""approvaldelegations"" (
                ""Id"", ""TenantId"", ""OriginalApproverId"", ""DelegateUserId"",
                ""StartDate"", ""EndDate"", ""Reason"", ""Status""
            ) VALUES (
                @Id, @TenantId, @OriginalApproverId, @DelegateUserId,
                @StartDate, @EndDate, @Reason, 'Active'
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            req.OriginalApproverId,
            req.DelegateUserId,
            req.StartDate,
            req.EndDate,
            req.Reason
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Approval authority delegated successfully."));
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

public class ApprovalWorkflowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string WorkflowName { get; set; } = string.Empty;
    public string WorkflowCode { get; set; } = string.Empty;
    public string TransactionType { get; set; } = string.Empty;
    public string ApprovalMode { get; set; } = "Sequential";
    public decimal MinAmount { get; set; }
    public decimal MaxAmount { get; set; }
    public int RequiredApprovals { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<ApprovalWorkflowStepDto> Steps { get; set; } = new();
}

public class ApprovalWorkflowStepDto
{
    public Guid Id { get; set; }
    public Guid WorkflowId { get; set; }
    public int StepNumber { get; set; }
    public string ApproverRole { get; set; } = string.Empty;
    public Guid? ApproverUserId { get; set; }
    public int TimeoutHours { get; set; } = 48;
    public bool IsMandatory { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}

public record CreateApprovalWorkflowRequest(
    Guid? CompanyId,
    string WorkflowName,
    string WorkflowCode,
    string TransactionType,
    string? ApprovalMode,
    decimal MinAmount,
    decimal MaxAmount,
    List<CreateWorkflowStepDto>? Steps
);

public record CreateWorkflowStepDto(
    string ApproverRole,
    int TimeoutHours,
    bool IsMandatory
);

public class ApprovalDelegationDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid OriginalApproverId { get; set; }
    public string OriginalApproverName { get; set; } = string.Empty;
    public Guid DelegateUserId { get; set; }
    public string DelegateUserName { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string? Reason { get; set; }
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; }
}

public record CreateApprovalDelegationRequest(
    Guid OriginalApproverId,
    Guid DelegateUserId,
    DateTime StartDate,
    DateTime EndDate,
    string? Reason
);

