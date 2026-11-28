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
                    ""PrNumber"" AS ""DocumentNumber"",
                    'PurchaseRequisition' AS ""DocumentType"",
                    COALESCE(""TotalEstimatedCost"", 0) AS ""TotalAmount"",
                    ""Status"",
                    ""Notes"" AS ""Summary"",
                    ""CreatedAt"",
                    'Procurement' AS ""Module""
                FROM ""purchaserequisitions""
                WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND (""Status"" = 'Pending' OR ""Status"" = 'PendingApproval' OR ""Status"" = 'UnderReview')",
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

    // =========================================================================
    // CENTRAL APPROVAL HUB & REQUISITION APPROVAL SCREEN (IMAGES 1 & 2)
    // =========================================================================

    [HttpGet("summary")]
    public async Task<IActionResult> GetApprovalHubSummary([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        int prCount = 0, poCount = 0, rfqCount = 0, billCount = 0, retCount = 0, quoteCount = 0, csCount = 0;
        int shipmentCount = 0, paymentCount = 0, clearInvCount = 0, prDemandCount = 0;
        int soCount = 0, sqCount = 0, srCount = 0, scCount = 0;
        int expCount = 0, ftCount = 0, budgetCount = 0, jvCount = 0;
        int attCount = 0, leaveCount = 0, payrollCount = 0;
        int stockAdjCount = 0, invReqCount = 0, trfReturnCount = 0;
        int prodOrderCount = 0;

        // Procurement & Purchase queries
        try { prCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchaserequisitions"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Status"" IN ('Pending', 'PendingApproval')", new { TenantId = targetTenantId }); } catch { }
        try { poCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchaseorders"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Status"" IN ('Pending', 'PendingApproval', 'Draft')", new { TenantId = targetTenantId }); } catch { }
        try { rfqCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""requestforquotations"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Status"" IN ('Draft', 'Published', 'Pending', 'PendingApproval', 'UnderReview')", new { TenantId = targetTenantId }); } catch { }
        try { billCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""PurchaseStatus"" IN ('pending', 'PendingApproval')", new { TenantId = targetTenantId }); } catch { }
        try { retCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchasereturns"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Status"" IN ('Draft', 'PendingApproval')", new { TenantId = targetTenantId }); } catch { }
        try { quoteCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""supplierquotations"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Status"" IN ('Draft', 'Pending')", new { TenantId = targetTenantId }); } catch { }
        try { csCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""comparativestatements"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('Draft', 'Pending', 'PendingApproval', 'UnderReview', 'Under Review')", new { TenantId = targetTenantId }); } catch { }
        try { shipmentCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""goodsreceivednotes"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('Draft', 'Pending', 'Inspecting')", new { TenantId = targetTenantId }); } catch { }
        try { paymentCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchasepayments"" WHERE ""TenantId"" = @TenantId", new { TenantId = targetTenantId }); } catch { }
        try { clearInvCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""PaymentStatus"" IN ('due', 'partial')", new { TenantId = targetTenantId }); } catch { }
        try { prDemandCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""purchaserequisitions"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Status"" = 'Draft'", new { TenantId = targetTenantId }); } catch { }

        // Sales queries
        try { soCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""salesorders"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('Pending', 'PendingApproval', 'Draft')", new { TenantId = targetTenantId }); } catch { }
        try { sqCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""salesquotations"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('Pending', 'Draft')", new { TenantId = targetTenantId }); } catch { }
        try { srCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""salereturns"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('PendingApproval', 'Draft')", new { TenantId = targetTenantId }); } catch { }
        try { scCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""sales"" WHERE ""TenantId"" = @TenantId AND ""PaymentStatus"" IN ('due', 'partial')", new { TenantId = targetTenantId }); } catch { }

        // Finance & Account queries
        try { expCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""expenses"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('Pending', 'Draft')", new { TenantId = targetTenantId }); } catch { }
        try { ftCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""fundtransfers"" WHERE ""TenantId"" = @TenantId AND ""Status"" IN ('Pending', 'Draft')", new { TenantId = targetTenantId }); } catch { }
        try { budgetCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""budgets"" WHERE ""TenantId"" = @TenantId", new { TenantId = targetTenantId }); } catch { }
        try { jvCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""journalvouchers"" WHERE ""TenantId"" = @TenantId", new { TenantId = targetTenantId }); } catch { }

        // HR queries
        try { attCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""attendancerecords"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Pending'", new { TenantId = targetTenantId }); } catch { }
        try { leaveCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""leaverequests"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Pending'", new { TenantId = targetTenantId }); } catch { }
        try { payrollCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""payrolls"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Draft'", new { TenantId = targetTenantId }); } catch { }

        // Inventory queries
        try { stockAdjCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""stockadjustments"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Pending'", new { TenantId = targetTenantId }); } catch { }
        try { invReqCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""stocktransfers"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Pending'", new { TenantId = targetTenantId }); } catch { }
        try { trfReturnCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""stocktransfers"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'PendingReturn'", new { TenantId = targetTenantId }); } catch { }

        // Production queries
        try { prodOrderCount = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""productionorders"" WHERE ""TenantId"" = @TenantId AND ""Status"" = 'Pending'", new { TenantId = targetTenantId }); } catch { }

        var hubData = new List<ApprovalHubCategoryDto>
        {
            new("PURCHASE APPROVAL", new List<ApprovalHubCardDto>
            {
                new("purchase-orders", "Purchase Order Approval", poCount, "/purchasing/orders", "FileText", poCount > 0 ? "red" : "green"),
                new("purchase-bills", "Purchase Bill Approval", billCount, "/purchasing/purchases", "DollarSign", billCount > 0 ? "red" : "green"),
                new("rfq-tenders", "RFQ Approval", rfqCount, "/purchasing/rfqs", "HelpCircle", rfqCount > 0 ? "blue" : "green"),
                new("purchase-returns", "Purchase Return Approval", retCount, "/purchasing/returns", "RotateCcw", retCount > 0 ? "red" : "green"),
                new("purchase-requisitions", "Purchase Requisition Approval", prCount, "/approvals/purchase-requisitions", "CheckSquare", prCount > 0 ? "blue" : "green", IsHighlighted: true),
                new("quotation-entries", "Quotation Entry Approval", quoteCount, "/purchasing/quotations", "FileSpreadsheet", quoteCount > 0 ? "red" : "green"),
                new("shipments", "Shipment Approval", shipmentCount, "/purchasing/grn", "Truck", shipmentCount > 0 ? "red" : "green"),
                new("payments", "Payment Approval", paymentCount, "/purchasing/payments", "CreditCard", paymentCount > 0 ? "red" : "green"),
                new("purchase-clear-invoice", "Purchase Clear Invoice Approval", clearInvCount, "/purchasing/purchases", "FileCheck", clearInvCount > 0 ? "red" : "green"),
                new("purchase-demand", "Purchase Demand", prDemandCount, "/purchase-requisitions", "TrendingUp", prDemandCount > 0 ? "red" : "green"),
                new("advance-cs", "Advance Comparative Statement Approval", csCount, "/purchasing/advance-comparative-statement", "BarChart2", csCount > 0 ? "red" : "green")
            }),
            new("SALES APPROVAL", new List<ApprovalHubCardDto>
            {
                new("sales-orders", "Sales Order Approval", soCount, "/sales/orders", "ShoppingBag", soCount > 0 ? "red" : "green"),
                new("sales-quotations", "Sales Quotation Approval", sqCount, "/sales/quotations", "FileText", sqCount > 0 ? "red" : "green"),
                new("sales-returns", "Sales Return Approval", srCount, "/sales/returns", "CornerDownLeft", srCount > 0 ? "red" : "green"),
                new("sales-collection", "Sales Collection & Bill Approval", scCount, "/sales/invoices", "DollarSign", scCount > 0 ? "red" : "green"),
                new("point-redeem", "Point Redeem Approval", 0, "#", "Award", "green"),
                new("schedule-delivery", "Schedule Delivery Approval", 0, "#", "Calendar", "green"),
                new("credit-limit", "Credit Limit Approval", 0, "#", "ShieldAlert", "green"),
                new("clear-invoice", "Clear Invoice Approval", 0, "#", "CheckCircle", "green"),
                new("proforma-invoice", "Proforma Invoice", 0, "#", "File", "green"),
                new("export-sales-orders", "Export Sales Order", 0, "#", "Globe", "green"),
                new("export-sales-schedule", "Export Sales Schedule Approval", 0, "#", "Clock", "green"),
                new("export-sales-lc", "Export Sales Lc Fees Approval", 0, "#", "Anchor", "green")
            }),
            new("ACCOUNT APPROVAL", new List<ApprovalHubCardDto>
            {
                new("expense-advance", "Expense/Advance Approval", expCount, "/finance/expenses", "CreditCard", expCount > 0 ? "red" : "green"),
                new("fund-transfer", "Fund Transfer Approval", ftCount, "/finance/transfers", "Send", ftCount > 0 ? "red" : "green"),
                new("budget-approval", "Budget Approval", budgetCount, "/finance/budgets", "PieChart", budgetCount > 0 ? "red" : "green"),
                new("journal-voucher", "Journal Voucher", jvCount, "/finance/vouchers", "BookOpen", jvCount > 0 ? "red" : "green"),
                new("financial-budget", "Financial Budget Approval", 0, "/finance/budgets", "Target", "green"),
                new("overhead-costing", "Overhead Costing Approval", 0, "#", "Percent", "green"),
                new("gl-merge", "GL Merge Approval", 0, "/finance/general-ledger", "GitMerge", "green"),
                new("fund-transfer-out", "Fund Transfer Out Approval", 0, "/finance/transfers", "ArrowUpRight", "green"),
                new("chart-of-accounts", "Chart Of Account Approval", 0, "/finance/chart-of-accounts", "Layers", "green")
            }),
            new("HR APPROVAL", new List<ApprovalHubCardDto>
            {
                new("attendance-register", "Attendance Register Approval", attCount, "/hrm/attendance", "Clock", attCount > 0 ? "red" : "green"),
                new("employee-leave", "Employee Leave Approval", leaveCount, "/hrm/leaves", "Calendar", leaveCount > 0 ? "red" : "green"),
                new("employee-movement", "Employee Movement Approval", 0, "#", "UserCheck", "green"),
                new("employee-attendance", "Employee Attendance Approval", 0, "/hrm/attendance", "CheckCheck", "green"),
                new("employee-overtime", "Employee Over Time Approval", 0, "#", "Watch", "green"),
                new("salary-sheet", "Salary Sheet Approval", payrollCount, "/hrm/payroll", "FileSpreadsheet", payrollCount > 0 ? "red" : "green"),
                new("separation-approval", "Separation Approval", 0, "#", "UserX", "green"),
                new("bonus-approval", "Bonus Approval", 0, "#", "Gift", "green"),
                new("employee-increment", "Employee Increment Approval", 0, "#", "TrendingUp", "green"),
                new("service-approval", "Service Approval", 0, "#", "Briefcase", "green"),
                new("promotion-approval", "Promotion Approval", 0, "#", "Award", "green"),
                new("salary-advice", "Salary Advice Approval", 0, "/hrm/payroll", "CreditCard", "green"),
                new("bonus-advice", "Bonus Advice Approval", 0, "#", "CheckSquare", "green")
            }),
            new("INVENTORY APPROVAL", new List<ApprovalHubCardDto>
            {
                new("stock-adjustment", "Stock Adjustment Approval", stockAdjCount, "/inventory/adjustments", "Sliders", stockAdjCount > 0 ? "red" : "green"),
                new("inventory-requisition", "Inventory Requisition Approval", invReqCount, "/inventory/requisitions", "Inbox", invReqCount > 0 ? "red" : "green"),
                new("item-conversion", "Inventory Item Conversion Approval", 0, "#", "RefreshCw", "green"),
                new("transfer-request", "Transfer Request Approval", 0, "/inventory/transfers", "Repeat", "green"),
                new("transfer-return", "Transfer Return Approval", trfReturnCount, "/inventory/transfers", "CornerUpLeft", trfReturnCount > 0 ? "red" : "green"),
                new("audit-config", "Audit Config Approval", 0, "#", "Settings", "green"),
                new("audit-approval", "Audit Approval", 0, "#", "CheckCheck", "green")
            }),
            new("ASSET APPROVAL", new List<ApprovalHubCardDto>
            {
                new("asset-revaluation", "Asset Revaluation Approval", 0, "#", "Activity", "green")
            }),
            new("PRODUCTION APPROVAL", new List<ApprovalHubCardDto>
            {
                new("production-order", "Production Order Approval", prodOrderCount, "/manufacturing/orders", "Tool", prodOrderCount > 0 ? "red" : "green"),
                new("sample-design", "Sample Design Approval", 0, "#", "Layers", "green"),
                new("contract-manufacturing", "Contract Manufacturing Approval", 0, "#", "Cpu", "green"),
                new("formulation-setup", "Formulation Setup", 0, "#", "Filter", "green"),
                new("dairy-production", "Dairy Production Approval", 0, "#", "Package", "green"),
                new("production-entry", "Production Entry Approval", 0, "#", "CheckCircle", "green")
            })
        };

        return Ok(ApiResponse<List<ApprovalHubCategoryDto>>.Ok(hubData));
    }

    [HttpGet("requisitions")]
    public async Task<IActionResult> GetRequisitionApprovals(
        [FromQuery] string? office,
        [FromQuery] Guid? supplierId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        [FromQuery] Guid? tenantId = null)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var conditions = new List<string> { @"pr.""TenantId"" = @TenantId", @"pr.""IsDeleted"" = FALSE" };
        var param = new DynamicParameters();
        param.Add("TenantId", targetTenantId);

        if (!string.IsNullOrWhiteSpace(office) && !office.Equals("All", StringComparison.OrdinalIgnoreCase) && !office.Equals("Office", StringComparison.OrdinalIgnoreCase))
        {
            conditions.Add(@"b.""Name"" ILIKE @Office");
            param.Add("Office", $"%{office}%");
        }

        if (fromDate.HasValue)
        {
            conditions.Add(@"COALESCE(pr.""RequisitionDate"", pr.""CreatedAt"") >= @FromDate");
            param.Add("FromDate", fromDate.Value.ToUniversalTime());
        }

        if (toDate.HasValue)
        {
            conditions.Add(@"COALESCE(pr.""RequisitionDate"", pr.""CreatedAt"") <= @ToDate");
            param.Add("ToDate", toDate.Value.ToUniversalTime().AddDays(1).AddSeconds(-1));
        }

        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            conditions.Add(@"pr.""Status"" ILIKE @Status");
            param.Add("Status", status);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            conditions.Add(@"(pr.""PrNumber"" ILIKE @Search OR COALESCE(pr.""Department"", '') ILIKE @Search OR COALESCE(pr.""Notes"", '') ILIKE @Search)");
            param.Add("Search", $"%{search}%");
        }

        var whereClause = string.Join(" AND ", conditions);

        var countSql = $@"
            SELECT COUNT(1)
            FROM ""purchaserequisitions"" pr
            LEFT JOIN ""branches"" b ON pr.""BranchId"" = b.""Id""
            WHERE {whereClause}";
        var totalCount = await conn.ExecuteScalarAsync<int>(countSql, param);

        param.Add("Limit", pageSize > 0 ? pageSize : 15);
        param.Add("Offset", Math.Max(0, (page - 1) * pageSize));

        var querySql = $@"
            SELECT 
                pr.""Id"",
                pr.""PrNumber"" AS ""RequisitionCode"",
                COALESCE(b.""Name"", 'MGM Head Office') AS ""Office"",
                COALESCE(pr.""RequisitionDate"", pr.""CreatedAt"") AS ""Date"",
                'Employee' AS ""UserType"",
                COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), 'Enterprise Admin') AS ""User"",
                COALESCE(d.""Name"", pr.""Department"", 'Procurement Dept') AS ""BuyerName"",
                COALESCE(pr.""TotalEstimatedCost"", 0.00) AS ""Budget"",
                COALESCE(pr.""Notes"", '') AS ""Remarks"",
                pr.""Status"",
                COALESCE(pr.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(pr.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                pr.""CurrentApproverRole"",
                COALESCE(pr.""TotalEstimatedCost"", 0.00) AS ""EstimatedTotalAmount"",
                (SELECT COUNT(1) FROM ""purchaserequisitionlines"" WHERE ""PurchaseRequisitionId"" = pr.""Id"") AS ""ItemsCount""
            FROM ""purchaserequisitions"" pr
            LEFT JOIN ""branches"" b ON pr.""BranchId"" = b.""Id""
            LEFT JOIN ""departments"" d ON pr.""DepartmentId"" = d.""Id""
            LEFT JOIN ""users"" u ON (pr.""RequestedBy"" = u.""Id"" OR pr.""CreatedBy"" = u.""Id"")
            WHERE {whereClause}
            ORDER BY COALESCE(pr.""RequisitionDate"", pr.""CreatedAt"") DESC
            LIMIT @Limit OFFSET @Offset";

        var items = (await conn.QueryAsync<RequisitionApprovalRowDto>(querySql, param)).ToList();

        var result = new ApprovalPagedResult<RequisitionApprovalRowDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };

        return Ok(ApiResponse<ApprovalPagedResult<RequisitionApprovalRowDto>>.Ok(result));
    }

    [HttpPost("requisitions/bulk-action")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager")]
    public async Task<IActionResult> RequisitionBulkAction([FromBody] RequisitionBulkActionRequest req, [FromQuery] Guid? tenantId)
    {
        if (req.RequisitionIds == null || req.RequisitionIds.Count == 0)
        {
            return BadRequest(ApiResponse<int>.Fail("No requisition rows were selected for this action."));
        }

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var reviewerId = req.ReviewerId ?? Guid.Parse("00000000-0000-0000-0000-000000000000");
        var reviewerName = req.ReviewerName ?? User.Identity?.Name ?? "Purchase Approver";
        var actionLower = req.Action.ToLowerInvariant();

        var userRoles = User.Claims
            .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .ToList();
        bool isAdmin = userRoles.Any(r => r.Equals("Admin", StringComparison.OrdinalIgnoreCase) || r.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase));

        using var conn = _dbConnectionFactory.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            int affected = 0;
            int stepForwardedCount = 0;
            int finalApprovedCount = 0;

            var prs = (await conn.QueryAsync<dynamic>(@"
                SELECT ""Id"", ""PrNumber"", ""Status"", ""ApprovalWorkflowId"",
                       COALESCE(""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                       COALESCE(""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                       ""CurrentApproverRole""
                FROM ""purchaserequisitions""
                WHERE ""TenantId"" = @TenantId AND ""Id"" = ANY(@Ids) AND ""IsDeleted"" = FALSE",
                new { TenantId = targetTenantId, Ids = req.RequisitionIds.ToArray() }, tx)).ToList();

            foreach (var pr in prs)
            {
                Guid reqId = pr.Id;
                string prevStatus = (string?)pr.Status ?? "Pending";
                int currentStep = (int)pr.CurrentApprovalStep;
                int totalSteps = (int)pr.TotalApprovalSteps;
                Guid? workflowId = pr.ApprovalWorkflowId;
                string? requiredRole = pr.CurrentApproverRole;

                if (actionLower == "approve")
                {
                    if (!isAdmin && !string.IsNullOrWhiteSpace(requiredRole) && !userRoles.Any(r => r.Equals(requiredRole, StringComparison.OrdinalIgnoreCase)))
                    {
                        tx.Rollback();
                        return BadRequest(ApiResponse<int>.Fail($"Requisition {(string?)pr.PrNumber}: Step {currentStep}/{totalSteps} requires role {requiredRole}."));
                    }

                    string newStatus;
                    int nextStep = currentStep;
                    string? nextRole = null;
                    string comment;

                    if (currentStep < totalSteps)
                    {
                        nextStep = currentStep + 1;
                        if (workflowId.HasValue)
                        {
                            nextRole = await conn.ExecuteScalarAsync<string?>(@"
                                SELECT ""ApproverRole""
                                FROM ""approvalworkflowsteps""
                                WHERE ""WorkflowId"" = @WorkflowId AND ""TenantId"" = @TenantId AND ""StepNumber"" = @StepNumber
                                LIMIT 1",
                                new { WorkflowId = workflowId.Value, TenantId = targetTenantId, StepNumber = nextStep }, tx);
                        }
                        nextRole ??= nextStep == totalSteps ? "PurchaseManager" : "Admin";
                        newStatus = "UnderReview";
                        stepForwardedCount++;
                        comment = req.Comments ?? $"Step {currentStep}/{totalSteps} approved; forwarded to {nextRole}.";
                    }
                    else
                    {
                        newStatus = "Approved";
                        finalApprovedCount++;
                        comment = req.Comments ?? $"Final approval completed (Step {currentStep}/{totalSteps}).";
                    }

                    affected += await conn.ExecuteAsync(@"
                        UPDATE ""purchaserequisitions""
                        SET ""Status"" = @NewStatus,
                            ""CurrentApprovalStep"" = @NextStep,
                            ""CurrentApproverRole"" = @NextRole,
                            ""UpdatedAt"" = CURRENT_TIMESTAMP
                        WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
                        new { NewStatus = newStatus, NextStep = nextStep, NextRole = nextRole, Id = reqId, TenantId = targetTenantId }, tx);

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""documentapprovals"" (
                            ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                            ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                            ""PreviousStatus"", ""NewStatus""
                        ) VALUES (
                            gen_random_uuid(), @TenantId, 'PurchaseRequisition', @DocumentId, @DocumentNumber,
                            @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                            @PreviousStatus, @NewStatus
                        )", new
                    {
                        TenantId = targetTenantId,
                        DocumentId = reqId,
                        DocumentNumber = (string?)pr.PrNumber ?? reqId.ToString()[..8],
                        Action = newStatus == "Approved" ? "Approve" : "StepApproved",
                        ActionBy = reviewerId,
                        ActionByName = reviewerName,
                        Comments = comment,
                        PreviousStatus = prevStatus,
                        NewStatus = newStatus
                    }, tx);
                }
                else
                {
                    var newStatus = actionLower switch
                    {
                        "review" => "UnderReview",
                        "reject" => "Rejected",
                        _ => "UnderReview"
                    };

                    affected += await conn.ExecuteAsync(@"
                        UPDATE ""purchaserequisitions""
                        SET ""Status"" = @NewStatus,
                            ""UpdatedAt"" = CURRENT_TIMESTAMP
                        WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
                        new { NewStatus = newStatus, Id = reqId, TenantId = targetTenantId }, tx);

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""documentapprovals"" (
                            ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                            ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                            ""PreviousStatus"", ""NewStatus""
                        ) VALUES (
                            gen_random_uuid(), @TenantId, 'PurchaseRequisition', @DocumentId, @DocumentNumber,
                            @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                            @PreviousStatus, @NewStatus
                        )", new
                    {
                        TenantId = targetTenantId,
                        DocumentId = reqId,
                        DocumentNumber = (string?)pr.PrNumber ?? reqId.ToString()[..8],
                        Action = req.Action,
                        ActionBy = reviewerId,
                        ActionByName = reviewerName,
                        Comments = req.Comments ?? $"Bulk {req.Action} processed for requisition #{(string?)pr.PrNumber}",
                        PreviousStatus = prevStatus,
                        NewStatus = newStatus
                    }, tx);
                }
            }

            tx.Commit();
            var summaryMsg = actionLower == "approve"
                ? $"{stepForwardedCount} forwarded to next approval layer, {finalApprovedCount} final approved."
                : $"{affected} requisitions updated.";
            return Ok(ApiResponse<int>.Ok(affected, summaryMsg));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return StatusCode(500, ApiResponse<int>.Fail($"Bulk action failed: {ex.Message}"));
        }
    }
}

public record ApprovalHubCategoryDto(string Category, List<ApprovalHubCardDto> Cards);
public record ApprovalHubCardDto(string Key, string Title, int Count, string Route, string Icon, string Color, bool IsHighlighted = false);

public class RequisitionApprovalRowDto
{
    public Guid Id { get; set; }
    public string RequisitionCode { get; set; } = string.Empty;
    public string Office { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public string UserType { get; set; } = string.Empty;
    public string User { get; set; } = string.Empty;
    public string BuyerName { get; set; } = string.Empty;
    public decimal Budget { get; set; }
    public string Remarks { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int CurrentApprovalStep { get; set; } = 1;
    public int TotalApprovalSteps { get; set; } = 1;
    public string? CurrentApproverRole { get; set; }
    public decimal EstimatedTotalAmount { get; set; }
    public int ItemsCount { get; set; }
}

public record RequisitionBulkActionRequest(
    List<Guid> RequisitionIds,
    string Action,
    string? Comments,
    Guid? ReviewerId,
    string? ReviewerName
);

public class ApprovalPagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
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

