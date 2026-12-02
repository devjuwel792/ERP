using System.Data;
using System.Text;
using ClosedXML.Excel;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/purchasing/reports")]
public class PurchaseReportsController : ControllerBase
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public PurchaseReportsController(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    public record ReportColumnDto(string Key, string Label, string Align = "left", string Format = "text");

    public class ReportResultDto
    {
        public string ReportKey { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public List<ReportColumnDto> Columns { get; set; } = new();
        public List<Dictionary<string, object?>> Rows { get; set; } = new();
        public Dictionary<string, object?> Summary { get; set; } = new();
        public int TotalCount { get; set; }
    }

    public class ReportQueryParams
    {
        public Guid TenantId { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public Guid? BranchId { get; set; }
        public Guid? WarehouseId { get; set; }
        public Guid? SupplierId { get; set; }
        public Guid? DepartmentId { get; set; }
        public Guid? CategoryId { get; set; }
        public string? Status { get; set; }
        public string? PaymentStatus { get; set; }
        public string? Search { get; set; }
    }

    [HttpGet("{reportKey}")]
    public async Task<IActionResult> GetReport(
        string reportKey,
        [FromQuery] Guid? tenantId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] Guid? branchId,
        [FromQuery] Guid? warehouseId,
        [FromQuery] Guid? supplierId,
        [FromQuery] Guid? departmentId,
        [FromQuery] Guid? categoryId,
        [FromQuery] string? status,
        [FromQuery] string? paymentStatus,
        [FromQuery] string? search)
    {
        var q = new ReportQueryParams
        {
            TenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001"),
            FromDate = fromDate,
            ToDate = toDate,
            BranchId = branchId,
            WarehouseId = warehouseId,
            SupplierId = supplierId,
            DepartmentId = departmentId,
            CategoryId = categoryId,
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            PaymentStatus = string.IsNullOrWhiteSpace(paymentStatus) || paymentStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : paymentStatus.Trim(),
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim()
        };

        using var conn = _dbConnectionFactory.CreateConnection();
        var result = await ExecuteReportAsync(conn, reportKey.Trim().ToLowerInvariant(), q);
        if (result == null)
            return NotFound(ApiResponse<ReportResultDto>.Fail($"Report '{reportKey}' not found."));

        return Ok(ApiResponse<ReportResultDto>.Ok(result));
    }

    [HttpGet("{reportKey}/export")]
    public async Task<IActionResult> ExportReport(
        string reportKey,
        [FromQuery] string format = "xlsx",
        [FromQuery] Guid? tenantId = null,
        [FromQuery] DateTime? fromDate = null,
        [FromQuery] DateTime? toDate = null,
        [FromQuery] Guid? branchId = null,
        [FromQuery] Guid? warehouseId = null,
        [FromQuery] Guid? supplierId = null,
        [FromQuery] Guid? departmentId = null,
        [FromQuery] Guid? categoryId = null,
        [FromQuery] string? status = null,
        [FromQuery] string? paymentStatus = null,
        [FromQuery] string? search = null)
    {
        var q = new ReportQueryParams
        {
            TenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001"),
            FromDate = fromDate,
            ToDate = toDate,
            BranchId = branchId,
            WarehouseId = warehouseId,
            SupplierId = supplierId,
            DepartmentId = departmentId,
            CategoryId = categoryId,
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            PaymentStatus = string.IsNullOrWhiteSpace(paymentStatus) || paymentStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : paymentStatus.Trim(),
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim()
        };

        using var conn = _dbConnectionFactory.CreateConnection();
        var result = await ExecuteReportAsync(conn, reportKey.Trim().ToLowerInvariant(), q);
        if (result == null) return NotFound(ApiResponse<bool>.Fail($"Report '{reportKey}' not found."));

        if (format.Equals("csv", StringComparison.OrdinalIgnoreCase))
        {
            var sb = new StringBuilder();
            sb.AppendLine(string.Join(",", result.Columns.Select(c => $"\"{c.Label.Replace("\"", "\"\"")}\"")));
            foreach (var r in result.Rows)
            {
                var vals = result.Columns.Select(c =>
                {
                    r.TryGetValue(c.Key, out var v);
                    var s = Convert.ToString(v ?? "") ?? "";
                    return $"\"{s.Replace("\"", "\"\"")}\"";
                });
                sb.AppendLine(string.Join(",", vals));
            }
            return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"{reportKey}_{DateTime.UtcNow:yyyyMMdd}.csv");
        }

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add(result.Title.Length > 30 ? result.Title[..30] : result.Title);
        for (int c = 0; c < result.Columns.Count; c++)
        {
            var cell = ws.Cell(1, c + 1);
            cell.Value = result.Columns[c].Label;
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#1e3a8a");
        }
        for (int rIdx = 0; rIdx < result.Rows.Count; rIdx++)
        {
            var row = result.Rows[rIdx];
            for (int c = 0; c < result.Columns.Count; c++)
            {
                var col = result.Columns[c];
                row.TryGetValue(col.Key, out var val);
                var cell = ws.Cell(rIdx + 2, c + 1);
                if (val is decimal dec) cell.Value = dec;
                else if (val is int iVal) cell.Value = iVal;
                else if (val is long lVal) cell.Value = lVal;
                else if (val is double dVal) cell.Value = dVal;
                else cell.Value = Convert.ToString(val ?? "") ?? "";
            }
        }
        ws.Columns().AdjustToContents();
        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"{reportKey}_{DateTime.UtcNow:yyyyMMdd}.xlsx");
    }

    private static List<Dictionary<string, object?>> ToDictList(IEnumerable<dynamic> rows)
    {
        var list = new List<Dictionary<string, object?>>();
        foreach (IDictionary<string, object> row in rows)
        {
            var dict = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
            foreach (var kv in row)
            {
                dict[char.ToLowerInvariant(kv.Key[0]) + kv.Key[1..]] = kv.Value == DBNull.Value ? null : kv.Value;
            }
            list.Add(dict);
        }
        return list;
    }

    private static async Task<ReportResultDto?> ExecuteReportAsync(IDbConnection conn, string key, ReportQueryParams q)
    {
        var p = new
        {
            q.TenantId,
            q.FromDate,
            q.ToDate,
            q.BranchId,
            q.WarehouseId,
            q.SupplierId,
            q.DepartmentId,
            q.CategoryId,
            q.Status,
            q.PaymentStatus,
            q.Search
        };

        // =====================================================================
        // SECTION 1: PURCHASE OVERVIEW REPORTS (1 - 10)
        // =====================================================================
        if (key == "overview-dashboard" || key == "overview-summary")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COUNT(*) AS ""TotalBills"",
                    COALESCE(SUM(""TotalQty""), 0) AS ""TotalQty"",
                    COALESCE(SUM(""SubTotal""), 0) AS ""SubTotal"",
                    COALESCE(SUM(""TotalDiscount""), 0) AS ""TotalDiscount"",
                    COALESCE(SUM(""TotalTax""), 0) AS ""TotalTax"",
                    COALESCE(SUM(""ShippingCost""), 0) AS ""ShippingCost"",
                    COALESCE(SUM(""GrandTotal""), 0) AS ""GrandTotal"",
                    COALESCE(SUM(""PaidAmount""), 0) AS ""PaidAmount"",
                    COALESCE(SUM(""DueAmount""), 0) AS ""DueAmount""
                FROM ""purchases""
                WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR ""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR ""PurchaseDate""::date <= @ToDate::date)
                  AND (@BranchId::uuid IS NULL OR ""BranchId"" = @BranchId::uuid)
                  AND (@WarehouseId::uuid IS NULL OR ""WarehouseId"" = @WarehouseId::uuid)
                  AND (@SupplierId::uuid IS NULL OR ""SupplierId"" = @SupplierId::uuid);", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "overview-dashboard" ? "Purchase Dashboard Summary" : "Purchase Summary Report",
                Category = "1. Purchase Overview",
                Columns = new()
                {
                    new("totalBills", "Total Bills", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("subTotal", "Subtotal", "right", "currency"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("totalTax", "Tax / VAT", "right", "currency"),
                    new("shippingCost", "Shipping", "right", "currency"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                    new("paidAmount", "Paid", "right", "currency"),
                    new("dueAmount", "Due", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "overview-daily" or "overview-weekly" or "overview-monthly" or "overview-yearly" or "overview-trend" or "overview-comparison")
        {
            string periodExpr = key switch
            {
                "overview-daily" => @"TO_CHAR(""PurchaseDate"", 'YYYY-MM-DD')",
                "overview-weekly" => @"TO_CHAR(DATE_TRUNC('week', ""PurchaseDate""), 'IYYY-""W""IW')",
                "overview-yearly" => @"TO_CHAR(""PurchaseDate"", 'YYYY')",
                _ => @"TO_CHAR(""PurchaseDate"", 'YYYY-MM')"
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    {periodExpr} AS ""Period"",
                    COUNT(*) AS ""BillsCount"",
                    COALESCE(SUM(""TotalQty""), 0) AS ""TotalQty"",
                    COALESCE(SUM(""SubTotal""), 0) AS ""SubTotal"",
                    COALESCE(SUM(""TotalTax""), 0) AS ""TotalTax"",
                    COALESCE(SUM(""GrandTotal""), 0) AS ""GrandTotal"",
                    COALESCE(SUM(""PaidAmount""), 0) AS ""PaidAmount"",
                    COALESCE(SUM(""DueAmount""), 0) AS ""DueAmount""
                FROM ""purchases""
                WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR ""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR ""PurchaseDate""::date <= @ToDate::date)
                  AND (@BranchId::uuid IS NULL OR ""BranchId"" = @BranchId::uuid)
                  AND (@SupplierId::uuid IS NULL OR ""SupplierId"" = @SupplierId::uuid)
                GROUP BY {periodExpr}
                ORDER BY {periodExpr} DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "overview-daily" => "Daily Purchase Report",
                    "overview-weekly" => "Weekly Purchase Report",
                    "overview-monthly" => "Monthly Purchase Report",
                    "overview-yearly" => "Yearly Purchase Report",
                    "overview-comparison" => "Purchase Period Comparison Report",
                    _ => "Purchase Trend Report"
                },
                Category = "1. Purchase Overview",
                Columns = new()
                {
                    new("period", "Period"),
                    new("billsCount", "Bills", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("subTotal", "Subtotal", "right", "currency"),
                    new("totalTax", "Tax", "right", "currency"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                    new("paidAmount", "Paid", "right", "currency"),
                    new("dueAmount", "Due", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "overview-by-branch")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(b.""Name"", 'Head Office') AS ""BranchName"",
                    COUNT(*) AS ""BillsCount"",
                    COALESCE(SUM(p.""TotalQty""), 0) AS ""TotalQty"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""GrandTotal"",
                    COALESCE(SUM(p.""PaidAmount""), 0) AS ""PaidAmount"",
                    COALESCE(SUM(p.""DueAmount""), 0) AS ""DueAmount""
                FROM ""purchases"" p
                LEFT JOIN ""branches"" b ON p.""BranchId"" = b.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                GROUP BY COALESCE(b.""Name"", 'Head Office')
                ORDER BY ""GrandTotal"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase by Branch Report",
                Category = "1. Purchase Overview",
                Columns = new()
                {
                    new("branchName", "Branch / Office"),
                    new("billsCount", "Bills", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                    new("paidAmount", "Paid", "right", "currency"),
                    new("dueAmount", "Due", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "overview-by-department")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(NULLIF(pr.""Department"", ''), 'General') AS ""Department"",
                    COUNT(DISTINCT pr.""Id"") AS ""Requisitions"",
                    COUNT(DISTINCT po.""Id"") AS ""Orders"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""PurchasedAmount""
                FROM ""purchaserequisitions"" pr
                LEFT JOIN ""purchaseorders"" po ON po.""RequisitionId"" = pr.""Id"" AND po.""IsDeleted"" = FALSE
                LEFT JOIN ""purchases"" p ON p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE
                WHERE pr.""TenantId"" = @TenantId
                  AND (@FromDate::date IS NULL OR pr.""CreatedAt""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pr.""CreatedAt""::date <= @ToDate::date)
                GROUP BY COALESCE(NULLIF(pr.""Department"", ''), 'General')
                ORDER BY ""PurchasedAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase by Department Report",
                Category = "1. Purchase Overview",
                Columns = new()
                {
                    new("department", "Department"),
                    new("requisitions", "PR Count", "right", "number"),
                    new("orders", "PO Count", "right", "number"),
                    new("purchasedAmount", "Purchased Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =====================================================================
        // SECTION 2: PURCHASE REQUISITION REPORTS (1 - 10)
        // =====================================================================
        if (key is "pr-register" or "pr-pending" or "pr-approved" or "pr-rejected" or "pr-status" or "pr-aging")
        {
            string extraWhere = key switch
            {
                "pr-pending" => @"AND LOWER(COALESCE(pr.""Status"", '')) IN ('pending', 'pendingapproval', 'pending_approval', 'draft', 'review')",
                "pr-approved" => @"AND LOWER(COALESCE(pr.""Status"", '')) = 'approved'",
                "pr-rejected" => @"AND LOWER(COALESCE(pr.""Status"", '')) = 'rejected'",
                "pr-aging" => @"AND LOWER(COALESCE(pr.""Status"", '')) NOT IN ('approved', 'rejected', 'closed')",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    pr.""PrNumber"",
                    TO_CHAR(pr.""CreatedAt"", 'YYYY-MM-DD') AS ""PrDate"",
                    TO_CHAR(pr.""RequiredDate"", 'YYYY-MM-DD') AS ""RequiredDate"",
                    COALESCE(b.""Name"", 'Head Office') AS ""BranchName"",
                    pr.""Department"",
                    COALESCE(CONCAT(u.""FirstName"", ' ', u.""LastName""), 'System') AS ""Requester"",
                    pr.""TotalEstimatedCost"" AS ""EstimatedCost"",
                    GREATEST(0, (CURRENT_DATE - pr.""CreatedAt""::date)) AS ""AgingDays"",
                    pr.""Status""
                FROM ""purchaserequisitions"" pr
                LEFT JOIN ""branches"" b ON pr.""BranchId"" = b.""Id""
                LEFT JOIN ""users"" u ON pr.""CreatedBy"" = u.""Id""
                WHERE pr.""TenantId"" = @TenantId
                  {extraWhere}
                  AND (@Status IS NULL OR LOWER(pr.""Status"") = LOWER(@Status))
                  AND (@BranchId::uuid IS NULL OR pr.""BranchId"" = @BranchId::uuid)
                  AND (@Search IS NULL OR pr.""PrNumber"" ILIKE CONCAT('%', @Search, '%') OR pr.""Department"" ILIKE CONCAT('%', @Search, '%'))
                  AND (@FromDate::date IS NULL OR pr.""CreatedAt""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pr.""CreatedAt""::date <= @ToDate::date)
                ORDER BY pr.""CreatedAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "pr-pending" => "Pending Requisition Report",
                    "pr-approved" => "Approved Requisition Report",
                    "pr-rejected" => "Rejected Requisition Report",
                    "pr-status" => "Requisition Status Report",
                    "pr-aging" => "Requisition Aging Report",
                    _ => "Requisition Register"
                },
                Category = "2. Purchase Requisition",
                Columns = new()
                {
                    new("prNumber", "PR Number"),
                    new("prDate", "PR Date", "left", "date"),
                    new("requiredDate", "Required Date", "left", "date"),
                    new("branchName", "Branch"),
                    new("department", "Department"),
                    new("requester", "Requester"),
                    new("estimatedCost", "Est. Cost", "right", "currency"),
                    new("agingDays", "Age (Days)", "right", "number"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pr-item-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(p.""SKU"", '-') AS ""Sku"",
                    COALESCE(p.""Name"", 'Unknown') AS ""ProductName"",
                    COUNT(DISTINCT pr.""Id"") AS ""PrCount"",
                    COALESCE(SUM(prl.""Quantity""), 0) AS ""RequestedQty"",
                    COALESCE(SUM(prl.""Quantity"" * prl.""EstimatedUnitPrice""), 0) AS ""EstimatedTotal""
                FROM ""purchaserequisitionlines"" prl
                JOIN ""purchaserequisitions"" pr ON prl.""PurchaseRequisitionId"" = pr.""Id""
                LEFT JOIN ""products"" p ON prl.""ProductId"" = p.""Id""
                WHERE pr.""TenantId"" = @TenantId
                  AND (@FromDate::date IS NULL OR pr.""CreatedAt""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pr.""CreatedAt""::date <= @ToDate::date)
                GROUP BY p.""SKU"", p.""Name""
                ORDER BY ""RequestedQty"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Requisition Item-wise Report",
                Category = "2. Purchase Requisition",
                Columns = new()
                {
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("prCount", "PR Count", "right", "number"),
                    new("requestedQty", "Requested Qty", "right", "number"),
                    new("estimatedTotal", "Est. Total", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pr-department-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(NULLIF(pr.""Department"", ''), 'General') AS ""Department"",
                    COUNT(*) AS ""TotalPr"",
                    COUNT(*) FILTER (WHERE LOWER(pr.""Status"") = 'approved') AS ""ApprovedPr"",
                    COUNT(*) FILTER (WHERE LOWER(pr.""Status"") IN ('pending','pendingapproval','draft')) AS ""PendingPr"",
                    COALESCE(SUM(pr.""TotalEstimatedCost""), 0) AS ""TotalEstimatedCost""
                FROM ""purchaserequisitions"" pr
                WHERE pr.""TenantId"" = @TenantId
                  AND (@FromDate::date IS NULL OR pr.""CreatedAt""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pr.""CreatedAt""::date <= @ToDate::date)
                GROUP BY COALESCE(NULLIF(pr.""Department"", ''), 'General')
                ORDER BY ""TotalEstimatedCost"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Department-wise Requisition Report",
                Category = "2. Purchase Requisition",
                Columns = new()
                {
                    new("department", "Department"),
                    new("totalPr", "Total PR", "right", "number"),
                    new("approvedPr", "Approved", "right", "number"),
                    new("pendingPr", "Pending", "right", "number"),
                    new("totalEstimatedCost", "Est. Cost", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pr-vs-purchase")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    pr.""PrNumber"",
                    pr.""Department"",
                    pr.""TotalEstimatedCost"" AS ""EstimatedCost"",
                    COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                    COALESCE(po.""TotalAmount"", 0) AS ""PoAmount"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""BilledAmount"",
                    (pr.""TotalEstimatedCost"" - COALESCE(SUM(p.""GrandTotal""), 0)) AS ""Variance""
                FROM ""purchaserequisitions"" pr
                LEFT JOIN ""purchaseorders"" po ON po.""RequisitionId"" = pr.""Id"" AND po.""IsDeleted"" = FALSE
                LEFT JOIN ""purchases"" p ON p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE
                WHERE pr.""TenantId"" = @TenantId
                  AND (@FromDate::date IS NULL OR pr.""CreatedAt""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pr.""CreatedAt""::date <= @ToDate::date)
                GROUP BY pr.""Id"", pr.""PrNumber"", pr.""Department"", pr.""TotalEstimatedCost"", po.""PoNumber"", po.""TotalAmount""
                ORDER BY pr.""PrNumber"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Requisition vs Purchase Report",
                Category = "2. Purchase Requisition",
                Columns = new()
                {
                    new("prNumber", "PR Number"),
                    new("department", "Department"),
                    new("estimatedCost", "Est. Cost", "right", "currency"),
                    new("poNumber", "PO Number"),
                    new("poAmount", "PO Amount", "right", "currency"),
                    new("billedAmount", "Billed Amount", "right", "currency"),
                    new("variance", "Variance", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pr-approval-history")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    ah.""DocumentNumber"" AS ""PrNumber"",
                    ah.""Action"",
                    COALESCE(ah.""ActionByName"", 'System') AS ""ActionBy"",
                    TO_CHAR(ah.""ActionAt"", 'YYYY-MM-DD HH24:MI') AS ""ActionAt"",
                    COALESCE(ah.""PreviousStatus"", '-') AS ""PreviousStatus"",
                    COALESCE(ah.""NewStatus"", '-') AS ""NewStatus"",
                    COALESCE(ah.""Comments"", '-') AS ""Comments""
                FROM ""approvalhistories"" ah
                WHERE ah.""TenantId"" = @TenantId
                  AND LOWER(ah.""DocumentType"") IN ('purchaserequisition', 'pr')
                ORDER BY ah.""ActionAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Requisition Approval History",
                Category = "2. Purchase Requisition",
                Columns = new()
                {
                    new("prNumber", "PR Number"),
                    new("action", "Action"),
                    new("actionBy", "Action By"),
                    new("actionAt", "Date & Time"),
                    new("previousStatus", "Prev Status"),
                    new("newStatus", "New Status"),
                    new("comments", "Comments"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =====================================================================
        // SECTION 3: PURCHASE ORDER REPORTS (1 - 12)
        // =====================================================================
        if (key is "po-register" or "po-open" or "po-closed" or "po-pending" or "po-cancelled" or "po-overdue" or "po-delivery-status")
        {
            string extraWhere = key switch
            {
                "po-open" => @"AND LOWER(COALESCE(po.""Status"", '')) IN ('approved', 'sent', 'partial', 'partiallyreceived')",
                "po-closed" => @"AND LOWER(COALESCE(po.""Status"", '')) IN ('completed', 'received', 'closed')",
                "po-pending" => @"AND LOWER(COALESCE(po.""Status"", '')) IN ('draft', 'pending', 'pending_approval', 'review')",
                "po-cancelled" => @"AND LOWER(COALESCE(po.""Status"", '')) IN ('cancelled', 'rejected')",
                "po-overdue" => @"AND po.""ExpectedDeliveryDate"" IS NOT NULL AND po.""ExpectedDeliveryDate""::date < CURRENT_DATE AND LOWER(COALESCE(po.""Status"", '')) NOT IN ('completed', 'received', 'closed', 'cancelled', 'rejected')",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    po.""PoNumber"",
                    TO_CHAR(po.""OrderDate"", 'YYYY-MM-DD') AS ""OrderDate"",
                    TO_CHAR(po.""ExpectedDeliveryDate"", 'YYYY-MM-DD') AS ""ExpectedDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(b.""Name"", 'Head Office') AS ""BranchName"",
                    COALESCE((SELECT SUM(pol.""Quantity"") FROM ""purchaseorderlines"" pol WHERE pol.""PurchaseOrderId"" = po.""Id""), 0) AS ""OrderedQty"",
                    COALESCE((SELECT SUM(pol.""ReceivedQuantity"") FROM ""purchaseorderlines"" pol WHERE pol.""PurchaseOrderId"" = po.""Id""), 0) AS ""ReceivedQty"",
                    po.""TotalAmount"",
                    po.""Status""
                FROM ""purchaseorders"" po
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                LEFT JOIN ""branches"" b ON po.""BranchId"" = b.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE
                  {extraWhere}
                  AND (@Status IS NULL OR LOWER(po.""Status"") = LOWER(@Status))
                  AND (@SupplierId::uuid IS NULL OR po.""SupplierId"" = @SupplierId::uuid)
                  AND (@BranchId::uuid IS NULL OR po.""BranchId"" = @BranchId::uuid)
                  AND (@Search IS NULL OR po.""PoNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
                  AND (@FromDate::date IS NULL OR po.""OrderDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR po.""OrderDate""::date <= @ToDate::date)
                ORDER BY po.""OrderDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "po-open" => "Open Purchase Order Report",
                    "po-closed" => "Closed Purchase Order Report",
                    "po-pending" => "Pending Purchase Order Report",
                    "po-cancelled" => "Cancelled Purchase Order Report",
                    "po-overdue" => "Overdue Purchase Order Report",
                    "po-delivery-status" => "PO Delivery Status Report",
                    _ => "Purchase Order Register"
                },
                Category = "3. Purchase Order",
                Columns = new()
                {
                    new("poNumber", "PO Number"),
                    new("orderDate", "Order Date", "left", "date"),
                    new("expectedDate", "Expected Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("branchName", "Branch"),
                    new("orderedQty", "Ordered Qty", "right", "number"),
                    new("receivedQty", "Received Qty", "right", "number"),
                    new("totalAmount", "Total Amount", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "po-item-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    po.""PoNumber"",
                    COALESCE(p.""SKU"", '-') AS ""Sku"",
                    COALESCE(p.""Name"", 'Unknown') AS ""ProductName"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    pol.""Quantity"" AS ""OrderedQty"",
                    pol.""ReceivedQuantity"" AS ""ReceivedQty"",
                    pol.""UnitPrice"",
                    pol.""TotalLineAmount"" AS ""TotalAmount""
                FROM ""purchaseorderlines"" pol
                JOIN ""purchaseorders"" po ON pol.""PurchaseOrderId"" = po.""Id""
                LEFT JOIN ""products"" p ON pol.""ProductId"" = p.""Id""
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE
                  AND (@SupplierId::uuid IS NULL OR po.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR po.""OrderDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR po.""OrderDate""::date <= @ToDate::date)
                ORDER BY po.""OrderDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "PO Item-wise Report",
                Category = "3. Purchase Order",
                Columns = new()
                {
                    new("poNumber", "PO Number"),
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("supplierName", "Supplier"),
                    new("orderedQty", "Ordered", "right", "number"),
                    new("receivedQty", "Received", "right", "number"),
                    new("unitPrice", "Unit Price", "right", "currency"),
                    new("totalAmount", "Total", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "po-supplier-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", 'Unknown') AS ""SupplierName"",
                    COUNT(*) AS ""PoCount"",
                    COALESCE(SUM(po.""TotalAmount""), 0) AS ""TotalAmount""
                FROM ""purchaseorders"" po
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR po.""OrderDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR po.""OrderDate""::date <= @ToDate::date)
                GROUP BY COALESCE(bp.""Name"", 'Unknown')
                ORDER BY ""TotalAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier-wise PO Report",
                Category = "3. Purchase Order",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("poCount", "PO Count", "right", "number"),
                    new("totalAmount", "Total PO Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "po-vs-grn")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    po.""PoNumber"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(SUM(pol.""Quantity""), 0) AS ""OrderedQty"",
                    COALESCE(SUM(pol.""ReceivedQuantity""), 0) AS ""ReceivedQty"",
                    (COALESCE(SUM(pol.""Quantity""), 0) - COALESCE(SUM(pol.""ReceivedQuantity""), 0)) AS ""PendingQty"",
                    po.""TotalAmount"" AS ""PoAmount"",
                    po.""Status""
                FROM ""purchaseorders"" po
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                LEFT JOIN ""purchaseorderlines"" pol ON pol.""PurchaseOrderId"" = po.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE
                GROUP BY po.""Id"", po.""PoNumber"", bp.""Name"", po.""TotalAmount"", po.""Status""
                ORDER BY po.""OrderDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "PO vs GRN Report",
                Category = "3. Purchase Order",
                Columns = new()
                {
                    new("poNumber", "PO Number"),
                    new("supplierName", "Supplier"),
                    new("orderedQty", "Ordered", "right", "number"),
                    new("receivedQty", "Received", "right", "number"),
                    new("pendingQty", "Pending", "right", "number"),
                    new("poAmount", "PO Amount", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "po-amendment-history" or "po-approval-history")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    ah.""DocumentNumber"" AS ""PoNumber"",
                    ah.""Action"",
                    COALESCE(ah.""ActionByName"", 'System') AS ""ActionBy"",
                    TO_CHAR(ah.""ActionAt"", 'YYYY-MM-DD HH24:MI') AS ""ActionAt"",
                    COALESCE(ah.""PreviousStatus"", '-') AS ""PreviousStatus"",
                    COALESCE(ah.""NewStatus"", '-') AS ""NewStatus"",
                    COALESCE(ah.""Comments"", '-') AS ""Comments""
                FROM ""approvalhistories"" ah
                WHERE ah.""TenantId"" = @TenantId
                  AND LOWER(ah.""DocumentType"") IN ('purchaseorder', 'po')
                ORDER BY ah.""ActionAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "po-amendment-history" ? "PO Amendment History" : "PO Approval History",
                Category = "3. Purchase Order",
                Columns = new()
                {
                    new("poNumber", "PO Number"),
                    new("action", "Action"),
                    new("actionBy", "User"),
                    new("actionAt", "Date & Time"),
                    new("previousStatus", "Prev Status"),
                    new("newStatus", "New Status"),
                    new("comments", "Notes"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =====================================================================
        // SECTION 4: GOODS RECEIVING / GRN REPORTS (1 - 12)
        // =====================================================================
        if (key is "grn-register" or "grn-daily" or "grn-pending" or "grn-partial")
        {
            string extraWhere = key switch
            {
                "grn-pending" => @"AND LOWER(COALESCE(grn.""Status"", '')) IN ('draft', 'pending')",
                "grn-partial" => @"AND (LOWER(COALESCE(grn.""InspectionStatus"", '')) = 'partialpass' OR grn.""TotalRejectedQty"" > 0)",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    grn.""GrnNumber"",
                    TO_CHAR(grn.""ReceivedDate"", 'YYYY-MM-DD') AS ""ReceivedDate"",
                    COALESCE(po.""PoNumber"", 'Direct') AS ""PoNumber"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    grn.""TotalReceivedQty"" AS ""DeliveredQty"",
                    grn.""TotalAcceptedQty"" AS ""AcceptedQty"",
                    grn.""TotalRejectedQty"" AS ""RejectedQty"",
                    grn.""GrandTotal"",
                    grn.""InspectionStatus"",
                    grn.""Status""
                FROM ""goodsreceivednotes"" grn
                LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
                LEFT JOIN ""warehouses"" w ON grn.""WarehouseId"" = w.""Id""
                LEFT JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                  {extraWhere}
                  AND (@Status IS NULL OR LOWER(grn.""Status"") = LOWER(@Status))
                  AND (@SupplierId::uuid IS NULL OR grn.""SupplierId"" = @SupplierId::uuid)
                  AND (@WarehouseId::uuid IS NULL OR grn.""WarehouseId"" = @WarehouseId::uuid)
                  AND (@FromDate::date IS NULL OR grn.""ReceivedDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR grn.""ReceivedDate""::date <= @ToDate::date)
                ORDER BY grn.""ReceivedDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "grn-daily" => "Daily GRN Report",
                    "grn-pending" => "Pending GRN Report",
                    "grn-partial" => "Partial Receiving Report",
                    _ => "GRN Register"
                },
                Category = "4. Goods Receiving (GRN)",
                Columns = new()
                {
                    new("grnNumber", "GRN #"),
                    new("receivedDate", "Date", "left", "date"),
                    new("poNumber", "PO #"),
                    new("supplierName", "Supplier"),
                    new("warehouseName", "Warehouse"),
                    new("deliveredQty", "Delivered", "right", "number"),
                    new("acceptedQty", "Accepted", "right", "number"),
                    new("rejectedQty", "Rejected", "right", "number"),
                    new("grandTotal", "Total", "right", "currency"),
                    new("inspectionStatus", "QC"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "grn-item-wise" or "grn-excess" or "grn-short" or "grn-damaged" or "grn-rejected" or "grn-po-variance")
        {
            string extraWhere = key switch
            {
                "grn-excess" => @"AND l.""DeliveredQuantity"" > l.""OrderedQuantity"" AND l.""OrderedQuantity"" > 0",
                "grn-short" => @"AND l.""DeliveredQuantity"" < l.""OrderedQuantity"" AND l.""OrderedQuantity"" > 0",
                "grn-damaged" => @"AND COALESCE(l.""DamagedQuantity"", 0) > 0",
                "grn-rejected" => @"AND COALESCE(l.""RejectedQuantity"", 0) > 0",
                "grn-po-variance" => @"AND l.""OrderedQuantity"" > 0 AND l.""AcceptedQuantity"" <> l.""OrderedQuantity""",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    grn.""GrnNumber"",
                    TO_CHAR(grn.""ReceivedDate"", 'YYYY-MM-DD') AS ""ReceivedDate"",
                    COALESCE(p.""Name"", '-') AS ""ProductName"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    l.""OrderedQuantity"" AS ""OrderedQty"",
                    l.""DeliveredQuantity"" AS ""DeliveredQty"",
                    l.""AcceptedQuantity"" AS ""AcceptedQty"",
                    l.""RejectedQuantity"" AS ""RejectedQty"",
                    l.""DamagedQuantity"" AS ""DamagedQty"",
                    (l.""AcceptedQuantity"" - l.""OrderedQuantity"") AS ""VarianceQty"",
                    COALESCE(l.""LineTotal"", l.""AcceptedQuantity"" * l.""UnitCost"") AS ""LineTotal""
                FROM ""goodsreceivednotelines"" l
                JOIN ""goodsreceivednotes"" grn ON l.""GoodsReceivedNoteId"" = grn.""Id""
                LEFT JOIN ""products"" p ON l.""ProductId"" = p.""Id""
                LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                  {extraWhere}
                  AND (@SupplierId::uuid IS NULL OR grn.""SupplierId"" = @SupplierId::uuid)
                  AND (@WarehouseId::uuid IS NULL OR grn.""WarehouseId"" = @WarehouseId::uuid)
                  AND (@FromDate::date IS NULL OR grn.""ReceivedDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR grn.""ReceivedDate""::date <= @ToDate::date)
                ORDER BY grn.""ReceivedDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "grn-excess" => "Excess Receiving Report",
                    "grn-short" => "Short Receiving Report",
                    "grn-damaged" => "Damaged Goods Report",
                    "grn-rejected" => "Rejected Goods Report",
                    "grn-po-variance" => "PO vs GRN Variance Report",
                    _ => "Item-wise Receiving Report"
                },
                Category = "4. Goods Receiving (GRN)",
                Columns = new()
                {
                    new("grnNumber", "GRN #"),
                    new("receivedDate", "Date", "left", "date"),
                    new("productName", "Product"),
                    new("supplierName", "Supplier"),
                    new("orderedQty", "Ordered", "right", "number"),
                    new("deliveredQty", "Delivered", "right", "number"),
                    new("acceptedQty", "Accepted", "right", "number"),
                    new("rejectedQty", "Rejected", "right", "number"),
                    new("damagedQty", "Damaged", "right", "number"),
                    new("varianceQty", "Variance", "right", "number"),
                    new("lineTotal", "Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "grn-supplier-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COUNT(*) AS ""GrnCount"",
                    COALESCE(SUM(grn.""TotalAcceptedQty""), 0) AS ""AcceptedQty"",
                    COALESCE(SUM(grn.""TotalRejectedQty""), 0) AS ""RejectedQty"",
                    COALESCE(SUM(grn.""GrandTotal""), 0) AS ""TotalValue""
                FROM ""goodsreceivednotes"" grn
                LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                GROUP BY COALESCE(bp.""Name"", '-')
                ORDER BY ""TotalValue"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier-wise Receiving Report",
                Category = "4. Goods Receiving (GRN)",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("grnCount", "GRN Count", "right", "number"),
                    new("acceptedQty", "Accepted Qty", "right", "number"),
                    new("rejectedQty", "Rejected Qty", "right", "number"),
                    new("totalValue", "Total Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "grn-warehouse-receiving")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    COUNT(*) AS ""GrnCount"",
                    COALESCE(SUM(grn.""TotalAcceptedQty""), 0) AS ""AcceptedQty"",
                    COALESCE(SUM(grn.""TotalRejectedQty""), 0) AS ""RejectedQty"",
                    COALESCE(SUM(grn.""GrandTotal""), 0) AS ""TotalValue""
                FROM ""goodsreceivednotes"" grn
                LEFT JOIN ""warehouses"" w ON grn.""WarehouseId"" = w.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                GROUP BY COALESCE(w.""Name"", 'Main Warehouse')
                ORDER BY ""TotalValue"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Warehouse Receiving Report",
                Category = "4. Goods Receiving (GRN)",
                Columns = new()
                {
                    new("warehouseName", "Warehouse"),
                    new("grnCount", "GRN Count", "right", "number"),
                    new("acceptedQty", "Accepted Qty", "right", "number"),
                    new("rejectedQty", "Rejected Qty", "right", "number"),
                    new("totalValue", "Total Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        return null;
    }
}
