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

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var kpi = await conn.QuerySingleAsync(@"
            SELECT
                COALESCE((SELECT SUM(""GrandTotal"") FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE), 0) AS ""TotalPurchase"",
                COALESCE((SELECT SUM(""DueAmount"") FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE), 0) AS ""Outstanding"",
                COALESCE((SELECT COUNT(*) FROM ""businesspartners"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Type"" IN (2, 3)), 0) AS ""TotalSuppliers"",
                COALESCE((SELECT COUNT(*) FROM ""purchaseorders"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Status"" IN ('Draft', 'Pending', 'Approved')), 0) AS ""PendingPurchaseOrders"";",
            new { TenantId = targetTenantId });

        var monthlyTrend = (await conn.QueryAsync(@"
            SELECT TO_CHAR(""PurchaseDate"", 'YYYY-MM') AS ""label"", COALESCE(SUM(""GrandTotal""), 0) AS ""value"", COUNT(*) AS ""count""
            FROM ""purchases""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            GROUP BY TO_CHAR(""PurchaseDate"", 'YYYY-MM')
            ORDER BY ""label"" ASC
            LIMIT 12;", new { TenantId = targetTenantId })).ToList();

        var categoryWise = (await conn.QueryAsync(@"
            SELECT COALESCE(pc.""Name"", 'Uncategorized') AS ""label"", COALESCE(SUM(pi.""Total""), 0) AS ""value""
            FROM ""purchaseitems"" pi
            JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
            LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
            LEFT JOIN ""productcategories"" pc ON prod.""CategoryId"" = pc.""Id""
            WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
            GROUP BY pc.""Name""
            ORDER BY ""value"" DESC
            LIMIT 8;", new { TenantId = targetTenantId })).ToList();

        var supplierWise = (await conn.QueryAsync(@"
            SELECT COALESCE(bp.""Name"", 'Unknown') AS ""label"", COALESCE(SUM(p.""GrandTotal""), 0) AS ""value""
            FROM ""purchases"" p
            LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
            GROUP BY bp.""Name""
            ORDER BY ""value"" DESC
            LIMIT 8;", new { TenantId = targetTenantId })).ToList();

        var purchaseVsReturn = (await conn.QueryAsync(@"
            SELECT 'Purchases' AS ""label"", COALESCE(SUM(""GrandTotal""), 0) AS ""value""
            FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            UNION ALL
            SELECT 'Returns' AS ""label"", COALESCE(SUM(""TotalAmount""), 0) AS ""value""
            FROM ""purchasereturns"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { TenantId = targetTenantId })).ToList();

        var paidVsUnpaid = (await conn.QueryAsync(@"
            SELECT COALESCE(""PaymentStatus"", 'Unpaid') AS ""label"", COALESCE(SUM(""GrandTotal""), 0) AS ""value""
            FROM ""purchases""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            GROUP BY ""PaymentStatus""
            ORDER BY ""value"" DESC;", new { TenantId = targetTenantId })).ToList();

        var top10Items = (await conn.QueryAsync(@"
            SELECT COALESCE(prod.""Name"", 'Unknown') AS ""label"", COALESCE(SUM(pi.""Quantity""), 0) AS ""qty"", COALESCE(SUM(pi.""Total""), 0) AS ""value""
            FROM ""purchaseitems"" pi
            JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
            LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
            WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
            GROUP BY prod.""Name""
            ORDER BY ""value"" DESC
            LIMIT 10;", new { TenantId = targetTenantId })).ToList();

        var branchWise = (await conn.QueryAsync(@"
            SELECT COALESCE(b.""Name"", 'Main Branch') AS ""label"", COALESCE(SUM(p.""GrandTotal""), 0) AS ""value""
            FROM ""purchases"" p
            LEFT JOIN ""branches"" b ON p.""BranchId"" = b.""Id""
            WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
            GROUP BY b.""Name""
            ORDER BY ""value"" DESC;", new { TenantId = targetTenantId })).ToList();

        var expenseBreakdown = (await conn.QueryAsync(@"
            SELECT 'Goods Subtotal' AS ""label"", COALESCE(SUM(""SubTotal""), 0) AS ""value"" FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            UNION ALL
            SELECT 'Tax / VAT' AS ""label"", COALESCE(SUM(""TotalTax""), 0) AS ""value"" FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            UNION ALL
            SELECT 'Shipping / Freight' AS ""label"", COALESCE(SUM(""ShippingCost""), 0) AS ""value"" FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            UNION ALL
            SELECT 'Discount' AS ""label"", COALESCE(SUM(""TotalDiscount""), 0) AS ""value"" FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { TenantId = targetTenantId })).ToList();

        return Ok(ApiResponse<object>.Ok(new
        {
            kpi,
            charts = new
            {
                monthlyTrend,
                categoryWise,
                supplierWise,
                purchaseVsReturn,
                paidVsUnpaid,
                top10Items,
                branchWise,
                expenseBreakdown
            }
        }));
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

        // =====================================================================
        // SECTION 5: SUPPLIER REPORTS (1 - 12)
        // =====================================================================
        if (key is "sup-list" or "sup-inactive")
        {
            string extraWhere = key == "sup-inactive" ? @"AND COALESCE(bp.""IsActive"", TRUE) = FALSE" : "";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    bp.""Code"",
                    bp.""Name"" AS ""SupplierName"",
                    COALESCE(bp.""Phone"", '-') AS ""Phone"",
                    COALESCE(bp.""Email"", '-') AS ""Email"",
                    COALESCE(bp.""CreditLimit"", 0) AS ""CreditLimit"",
                    COALESCE(bp.""CreditDays"", 0) AS ""CreditDays"",
                    COALESCE((SELECT SUM(p.""DueAmount"") FROM ""purchases"" p WHERE p.""SupplierId"" = bp.""Id"" AND p.""IsDeleted"" = FALSE), 0) AS ""Outstanding"",
                    CASE WHEN COALESCE(bp.""IsActive"", TRUE) THEN 'Active' ELSE 'Inactive' END AS ""Status""
                FROM ""businesspartners"" bp
                WHERE bp.""TenantId"" = @TenantId AND COALESCE(bp.""IsDeleted"", FALSE) = FALSE
                  AND bp.""Type"" IN (2, 3)
                  {extraWhere}
                  AND (@Search IS NULL OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR bp.""Code"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY bp.""Name"" ASC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "sup-inactive" ? "Inactive Supplier Report" : "Supplier Directory List",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("code", "Code"),
                    new("supplierName", "Supplier"),
                    new("phone", "Phone"),
                    new("email", "Email"),
                    new("creditLimit", "Credit Limit", "right", "currency"),
                    new("creditDays", "Credit Days", "right", "number"),
                    new("outstanding", "Outstanding", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "sup-purchase-history")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""InvoiceNo"",
                    TO_CHAR(p.""PurchaseDate"", 'YYYY-MM-DD') AS ""PurchaseDate"",
                    p.""TotalQty"",
                    p.""GrandTotal"",
                    p.""PaidAmount"",
                    p.""DueAmount"",
                    p.""PaymentStatus""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Purchase History",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("totalQty", "Qty", "right", "number"),
                    new("grandTotal", "Total", "right", "currency"),
                    new("paidAmount", "Paid", "right", "currency"),
                    new("dueAmount", "Due", "right", "currency"),
                    new("paymentStatus", "Payment"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "sup-purchase-summary" or "sup-outstanding")
        {
            string havingClause = key == "sup-outstanding" ? @"HAVING COALESCE(SUM(p.""DueAmount""), 0) > 0" : "";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    COALESCE(bp.""Name"", 'Unknown') AS ""SupplierName"",
                    COUNT(p.""Id"") AS ""BillsCount"",
                    COALESCE(SUM(p.""TotalQty""), 0) AS ""TotalQty"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""TotalPurchased"",
                    COALESCE(SUM(p.""PaidAmount""), 0) AS ""TotalPaid"",
                    COALESCE(SUM(p.""DueAmount""), 0) AS ""TotalDue""
                FROM ""businesspartners"" bp
                LEFT JOIN ""purchases"" p ON p.""SupplierId"" = bp.""Id"" AND p.""IsDeleted"" = FALSE
                WHERE bp.""TenantId"" = @TenantId AND COALESCE(bp.""IsDeleted"", FALSE) = FALSE
                  AND bp.""Type"" IN (2, 3)
                GROUP BY bp.""Id"", bp.""Name""
                {havingClause}
                ORDER BY ""TotalDue"" DESC, ""TotalPurchased"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "sup-outstanding" ? "Supplier Outstanding Report" : "Supplier-wise Purchase Summary",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("billsCount", "Bills", "right", "number"),
                    new("totalQty", "Qty", "right", "number"),
                    new("totalPurchased", "Total Purchased", "right", "currency"),
                    new("totalPaid", "Total Paid", "right", "currency"),
                    new("totalDue", "Outstanding Due", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "sup-payment-history")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    TO_CHAR(pp.""PaymentDate"", 'YYYY-MM-DD') AS ""PaymentDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(p.""InvoiceNo"", 'Advance/Unallocated') AS ""InvoiceNo"",
                    pp.""PaymentMethod"",
                    COALESCE(pp.""ReferenceNo"", '-') AS ""ReferenceNo"",
                    pp.""Amount"",
                    COALESCE(pp.""Note"", '-') AS ""Note""
                FROM ""purchasepayments"" pp
                LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
                LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id""
                WHERE pp.""TenantId"" = @TenantId
                  AND (@SupplierId::uuid IS NULL OR pp.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR pp.""PaymentDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pp.""PaymentDate""::date <= @ToDate::date)
                ORDER BY pp.""PaymentDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Payment History",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("paymentDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("invoiceNo", "Invoice #"),
                    new("paymentMethod", "Method"),
                    new("referenceNo", "Reference #"),
                    new("amount", "Amount", "right", "currency"),
                    new("note", "Note"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "sup-ledger")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT * FROM (
                    SELECT
                        TO_CHAR(p.""PurchaseDate"", 'YYYY-MM-DD') AS ""TxnDate"",
                        COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                        'Purchase Bill' AS ""TxnType"",
                        p.""InvoiceNo"" AS ""RefNo"",
                        p.""GrandTotal"" AS ""CreditPayable"",
                        0::numeric AS ""DebitPaid""
                    FROM ""purchases"" p
                    LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                    WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                      AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                    UNION ALL
                    SELECT
                        TO_CHAR(pp.""PaymentDate"", 'YYYY-MM-DD') AS ""TxnDate"",
                        COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                        CONCAT('Payment (', pp.""PaymentMethod"", ')') AS ""TxnType"",
                        COALESCE(pp.""ReferenceNo"", '-') AS ""RefNo"",
                        0::numeric AS ""CreditPayable"",
                        pp.""Amount"" AS ""DebitPaid""
                    FROM ""purchasepayments"" pp
                    LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
                    WHERE pp.""TenantId"" = @TenantId
                      AND (@SupplierId::uuid IS NULL OR pp.""SupplierId"" = @SupplierId::uuid)
                    UNION ALL
                    SELECT
                        TO_CHAR(r.""ReturnDate"", 'YYYY-MM-DD') AS ""TxnDate"",
                        COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                        'Purchase Return' AS ""TxnType"",
                        r.""ReturnNumber"" AS ""RefNo"",
                        0::numeric AS ""CreditPayable"",
                        r.""TotalAmount"" AS ""DebitPaid""
                    FROM ""purchasereturns"" r
                    LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                    WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                      AND LOWER(COALESCE(r.""Status"", '')) = 'approved'
                      AND (@SupplierId::uuid IS NULL OR r.""SupplierId"" = @SupplierId::uuid)
                ) ledger
                ORDER BY ""TxnDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Ledger",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("txnDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("txnType", "Transaction Type"),
                    new("refNo", "Reference #"),
                    new("creditPayable", "Bill (Cr)", "right", "currency"),
                    new("debitPaid", "Paid/Return (Dr)", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "sup-performance" or "sup-delivery-performance" or "sup-rating")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COUNT(DISTINCT po.""Id"") AS ""TotalOrders"",
                    COUNT(DISTINCT grn.""Id"") AS ""TotalDeliveries"",
                    COALESCE(SUM(grn.""TotalAcceptedQty""), 0) AS ""AcceptedQty"",
                    COALESCE(SUM(grn.""TotalRejectedQty""), 0) AS ""RejectedQty"",
                    ROUND(CASE WHEN COALESCE(SUM(grn.""TotalReceivedQty""), 0) > 0
                        THEN (COALESCE(SUM(grn.""TotalAcceptedQty""), 0) * 100.0 / SUM(grn.""TotalReceivedQty""))
                        ELSE 100 END, 2) AS ""QualityScorePct""
                FROM ""businesspartners"" bp
                LEFT JOIN ""purchaseorders"" po ON po.""SupplierId"" = bp.""Id"" AND po.""IsDeleted"" = FALSE
                LEFT JOIN ""goodsreceivednotes"" grn ON grn.""SupplierId"" = bp.""Id"" AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                WHERE bp.""TenantId"" = @TenantId AND COALESCE(bp.""IsDeleted"", FALSE) = FALSE
                  AND bp.""Type"" IN (2, 3)
                GROUP BY bp.""Id"", bp.""Name""
                ORDER BY ""TotalOrders"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "sup-delivery-performance" => "Supplier Delivery Performance",
                    "sup-rating" => "Supplier Rating Report",
                    _ => "Supplier Performance Report"
                },
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("totalOrders", "Orders", "right", "number"),
                    new("totalDeliveries", "GRN Count", "right", "number"),
                    new("acceptedQty", "Accepted", "right", "number"),
                    new("rejectedQty", "Rejected", "right", "number"),
                    new("qualityScorePct", "Quality %", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "sup-price-comparison")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(p.""Name"", '-') AS ""ProductName"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    sq.""QuotationNumber"",
                    sqi.""Quantity"",
                    sqi.""UnitPrice"" AS ""UnitCost"",
                    sqi.""TotalPrice"",
                    sq.""Status""
                FROM ""supplierquotationitems"" sqi
                JOIN ""supplierquotations"" sq ON sqi.""QuotationId"" = sq.""Id""
                LEFT JOIN ""products"" p ON sqi.""ProductId"" = p.""Id""
                LEFT JOIN ""businesspartners"" bp ON sq.""SupplierId"" = bp.""Id""
                WHERE sq.""TenantId"" = @TenantId
                ORDER BY p.""Name"", sqi.""UnitPrice"" ASC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Price Comparison",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("productName", "Product"),
                    new("supplierName", "Supplier"),
                    new("quotationNumber", "Quotation #"),
                    new("quantity", "Qty", "right", "number"),
                    new("unitCost", "Unit Price", "right", "currency"),
                    new("totalPrice", "Total Price", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "sup-return")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COUNT(*) AS ""ReturnCount"",
                    COALESCE(SUM(r.""TotalAmount""), 0) AS ""TotalReturnAmount""
                FROM ""purchasereturns"" r
                LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                GROUP BY COALESCE(bp.""Name"", '-')
                ORDER BY ""TotalReturnAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Return Report",
                Category = "5. Supplier Reports",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("returnCount", "Return Count", "right", "number"),
                    new("totalReturnAmount", "Return Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =====================================================================
        // SECTION 6: PURCHASE INVOICE REPORTS (1 - 12)
        // =====================================================================
        if (key is "inv-register" or "inv-paid" or "inv-unpaid" or "inv-partial" or "inv-overdue" or "inv-aging" or "inv-tax" or "inv-discount" or "inv-cancelled")
        {
            string extraWhere = key switch
            {
                "inv-paid" => @"AND LOWER(p.""PaymentStatus"") = 'paid'",
                "inv-unpaid" => @"AND LOWER(p.""PaymentStatus"") IN ('unpaid', 'due')",
                "inv-partial" => @"AND LOWER(p.""PaymentStatus"") = 'partial'",
                "inv-overdue" => @"AND p.""DueAmount"" > 0 AND (CURRENT_DATE - p.""PurchaseDate""::date) > COALESCE(bp.""CreditDays"", 30)",
                "inv-aging" => @"AND p.""DueAmount"" > 0",
                "inv-cancelled" => @"AND LOWER(p.""PurchaseStatus"") = 'cancelled'",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    p.""InvoiceNo"",
                    TO_CHAR(p.""PurchaseDate"", 'YYYY-MM-DD') AS ""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""SubTotal"",
                    p.""TotalDiscount"",
                    p.""TotalTax"",
                    p.""ShippingCost"",
                    p.""GrandTotal"",
                    p.""PaidAmount"",
                    p.""DueAmount"",
                    GREATEST(0, (CURRENT_DATE - p.""PurchaseDate""::date)) AS ""AgeDays"",
                    p.""PaymentStatus"",
                    p.""PurchaseStatus""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  {extraWhere}
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                  AND (@Search IS NULL OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "inv-paid" => "Paid Invoice Report",
                    "inv-unpaid" => "Unpaid Invoice Report",
                    "inv-partial" => "Partial Paid Invoice Report",
                    "inv-overdue" => "Overdue Invoice Report",
                    "inv-aging" => "Invoice Aging Report",
                    "inv-tax" => "Invoice-wise Tax Report",
                    "inv-discount" => "Invoice Discount Report",
                    "inv-cancelled" => "Purchase Invoice Cancellation Report",
                    _ => "Purchase Invoice Register"
                },
                Category = "6. Purchase Invoice",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("subTotal", "Subtotal", "right", "currency"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("totalTax", "Tax / VAT", "right", "currency"),
                    new("shippingCost", "Shipping", "right", "currency"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                    new("paidAmount", "Paid", "right", "currency"),
                    new("dueAmount", "Due", "right", "currency"),
                    new("ageDays", "Age (Days)", "right", "number"),
                    new("paymentStatus", "Pay Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "inv-vs-po" or "inv-vs-grn")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                    COALESCE(po.""TotalAmount"", 0) AS ""PoAmount"",
                    COALESCE(grn.""GrnNumber"", '-') AS ""GrnNumber"",
                    COALESCE(grn.""GrandTotal"", 0) AS ""GrnAmount"",
                    p.""GrandTotal"" AS ""InvoicedAmount"",
                    (p.""GrandTotal"" - COALESCE(po.""TotalAmount"", p.""GrandTotal"")) AS ""Variance""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                LEFT JOIN ""purchaseorders"" po ON p.""PurchaseOrderId"" = po.""Id""
                LEFT JOIN ""goodsreceivednotes"" grn ON p.""GoodsReceivedNoteId"" = grn.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "inv-vs-po" ? "Invoice vs PO Report" : "Invoice vs GRN Report",
                Category = "6. Purchase Invoice",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("supplierName", "Supplier"),
                    new("poNumber", "PO #"),
                    new("poAmount", "PO Amount", "right", "currency"),
                    new("grnNumber", "GRN #"),
                    new("grnAmount", "GRN Amount", "right", "currency"),
                    new("invoicedAmount", "Invoiced", "right", "currency"),
                    new("variance", "Variance", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "inv-duplicate")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COUNT(*) AS ""Occurrences"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""CombinedAmount""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                GROUP BY p.""InvoiceNo"", bp.""Name""
                HAVING COUNT(*) > 1
                ORDER BY ""Occurrences"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Duplicate Invoice Report",
                Category = "6. Purchase Invoice",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("supplierName", "Supplier"),
                    new("occurrences", "Count", "right", "number"),
                    new("combinedAmount", "Combined Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =====================================================================
        // SECTION 7: PURCHASE PAYMENT REPORTS (1 - 14)
        // =====================================================================
        if (key is "pay-register" or "pay-cash" or "pay-bank" or "pay-mfs" or "pay-advance" or "pay-allocation" or "pay-voucher" or "pay-cancelled" or "pay-unallocated")
        {
            string extraWhere = key switch
            {
                "pay-cash" => @"AND LOWER(COALESCE(pp.""PaymentMethod"", '')) LIKE '%cash%'",
                "pay-bank" => @"AND (LOWER(COALESCE(pp.""PaymentMethod"", '')) LIKE '%bank%' OR LOWER(COALESCE(pp.""PaymentMethod"", '')) LIKE '%cheque%')",
                "pay-mfs" => @"AND (LOWER(COALESCE(pp.""PaymentMethod"", '')) LIKE '%bkash%' OR LOWER(COALESCE(pp.""PaymentMethod"", '')) LIKE '%nagad%' OR LOWER(COALESCE(pp.""PaymentMethod"", '')) LIKE '%mobile%')",
                "pay-advance" or "pay-unallocated" => @"AND pp.""PurchaseId"" IS NULL",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    TO_CHAR(pp.""PaymentDate"", 'YYYY-MM-DD') AS ""PaymentDate"",
                    COALESCE(pp.""ReferenceNo"", '-') AS ""ReferenceNo"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(p.""InvoiceNo"", 'Unallocated') AS ""InvoiceNo"",
                    pp.""PaymentMethod"",
                    pp.""Amount"",
                    COALESCE(pp.""Note"", '-') AS ""Note""
                FROM ""purchasepayments"" pp
                LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
                LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id""
                WHERE pp.""TenantId"" = @TenantId
                  {extraWhere}
                  AND (@SupplierId::uuid IS NULL OR pp.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR pp.""PaymentDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR pp.""PaymentDate""::date <= @ToDate::date)
                ORDER BY pp.""PaymentDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "pay-cash" => "Cash Purchase Payment Report",
                    "pay-bank" => "Bank Purchase Payment Report",
                    "pay-mfs" => "Mobile Banking (MFS) Payment Report",
                    "pay-advance" => "Advance Payment Report",
                    "pay-allocation" => "Payment Allocation Report",
                    "pay-voucher" => "Payment Voucher Report",
                    "pay-cancelled" => "Payment Cancellation Report",
                    "pay-unallocated" => "Unallocated Payment Report",
                    _ => "Purchase Payment Register"
                },
                Category = "7. Purchase Payment",
                Columns = new()
                {
                    new("paymentDate", "Date", "left", "date"),
                    new("referenceNo", "Ref / Voucher #"),
                    new("supplierName", "Supplier"),
                    new("invoiceNo", "Allocated Invoice"),
                    new("paymentMethod", "Method"),
                    new("amount", "Amount", "right", "currency"),
                    new("note", "Note"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "pay-daily" or "pay-monthly")
        {
            string fmt = key == "pay-daily" ? "YYYY-MM-DD" : "YYYY-MM";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    TO_CHAR(pp.""PaymentDate"", '{fmt}') AS ""Period"",
                    COUNT(*) AS ""PaymentsCount"",
                    COALESCE(SUM(pp.""Amount""), 0) AS ""TotalPaid""
                FROM ""purchasepayments"" pp
                WHERE pp.""TenantId"" = @TenantId
                GROUP BY TO_CHAR(pp.""PaymentDate"", '{fmt}')
                ORDER BY ""Period"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "pay-daily" ? "Daily Payment Report" : "Monthly Payment Report",
                Category = "7. Purchase Payment",
                Columns = new()
                {
                    new("period", "Period"),
                    new("paymentsCount", "Payments", "right", "number"),
                    new("totalPaid", "Total Paid", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pay-supplier-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COUNT(*) AS ""PaymentsCount"",
                    COALESCE(SUM(pp.""Amount""), 0) AS ""TotalPaid""
                FROM ""purchasepayments"" pp
                LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
                WHERE pp.""TenantId"" = @TenantId
                GROUP BY COALESCE(bp.""Name"", '-')
                ORDER BY ""TotalPaid"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier-wise Payment Report",
                Category = "7. Purchase Payment",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("paymentsCount", "Payments", "right", "number"),
                    new("totalPaid", "Total Paid", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pay-due")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    TO_CHAR(p.""PurchaseDate"", 'YYYY-MM-DD') AS ""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""GrandTotal"",
                    p.""PaidAmount"",
                    p.""DueAmount"",
                    p.""PaymentStatus""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE AND p.""DueAmount"" > 0
                ORDER BY p.""DueAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Payment Due Report",
                Category = "7. Purchase Payment",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("grandTotal", "Total", "right", "currency"),
                    new("paidAmount", "Paid", "right", "currency"),
                    new("dueAmount", "Due", "right", "currency"),
                    new("paymentStatus", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "pay-refund-received")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    r.""ReturnNumber"",
                    TO_CHAR(r.""ReturnDate"", 'YYYY-MM-DD') AS ""ReturnDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    r.""TotalAmount"" AS ""RefundAmount"",
                    r.""Status""
                FROM ""purchasereturns"" r
                LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                  AND LOWER(COALESCE(r.""ReturnType"", '')) = 'refund'
                ORDER BY r.""ReturnDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Refund Received Report",
                Category = "7. Purchase Payment",
                Columns = new()
                {
                    new("returnNumber", "Return #"),
                    new("returnDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("refundAmount", "Refund Amount", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =====================================================================
        // SECTION 8: PURCHASE RETURN REPORTS (1 - 10)
        // =====================================================================
        if (key is "ret-register" or "ret-daily" or "ret-approval" or "ret-settlement" or "ret-credit-note")
        {
            string extraWhere = key switch
            {
                "ret-credit-note" => @"AND LOWER(COALESCE(r.""ReturnType"", '')) = 'credit_note'",
                "ret-settlement" => @"AND LOWER(COALESCE(r.""Status"", '')) IN ('approved', 'completed')",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    r.""ReturnNumber"",
                    TO_CHAR(r.""ReturnDate"", 'YYYY-MM-DD') AS ""ReturnDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    r.""ReturnType"",
                    r.""TotalAmount"",
                    r.""Status"",
                    r.""ApprovalStatus""
                FROM ""purchasereturns"" r
                LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
                WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                  {extraWhere}
                  AND (@SupplierId::uuid IS NULL OR r.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR r.""ReturnDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR r.""ReturnDate""::date <= @ToDate::date)
                ORDER BY r.""ReturnDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "ret-daily" => "Daily Purchase Return Report",
                    "ret-approval" => "Return Approval Report",
                    "ret-settlement" => "Return Settlement Report",
                    "ret-credit-note" => "Return Credit Note Report",
                    _ => "Purchase Return Register"
                },
                Category = "8. Purchase Return",
                Columns = new()
                {
                    new("returnNumber", "Return #"),
                    new("returnDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("warehouseName", "Warehouse"),
                    new("returnType", "Type"),
                    new("totalAmount", "Total Amount", "right", "currency"),
                    new("status", "Status"),
                    new("approvalStatus", "Approval"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ret-supplier-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COUNT(*) AS ""ReturnCount"",
                    COALESCE(SUM(r.""TotalAmount""), 0) AS ""TotalAmount""
                FROM ""purchasereturns"" r
                LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                GROUP BY COALESCE(bp.""Name"", '-')
                ORDER BY ""TotalAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier-wise Return Report",
                Category = "8. Purchase Return",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("returnCount", "Returns", "right", "number"),
                    new("totalAmount", "Total Return", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "ret-item-wise" or "ret-damaged" or "ret-expired")
        {
            string extraWhere = key switch
            {
                "ret-damaged" => @"AND LOWER(COALESCE(ri.""Reason"", '')) LIKE '%damage%'",
                "ret-expired" => @"AND LOWER(COALESCE(ri.""Reason"", '')) LIKE '%expir%'",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    r.""ReturnNumber"",
                    TO_CHAR(r.""ReturnDate"", 'YYYY-MM-DD') AS ""ReturnDate"",
                    COALESCE(p.""Name"", '-') AS ""ProductName"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    ri.""Quantity"",
                    ri.""UnitCost"",
                    ri.""TotalAmount"",
                    COALESCE(ri.""Reason"", '-') AS ""Reason""
                FROM ""purchasereturnitems"" ri
                JOIN ""purchasereturns"" r ON ri.""ReturnId"" = r.""Id""
                LEFT JOIN ""products"" p ON ri.""ProductId"" = p.""Id""
                LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                  {extraWhere}
                ORDER BY r.""ReturnDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "ret-damaged" => "Damaged Item Return Report",
                    "ret-expired" => "Expired Item Return Report",
                    _ => "Item-wise Return Report"
                },
                Category = "8. Purchase Return",
                Columns = new()
                {
                    new("returnNumber", "Return #"),
                    new("returnDate", "Date", "left", "date"),
                    new("productName", "Product"),
                    new("supplierName", "Supplier"),
                    new("quantity", "Qty", "right", "number"),
                    new("unitCost", "Unit Cost", "right", "currency"),
                    new("totalAmount", "Total", "right", "currency"),
                    new("reason", "Reason"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ret-vs-purchase")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE((SELECT SUM(p.""GrandTotal"") FROM ""purchases"" p WHERE p.""SupplierId"" = bp.""Id"" AND p.""IsDeleted"" = FALSE), 0) AS ""TotalPurchased"",
                    COALESCE((SELECT SUM(r.""TotalAmount"") FROM ""purchasereturns"" r WHERE r.""SupplierId"" = bp.""Id"" AND COALESCE(r.""IsDeleted"", FALSE) = FALSE), 0) AS ""TotalReturned""
                FROM ""businesspartners"" bp
                WHERE bp.""TenantId"" = @TenantId AND COALESCE(bp.""IsDeleted"", FALSE) = FALSE
                  AND bp.""Type"" IN (2, 3)
                ORDER BY ""TotalPurchased"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase vs Return Report",
                Category = "8. Purchase Return",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("totalPurchased", "Total Purchased", "right", "currency"),
                    new("totalReturned", "Total Returned", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 9. PURCHASE ANALYSIS REPORTS (12)
        // =========================================================================
        if (key is "ana-item-wise" or "ana-highest-item" or "ana-lowest-item" or "ana-avg-price" or "ana-frequency")
        {
            var orderBy = key switch
            {
                "ana-highest-item" => @"ORDER BY ""TotalAmount"" DESC",
                "ana-lowest-item" => @"ORDER BY ""TotalAmount"" ASC",
                "ana-frequency" => @"ORDER BY ""PurchaseCount"" DESC, ""TotalAmount"" DESC",
                _ => @"ORDER BY ""TotalAmount"" DESC"
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    COALESCE(prod.""Name"", 'Unknown Product') AS ""ProductName"",
                    COALESCE(pc.""Name"", '-') AS ""CategoryName"",
                    COUNT(DISTINCT p.""Id"") AS ""PurchaseCount"",
                    COALESCE(SUM(pi.""Quantity""), 0) AS ""TotalQty"",
                    ROUND(COALESCE(SUM(pi.""Total"") / NULLIF(SUM(pi.""Quantity""), 0), 0), 2) AS ""AvgUnitCost"",
                    COALESCE(SUM(pi.""TotalDiscount""), 0) AS ""TotalDiscount"",
                    COALESCE(SUM(pi.""TotalTax""), 0) AS ""TotalTax"",
                    COALESCE(SUM(pi.""Total""), 0) AS ""TotalAmount""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                LEFT JOIN ""productcategories"" pc ON prod.""CategoryId"" = pc.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                  AND (@Search IS NULL OR prod.""Name"" ILIKE CONCAT('%', @Search, '%') OR prod.""SKU"" ILIKE CONCAT('%', @Search, '%'))
                GROUP BY prod.""SKU"", prod.""Name"", pc.""Name""
                {orderBy};", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "ana-highest-item" => "Highest Purchase Item Report",
                    "ana-lowest-item" => "Lowest Purchase Item Report",
                    "ana-avg-price" => "Average Purchase Price Report",
                    "ana-frequency" => "Purchase Frequency Report",
                    _ => "Item-wise Purchase Analysis"
                },
                Category = "9. Purchase Analysis",
                Columns = new()
                {
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("categoryName", "Category"),
                    new("purchaseCount", "Orders", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("avgUnitCost", "Avg Price", "right", "currency"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("totalTax", "Tax", "right", "currency"),
                    new("totalAmount", "Total Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ana-category-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(pc.""Name"", 'Uncategorized') AS ""CategoryName"",
                    COUNT(DISTINCT p.""Id"") AS ""InvoiceCount"",
                    COALESCE(SUM(pi.""Quantity""), 0) AS ""TotalQty"",
                    COALESCE(SUM(pi.""TotalDiscount""), 0) AS ""TotalDiscount"",
                    COALESCE(SUM(pi.""TotalTax""), 0) AS ""TotalTax"",
                    COALESCE(SUM(pi.""Total""), 0) AS ""TotalAmount""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                LEFT JOIN ""productcategories"" pc ON prod.""CategoryId"" = pc.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                GROUP BY pc.""Name""
                ORDER BY ""TotalAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Category-wise Purchase Analysis",
                Category = "9. Purchase Analysis",
                Columns = new()
                {
                    new("categoryName", "Category"),
                    new("invoiceCount", "Invoices", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("totalTax", "Tax", "right", "currency"),
                    new("totalAmount", "Total Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ana-brand-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(pb.""Name"", 'Unbranded') AS ""BrandName"",
                    COUNT(DISTINCT p.""Id"") AS ""InvoiceCount"",
                    COALESCE(SUM(pi.""Quantity""), 0) AS ""TotalQty"",
                    COALESCE(SUM(pi.""Total""), 0) AS ""TotalAmount""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                LEFT JOIN ""productbrands"" pb ON prod.""BrandId"" = pb.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                GROUP BY pb.""Name""
                ORDER BY ""TotalAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Brand-wise Purchase Analysis",
                Category = "9. Purchase Analysis",
                Columns = new()
                {
                    new("brandName", "Brand"),
                    new("invoiceCount", "Invoices", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("totalAmount", "Total Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ana-price-trend")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    TO_CHAR(p.""PurchaseDate"", 'YYYY-MM') AS ""Period"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    MIN(pi.""UnitCost"") AS ""MinPrice"",
                    ROUND(AVG(pi.""UnitCost""), 2) AS ""AvgPrice"",
                    MAX(pi.""UnitCost"") AS ""MaxPrice"",
                    COALESCE(SUM(pi.""Quantity""), 0) AS ""TotalQty""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                  AND (@Search IS NULL OR prod.""Name"" ILIKE CONCAT('%', @Search, '%'))
                GROUP BY TO_CHAR(p.""PurchaseDate"", 'YYYY-MM'), prod.""Name""
                ORDER BY ""Period"" DESC, prod.""Name"";", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Price Trend",
                Category = "9. Purchase Analysis",
                Columns = new()
                {
                    new("period", "Month"),
                    new("productName", "Product"),
                    new("minPrice", "Min Price", "right", "currency"),
                    new("avgPrice", "Avg Price", "right", "currency"),
                    new("maxPrice", "Max Price", "right", "currency"),
                    new("totalQty", "Qty", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ana-last-price")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT DISTINCT ON (pi.""ProductId"")
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""InvoiceNo"",
                    p.""PurchaseDate"" AS ""LastPurchaseDate"",
                    pi.""UnitCost"" AS ""LastPrice"",
                    pi.""Quantity"" AS ""LastQty""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@Search IS NULL OR prod.""Name"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY pi.""ProductId"", p.""PurchaseDate"" DESC, p.""CreatedAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Last Purchase Price Report",
                Category = "9. Purchase Analysis",
                Columns = new()
                {
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("supplierName", "Last Supplier"),
                    new("invoiceNo", "Invoice #"),
                    new("lastPurchaseDate", "Last Date", "left", "date"),
                    new("lastPrice", "Last Price", "right", "currency"),
                    new("lastQty", "Last Qty", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "ana-cost" or "ana-discount" or "ana-tax")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    p.""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""SubTotal"",
                    p.""TotalDiscount"",
                    p.""TotalTax"",
                    p.""ShippingCost"",
                    p.""GrandTotal""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "ana-discount" => "Purchase Discount Analysis",
                    "ana-tax" => "Purchase Tax Analysis",
                    _ => "Purchase Cost Analysis"
                },
                Category = "9. Purchase Analysis",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("subTotal", "Subtotal", "right", "currency"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("totalTax", "Tax", "right", "currency"),
                    new("shippingCost", "Shipping", "right", "currency"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 10. INVENTORY & PURCHASE RELATED REPORTS (12)
        // =========================================================================
        if (key == "stk-purchase-in")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    grn.""GrnNumber"",
                    grn.""ReceivedDate"",
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    l.""AcceptedQuantity"" AS ""ReceivedQty"",
                    l.""UnitCost"",
                    (l.""AcceptedQuantity"" * l.""UnitCost"") AS ""StockInValue""
                FROM ""goodsreceivednotelines"" l
                JOIN ""goodsreceivednotes"" grn ON l.""GoodsReceivedNoteId"" = grn.""Id""
                LEFT JOIN ""products"" prod ON l.""ProductId"" = prod.""Id""
                LEFT JOIN ""warehouses"" w ON grn.""WarehouseId"" = w.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                  AND (@WarehouseId::uuid IS NULL OR grn.""WarehouseId"" = @WarehouseId::uuid)
                  AND (@FromDate::date IS NULL OR grn.""ReceivedDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR grn.""ReceivedDate""::date <= @ToDate::date)
                ORDER BY grn.""ReceivedDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Stock In Report",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("grnNumber", "GRN #"),
                    new("receivedDate", "Received Date", "left", "date"),
                    new("warehouseName", "Warehouse"),
                    new("productName", "Product"),
                    new("receivedQty", "Stock In Qty", "right", "number"),
                    new("unitCost", "Unit Cost", "right", "currency"),
                    new("stockInValue", "Stock In Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "stk-movement")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(sm.""ReferenceNumber"", '-') AS ""ReferenceNumber"",
                    sm.""MovementType"",
                    sm.""MovementDate"",
                    COALESCE(dw.""Name"", sw.""Name"", '-') AS ""WarehouseName"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    sml.""Quantity"",
                    sml.""UnitCost"",
                    (sml.""Quantity"" * sml.""UnitCost"") AS ""TotalValue""
                FROM ""stockmovementlines"" sml
                JOIN ""stockmovements"" sm ON sml.""StockMovementId"" = sm.""Id""
                LEFT JOIN ""products"" prod ON sml.""ProductId"" = prod.""Id""
                LEFT JOIN ""warehouses"" sw ON sm.""SourceWarehouseId"" = sw.""Id""
                LEFT JOIN ""warehouses"" dw ON sm.""DestinationWarehouseId"" = dw.""Id""
                WHERE sm.""TenantId"" = @TenantId
                  AND (@FromDate::date IS NULL OR sm.""MovementDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR sm.""MovementDate""::date <= @ToDate::date)
                ORDER BY sm.""MovementDate"" DESC
                LIMIT 500;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Stock Movement Report",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("referenceNumber", "Reference #"),
                    new("movementType", "Type"),
                    new("movementDate", "Date", "left", "date"),
                    new("warehouseName", "Warehouse"),
                    new("productName", "Product"),
                    new("quantity", "Qty", "right", "number"),
                    new("unitCost", "Unit Cost", "right", "currency"),
                    new("totalValue", "Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "stk-received-vs-purchased")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    prod.""Name"" AS ""ProductName"",
                    COALESCE((SELECT SUM(l.""AcceptedQuantity"") FROM ""goodsreceivednotelines"" l JOIN ""goodsreceivednotes"" g ON l.""GoodsReceivedNoteId"" = g.""Id"" WHERE l.""ProductId"" = prod.""Id"" AND g.""TenantId"" = @TenantId AND COALESCE(g.""IsDeleted"", FALSE) = FALSE), 0) AS ""GrnReceivedQty"",
                    COALESCE((SELECT SUM(pi.""Quantity"") FROM ""purchaseitems"" pi JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id"" WHERE pi.""ProductId"" = prod.""Id"" AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE), 0) AS ""InvoicedQty""
                FROM ""products"" prod
                WHERE prod.""TenantId"" = @TenantId AND COALESCE(prod.""IsDeleted"", FALSE) = FALSE
                ORDER BY ""InvoicedQty"" DESC, prod.""Name"";", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Stock Received vs Purchased",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("grnReceivedQty", "GRN Received Qty", "right", "number"),
                    new("invoicedQty", "Invoiced Qty", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "stk-item-history")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""PurchaseDate"",
                    p.""InvoiceNo"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    pi.""Quantity"",
                    pi.""UnitCost"",
                    pi.""Total""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                  AND (@Search IS NULL OR prod.""Name"" ILIKE CONCAT('%', @Search, '%') OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Item Purchase History",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("purchaseDate", "Date", "left", "date"),
                    new("invoiceNo", "Invoice #"),
                    new("supplierName", "Supplier"),
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("quantity", "Qty", "right", "number"),
                    new("unitCost", "Unit Cost", "right", "currency"),
                    new("total", "Total", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "stk-warehouse" or "stk-branch" or "stk-valuation")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(b.""Name"", 'Main Branch') AS ""BranchName"",
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    si.""QuantityOnHand"",
                    si.""ReservedQuantity"",
                    si.""AverageCost"",
                    (si.""QuantityOnHand"" * si.""AverageCost"") AS ""StockValue""
                FROM ""stockitems"" si
                JOIN ""products"" prod ON si.""ProductId"" = prod.""Id""
                LEFT JOIN ""warehouses"" w ON si.""WarehouseId"" = w.""Id""
                LEFT JOIN ""branches"" b ON si.""BranchId"" = b.""Id""
                WHERE si.""TenantId"" = @TenantId
                  AND (@WarehouseId::uuid IS NULL OR si.""WarehouseId"" = @WarehouseId::uuid)
                  AND (@BranchId::uuid IS NULL OR si.""BranchId"" = @BranchId::uuid)
                  AND (@Search IS NULL OR prod.""Name"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY ""StockValue"" DESC, prod.""Name"";", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "stk-branch" => "Branch-wise Purchase Stock",
                    "stk-valuation" => "Stock Valuation from Purchase",
                    _ => "Warehouse-wise Purchase Stock"
                },
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("branchName", "Branch"),
                    new("warehouseName", "Warehouse"),
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("quantityOnHand", "On Hand", "right", "number"),
                    new("reservedQuantity", "Reserved", "right", "number"),
                    new("averageCost", "Avg Cost", "right", "currency"),
                    new("stockValue", "Stock Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "stk-low-stock" or "stk-reorder")
        {
            var extraWhere = key == "stk-low-stock" ? @"AND COALESCE(s.""OnHand"", 0) <= prod.""ReorderPoint""" : "";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    prod.""Name"" AS ""ProductName"",
                    COALESCE(s.""OnHand"", 0) AS ""QuantityOnHand"",
                    prod.""MinStock"",
                    prod.""ReorderPoint"",
                    prod.""MaxStock"",
                    GREATEST(prod.""MaxStock"" - COALESCE(s.""OnHand"", 0), 0) AS ""SuggestedOrderQty"",
                    prod.""PurchasePrice"" AS ""EstUnitCost""
                FROM ""products"" prod
                LEFT JOIN (
                    SELECT ""ProductId"", SUM(""QuantityOnHand"") AS ""OnHand""
                    FROM ""stockitems""
                    WHERE ""TenantId"" = @TenantId
                    GROUP BY ""ProductId""
                ) s ON s.""ProductId"" = prod.""Id""
                WHERE prod.""TenantId"" = @TenantId AND COALESCE(prod.""IsDeleted"", FALSE) = FALSE
                  {extraWhere}
                  AND (@Search IS NULL OR prod.""Name"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY COALESCE(s.""OnHand"", 0) ASC, prod.""Name"";", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "stk-low-stock" ? "Low Stock Purchase Suggestion" : "Reorder Level Report",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("quantityOnHand", "On Hand", "right", "number"),
                    new("minStock", "Min Stock", "right", "number"),
                    new("reorderPoint", "Reorder Level", "right", "number"),
                    new("maxStock", "Max Stock", "right", "number"),
                    new("suggestedOrderQty", "Suggested Qty", "right", "number"),
                    new("estUnitCost", "Est. Unit Cost", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "stk-non-moving" or "stk-fast-moving")
        {
            var orderDir = key == "stk-fast-moving" ? "DESC" : "ASC";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    prod.""Name"" AS ""ProductName"",
                    COALESCE((SELECT SUM(si.""QuantityOnHand"") FROM ""stockitems"" si WHERE si.""ProductId"" = prod.""Id"" AND si.""TenantId"" = @TenantId), 0) AS ""CurrentStock"",
                    COALESCE((SELECT SUM(pi.""Quantity"") FROM ""purchaseitems"" pi JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id"" WHERE pi.""ProductId"" = prod.""Id"" AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE), 0) AS ""PurchasedQty"",
                    (SELECT MAX(p.""PurchaseDate"") FROM ""purchaseitems"" pi JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id"" WHERE pi.""ProductId"" = prod.""Id"" AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE) AS ""LastPurchaseDate""
                FROM ""products"" prod
                WHERE prod.""TenantId"" = @TenantId AND COALESCE(prod.""IsDeleted"", FALSE) = FALSE
                ORDER BY ""PurchasedQty"" {orderDir}, ""CurrentStock"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "stk-fast-moving" ? "Fast-moving Purchase Items" : "Non-moving Purchase Items",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("sku", "SKU"),
                    new("productName", "Product"),
                    new("currentStock", "Current Stock", "right", "number"),
                    new("purchasedQty", "Purchased Qty", "right", "number"),
                    new("lastPurchaseDate", "Last Purchased", "left", "date"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "stk-expiry")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    COALESCE(pi.""BatchNumber"", '-') AS ""BatchNumber"",
                    pi.""ExpiryDate"",
                    (pi.""ExpiryDate""::date - CURRENT_DATE) AS ""DaysToExpiry"",
                    pi.""Quantity"",
                    pi.""Total""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE AND pi.""ExpiryDate"" IS NOT NULL
                ORDER BY pi.""ExpiryDate"" ASC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Expiry-wise Purchase Report",
                Category = "10. Inventory & Purchase",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("productName", "Product"),
                    new("batchNumber", "Batch #"),
                    new("expiryDate", "Expiry Date", "left", "date"),
                    new("daysToExpiry", "Days Left", "right", "number"),
                    new("quantity", "Qty", "right", "number"),
                    new("total", "Value", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 11. PURCHASE EXPENSE REPORTS (8)
        // =========================================================================
        if (key is "exp-register" or "exp-transport" or "exp-loading" or "exp-customs" or "exp-insurance" or "exp-other" or "exp-landed-cost")
        {
            var extraWhere = key switch
            {
                "exp-transport" => @"AND p.""ShippingCost"" > 0",
                "exp-loading" => @"AND (p.""ShippingCost"" > 0 OR COALESCE(p.""Notes"", '') ILIKE '%load%')",
                "exp-customs" => @"AND (p.""TotalTax"" > 0 OR COALESCE(p.""Notes"", '') ILIKE '%custom%' OR COALESCE(p.""Notes"", '') ILIKE '%duty%')",
                "exp-insurance" => @"AND (COALESCE(p.""Notes"", '') ILIKE '%insur%' OR p.""ShippingCost"" > 0)",
                _ => ""
            };
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    p.""InvoiceNo"",
                    p.""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""SubTotal"" AS ""GoodsValue"",
                    p.""ShippingCost"" AS ""TransportAndHandling"",
                    p.""TotalTax"" AS ""TaxAndDuty"",
                    p.""TotalDiscount"",
                    p.""GrandTotal"" AS ""LandedTotal"",
                    COALESCE(p.""Notes"", '-') AS ""Notes""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  {extraWhere}
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "exp-transport" => "Transportation Cost Report",
                    "exp-loading" => "Loading & Unloading Report",
                    "exp-customs" => "Customs Duty Report",
                    "exp-insurance" => "Insurance Cost Report",
                    "exp-other" => "Other Purchase Charges",
                    "exp-landed-cost" => "Landed Cost Report",
                    _ => "Purchase Expense Register"
                },
                Category = "11. Purchase Expenses",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("goodsValue", "Goods Value", "right", "currency"),
                    new("transportAndHandling", "Freight / Shipping", "right", "currency"),
                    new("taxAndDuty", "Tax / Duty", "right", "currency"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("landedTotal", "Landed Total", "right", "currency"),
                    new("notes", "Notes"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "exp-allocation")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    pi.""Quantity"",
                    pi.""Total"" AS ""LineGoodsCost"",
                    ROUND(CASE WHEN p.""SubTotal"" > 0 THEN (pi.""Total"" / p.""SubTotal"") * p.""ShippingCost"" ELSE 0 END, 2) AS ""AllocatedShipping"",
                    pi.""TotalTax"" AS ""AllocatedTax"",
                    ROUND(pi.""Total"" + CASE WHEN p.""SubTotal"" > 0 THEN (pi.""Total"" / p.""SubTotal"") * p.""ShippingCost"" ELSE 0 END, 2) AS ""LandedLineCost""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Expense Allocation Report",
                Category = "11. Purchase Expenses",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("productName", "Product"),
                    new("quantity", "Qty", "right", "number"),
                    new("lineGoodsCost", "Line Goods Cost", "right", "currency"),
                    new("allocatedShipping", "Allocated Freight", "right", "currency"),
                    new("allocatedTax", "Tax / Duty", "right", "currency"),
                    new("landedLineCost", "Landed Cost", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 12. PURCHASE TAX & COMPLIANCE REPORTS (8)
        // =========================================================================
        if (key is "tax-vat" or "tax-vat-deduction" or "tax-vat-challan" or "tax-mushak" or "tax-exemption")
        {
            var extraWhere = key == "tax-exemption" ? @"AND COALESCE(p.""TotalTax"", 0) = 0" : "";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    p.""InvoiceNo"",
                    p.""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(bp.""TaxNumber"", '-') AS ""SupplierBIN_TIN"",
                    p.""SubTotal"" AS ""TaxableValue"",
                    p.""TotalTax"" AS ""VatTaxAmount"",
                    p.""GrandTotal"" AS ""TotalWithVat""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  {extraWhere}
                  AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "tax-vat-deduction" => "VAT Deduction Report",
                    "tax-vat-challan" => "VAT Challan Report",
                    "tax-mushak" => "Mushak-related Purchase Report",
                    "tax-exemption" => "Tax Exemption Report",
                    _ => "Purchase VAT Report"
                },
                Category = "12. Tax & Compliance",
                Columns = new()
                {
                    new("invoiceNo", "Invoice / Challan #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("supplierBIN_TIN", "Supplier BIN / TIN"),
                    new("taxableValue", "Taxable Value", "right", "currency"),
                    new("vatTaxAmount", "VAT / Tax", "right", "currency"),
                    new("totalWithVat", "Total Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "tax-purchase" or "tax-deduction" or "tax-summary")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(bp.""TaxNumber"", '-') AS ""TaxNumber"",
                    COUNT(*) AS ""InvoiceCount"",
                    COALESCE(SUM(p.""SubTotal""), 0) AS ""TaxableAmount"",
                    COALESCE(SUM(p.""TotalTax""), 0) AS ""TotalTax"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""GrandTotal""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
                GROUP BY bp.""Name"", bp.""TaxNumber""
                ORDER BY ""TotalTax"" DESC, ""TaxableAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "tax-deduction" => "Tax Deduction Report",
                    "tax-summary" => "Tax-wise Purchase Summary",
                    _ => "Purchase Tax Report"
                },
                Category = "12. Tax & Compliance",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("taxNumber", "BIN / TIN"),
                    new("invoiceCount", "Invoices", "right", "number"),
                    new("taxableAmount", "Taxable Amount", "right", "currency"),
                    new("totalTax", "Total Tax / VAT", "right", "currency"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 13. PURCHASE AUDIT & CONTROL REPORTS (10)
        // =========================================================================
        if (key is "aud-activity-log" or "aud-edit-history")
        {
            var actionFilter = key == "aud-edit-history" ? @"AND LOWER(COALESCE(al.""Action"", '')) IN ('update', 'edit', 'put', 'patch')" : "";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    al.""Timestamp"",
                    al.""UserEmail"",
                    al.""EntityName"",
                    al.""Action"",
                    COALESCE(al.""EntityId"", '-') AS ""EntityId"",
                    COALESCE(al.""ChangedColumns"", '-') AS ""ChangedColumns"",
                    COALESCE(al.""IpAddress"", '-') AS ""IpAddress""
                FROM ""auditlogs"" al
                WHERE al.""TenantId"" = @TenantId
                  AND (al.""EntityName"" ILIKE '%purchase%' OR al.""EntityName"" ILIKE '%po%' OR al.""EntityName"" ILIKE '%grn%' OR al.""EntityName"" ILIKE '%requisition%' OR al.""EntityName"" ILIKE '%supplier%' OR al.""EntityName"" ILIKE '%return%')
                  {actionFilter}
                ORDER BY al.""Timestamp"" DESC
                LIMIT 500;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "aud-edit-history" ? "Purchase Edit History" : "Purchase Activity Log",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("timestamp", "Timestamp", "left", "date"),
                    new("userEmail", "User"),
                    new("entityName", "Entity"),
                    new("action", "Action"),
                    new("entityId", "Record ID"),
                    new("changedColumns", "Changed Fields"),
                    new("ipAddress", "IP Address"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "aud-delete-history")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT 'Purchase Invoice' AS ""Module"", p.""InvoiceNo"" AS ""DocumentNo"", p.""PurchaseDate"" AS ""DocDate"", p.""GrandTotal"" AS ""Amount"", COALESCE(p.""UpdatedAt"", p.""CreatedAt"") AS ""DeletedAt""
                FROM ""purchases"" p WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = TRUE
                UNION ALL
                SELECT 'Purchase Order' AS ""Module"", po.""PoNumber"" AS ""DocumentNo"", po.""OrderDate"" AS ""DocDate"", po.""TotalAmount"" AS ""Amount"", COALESCE(po.""UpdatedAt"", po.""CreatedAt"") AS ""DeletedAt""
                FROM ""purchaseorders"" po WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = TRUE
                UNION ALL
                SELECT 'GRN' AS ""Module"", grn.""GrnNumber"" AS ""DocumentNo"", grn.""ReceivedDate"" AS ""DocDate"", grn.""GrandTotal"" AS ""Amount"", grn.""CreatedAt"" AS ""DeletedAt""
                FROM ""goodsreceivednotes"" grn WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = TRUE
                ORDER BY ""DeletedAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Delete History",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("module", "Module"),
                    new("documentNo", "Document #"),
                    new("docDate", "Doc Date", "left", "date"),
                    new("amount", "Amount", "right", "currency"),
                    new("deletedAt", "Deleted At", "left", "date"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "aud-approval-log")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(po.""UpdatedAt"", po.""CreatedAt"") AS ""ActionDate"",
                    'PurchaseOrder' AS ""EntityType"",
                    po.""PoNumber"" AS ""DocumentNo"",
                    po.""Status"" AS ""Action"",
                    COALESCE(u.""Email"", '-') AS ""ApprovedBy"",
                    '' AS ""Comments""
                FROM ""purchaseorders"" po
                LEFT JOIN ""users"" u ON COALESCE(po.""UpdatedBy"", po.""CreatedBy"") = u.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE AND po.""Status"" IN ('Approved', 'Rejected', 'Received', 'Closed')
                UNION ALL
                SELECT
                    COALESCE(pr.""UpdatedAt"", pr.""CreatedAt"") AS ""ActionDate"",
                    'Requisition' AS ""EntityType"",
                    pr.""PrNumber"" AS ""DocumentNo"",
                    pr.""Status"" AS ""Action"",
                    COALESCE(u.""Email"", '-') AS ""ApprovedBy"",
                    COALESCE(pr.""Department"", '') AS ""Comments""
                FROM ""purchaserequisitions"" pr
                LEFT JOIN ""users"" u ON COALESCE(pr.""UpdatedBy"", pr.""CreatedBy"") = u.""Id""
                WHERE pr.""TenantId"" = @TenantId AND COALESCE(pr.""IsDeleted"", FALSE) = FALSE AND pr.""Status"" IN ('Approved', 'Rejected')
                ORDER BY ""ActionDate"" DESC
                LIMIT 500;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Approval Log",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("actionDate", "Date", "left", "date"),
                    new("entityType", "Entity Type"),
                    new("documentNo", "Document #"),
                    new("action", "Action"),
                    new("approvedBy", "Action By"),
                    new("comments", "Comments"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "aud-price-change")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                WITH price_hist AS (
                    SELECT
                        COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                        p.""InvoiceNo"",
                        p.""PurchaseDate"",
                        COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                        pi.""UnitCost"" AS ""NewPrice"",
                        LAG(pi.""UnitCost"") OVER (PARTITION BY pi.""ProductId"" ORDER BY p.""PurchaseDate"", p.""CreatedAt"") AS ""PreviousPrice""
                    FROM ""purchaseitems"" pi
                    JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                    LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                    LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                    WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                )
                SELECT
                    ""ProductName"", ""InvoiceNo"", ""PurchaseDate"", ""SupplierName"",
                    ""PreviousPrice"", ""NewPrice"", (""NewPrice"" - ""PreviousPrice"") AS ""Difference""
                FROM price_hist
                WHERE ""PreviousPrice"" IS NOT NULL AND ""PreviousPrice"" <> ""NewPrice""
                ORDER BY ""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Price Change Log",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("productName", "Product"),
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("previousPrice", "Previous Price", "right", "currency"),
                    new("newPrice", "New Price", "right", "currency"),
                    new("difference", "Variance", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "aud-unauthorized" or "aud-policy-violation")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    p.""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""GrandTotal"",
                    p.""TotalDiscount"",
                    CASE
                        WHEN p.""PurchaseOrderId"" IS NULL THEN 'Direct Invoice Without PO'
                        WHEN p.""TotalDiscount"" > (p.""SubTotal"" * 0.20) THEN 'Discount > 20%'
                        WHEN COALESCE(p.""PurchaseStatus"", '') IN ('Draft', 'Pending') THEN 'Unapproved Purchase'
                        ELSE 'Review Required'
                    END AS ""ViolationType""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                  AND (p.""PurchaseOrderId"" IS NULL OR p.""TotalDiscount"" > (p.""SubTotal"" * 0.20) OR COALESCE(p.""PurchaseStatus"", '') IN ('Draft', 'Pending'))
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "aud-unauthorized" ? "Unauthorized Purchase Report" : "Purchase Policy Violation Report",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("grandTotal", "Grand Total", "right", "currency"),
                    new("totalDiscount", "Discount", "right", "currency"),
                    new("violationType", "Control Flag"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "aud-duplicate")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""PurchaseDate""::date AS ""PurchaseDate"",
                    p.""GrandTotal"",
                    COUNT(*) AS ""Occurrences"",
                    STRING_AGG(p.""InvoiceNo"", ', ') AS ""InvoiceNumbers""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                GROUP BY bp.""Name"", p.""PurchaseDate""::date, p.""GrandTotal""
                HAVING COUNT(*) > 1
                ORDER BY ""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Duplicate Purchase Report",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("grandTotal", "Amount", "right", "currency"),
                    new("occurrences", "Count", "right", "number"),
                    new("invoiceNumbers", "Matching Invoices"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "aud-cancellation")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT 'Purchase Order' AS ""Module"", po.""PoNumber"" AS ""DocumentNo"", po.""OrderDate"" AS ""DocDate"", po.""TotalAmount"" AS ""Amount"", po.""Status""
                FROM ""purchaseorders"" po WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE AND po.""Status"" ILIKE '%Cancel%'
                UNION ALL
                SELECT 'Requisition' AS ""Module"", pr.""PrNumber"" AS ""DocumentNo"", pr.""CreatedAt"" AS ""DocDate"", 0::numeric AS ""Amount"", pr.""Status""
                FROM ""purchaserequisitions"" pr WHERE pr.""TenantId"" = @TenantId AND COALESCE(pr.""IsDeleted"", FALSE) = FALSE AND pr.""Status"" ILIKE '%Cancel%'
                UNION ALL
                SELECT 'Purchase Invoice' AS ""Module"", p.""InvoiceNo"" AS ""DocumentNo"", p.""PurchaseDate"" AS ""DocDate"", p.""GrandTotal"" AS ""Amount"", p.""PurchaseStatus"" AS ""Status""
                FROM ""purchases"" p WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE AND p.""PurchaseStatus"" ILIKE '%Cancel%'
                ORDER BY ""DocDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Cancellation History",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("module", "Module"),
                    new("documentNo", "Document #"),
                    new("docDate", "Date", "left", "date"),
                    new("amount", "Amount", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "aud-user-wise")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), u.""Email"", p.""CreatedBy""::text) AS ""UserName"",
                    COALESCE(u.""Email"", '-') AS ""Email"",
                    COUNT(*) AS ""InvoiceCount"",
                    COALESCE(SUM(p.""TotalQty""), 0) AS ""TotalQty"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""TotalAmount""
                FROM ""purchases"" p
                LEFT JOIN ""users"" u ON p.""CreatedBy"" = u.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                GROUP BY u.""FirstName"", u.""LastName"", u.""Email"", p.""CreatedBy""
                ORDER BY ""TotalAmount"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "User-wise Purchase Report",
                Category = "13. Audit & Control",
                Columns = new()
                {
                    new("userName", "User"),
                    new("email", "Email"),
                    new("invoiceCount", "Invoices", "right", "number"),
                    new("totalQty", "Total Qty", "right", "number"),
                    new("totalAmount", "Total Amount", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 14. RFQ, COMPARATIVE STATEMENT & SAVINGS REPORTS (6)
        // =========================================================================
        if (key == "cs-savings-award")
        {
            var useEstimateBenchmark = string.Equals(q.Status, "approved_estimate", StringComparison.OrdinalIgnoreCase);
            var benchmarkExpr = useEstimateBenchmark
                ? @"COALESCE(NULLIF((SELECT SUM(pri.""Quantity"" * pri.""EstimatedUnitPrice"") FROM ""purchaserequisitionlines"" pri WHERE pri.""PurchaseRequisitionId"" = r.""RequisitionId""), 0), MAX(sq.""GrandTotal""), 0)"
                : @"COALESCE(MAX(sq.""GrandTotal""), 0)";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    r.""RfqCode"" AS ""RfqNumber"",
                    cs.""CsNumber"",
                    COALESCE(STRING_AGG(DISTINCT prod.""Name"", ', '), 'All RFQ Items') AS ""ItemName"",
                    COALESCE(MAX(sq.""GrandTotal""), 0) AS ""HighestQuotedPrice"",
                    COALESCE(MIN(sq.""GrandTotal""), 0) AS ""LowestQuotedPrice"",
                    {benchmarkExpr} AS ""BenchmarkPrice"",
                    COALESCE((SELECT bp2.""Name"" FROM ""purchaseorders"" po2 LEFT JOIN ""businesspartners"" bp2 ON po2.""SupplierId"" = bp2.""Id"" WHERE po2.""CsId"" = cs.""Id"" AND po2.""IsDeleted"" = FALSE ORDER BY po2.""CreatedAt"" DESC LIMIT 1), '-') AS ""AwardedSupplier"",
                    COALESCE((SELECT SUM(po2.""TotalAmount"") FROM ""purchaseorders"" po2 WHERE po2.""CsId"" = cs.""Id"" AND po2.""IsDeleted"" = FALSE), 0) AS ""AwardedPoValue"",
                    GREATEST({benchmarkExpr} - COALESCE((SELECT SUM(po2.""TotalAmount"") FROM ""purchaseorders"" po2 WHERE po2.""CsId"" = cs.""Id"" AND po2.""IsDeleted"" = FALSE), 0), 0) AS ""EstimatedSavings"",
                    CASE WHEN {benchmarkExpr} > 0 THEN ROUND((GREATEST({benchmarkExpr} - COALESCE((SELECT SUM(po2.""TotalAmount"") FROM ""purchaseorders"" po2 WHERE po2.""CsId"" = cs.""Id"" AND po2.""IsDeleted"" = FALSE), 0), 0) / {benchmarkExpr}) * 100, 2) ELSE 0 END AS ""SavingsPercentage"",
                    (SELECT MAX(po2.""OrderDate"") FROM ""purchaseorders"" po2 WHERE po2.""CsId"" = cs.""Id"" AND po2.""IsDeleted"" = FALSE) AS ""AwardDate"",
                    cs.""Status"" AS ""ApprovalStatus"",
                    COALESCE(cs.""ReviewComment"", '-') AS ""EvaluationNotes""
                FROM ""comparativestatements"" cs
                JOIN ""requestforquotations"" r ON cs.""RfqId"" = r.""Id""
                LEFT JOIN ""supplierquotations"" sq ON sq.""RequisitionId"" = r.""RequisitionId"" AND sq.""TenantId"" = @TenantId
                LEFT JOIN ""rfqitems"" ri ON ri.""RfqId"" = r.""Id""
                LEFT JOIN ""products"" prod ON ri.""ProductId"" = prod.""Id""
                WHERE cs.""TenantId"" = @TenantId
                  AND (@FromDate::date IS NULL OR cs.""CreatedAt""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR cs.""CreatedAt""::date <= @ToDate::date)
                  AND (@Search IS NULL OR cs.""CsNumber"" ILIKE CONCAT('%', @Search, '%') OR r.""RfqCode"" ILIKE CONCAT('%', @Search, '%'))
                GROUP BY cs.""Id"", r.""RfqCode"", r.""RequisitionId"", cs.""CsNumber"", cs.""Status"", cs.""ReviewComment"", cs.""CreatedAt""
                ORDER BY cs.""CreatedAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "CS Savings & Award Report",
                Category = "3. RFQ & Comparative Statement",
                Columns = new()
                {
                    new("rfqNumber", "RFQ #"),
                    new("csNumber", "CS #"),
                    new("itemName", "Items"),
                    new("highestQuotedPrice", "Highest Quote", "right", "currency"),
                    new("lowestQuotedPrice", "Lowest Quote", "right", "currency"),
                    new("benchmarkPrice", "Benchmark", "right", "currency"),
                    new("awardedSupplier", "Awarded Supplier"),
                    new("awardedPoValue", "Awarded PO Value", "right", "currency"),
                    new("estimatedSavings", "Est. Savings", "right", "currency"),
                    new("savingsPercentage", "Savings %", "right", "number"),
                    new("awardDate", "Award Date", "left", "date"),
                    new("approvalStatus", "Status"),
                    new("evaluationNotes", "Evaluation / Approval Ref"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "rfq-comparison" or "rfq-quotation-analysis" or "rfq-bid-evaluation")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    sq.""QuotationNumber"",
                    sq.""QuotationDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    sqi.""Quantity"",
                    sqi.""UnitPrice"",
                    sqi.""TotalPrice"",
                    sq.""Status"" AS ""EvaluationStatus""
                FROM ""supplierquotationitems"" sqi
                JOIN ""supplierquotations"" sq ON sqi.""QuotationId"" = sq.""Id""
                LEFT JOIN ""businesspartners"" bp ON sq.""SupplierId"" = bp.""Id""
                LEFT JOIN ""products"" prod ON sqi.""ProductId"" = prod.""Id""
                WHERE sq.""TenantId"" = @TenantId
                  AND (@SupplierId::uuid IS NULL OR sq.""SupplierId"" = @SupplierId::uuid)
                  AND (@FromDate::date IS NULL OR sq.""QuotationDate""::date >= @FromDate::date)
                  AND (@ToDate::date IS NULL OR sq.""QuotationDate""::date <= @ToDate::date)
                  AND (@Search IS NULL OR sq.""QuotationNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR prod.""Name"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY prod.""Name"", sqi.""UnitPrice"" ASC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key switch
                {
                    "rfq-quotation-analysis" => "Supplier Quotation Analysis",
                    "rfq-bid-evaluation" => "Bid Evaluation Report",
                    _ => "RFQ Comparison Report"
                },
                Category = "3. RFQ & Comparative Statement",
                Columns = new()
                {
                    new("quotationNumber", "Quotation #"),
                    new("quotationDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("productName", "Product"),
                    new("quantity", "Qty", "right", "number"),
                    new("unitPrice", "Unit Price", "right", "currency"),
                    new("totalPrice", "Total Price", "right", "currency"),
                    new("evaluationStatus", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "rfq-cycle-time")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    pr.""PrNumber"",
                    pr.""CreatedAt""::date AS ""PrDate"",
                    COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                    po.""OrderDate"" AS ""PoDate"",
                    GREATEST(0, (COALESCE(po.""OrderDate""::date, CURRENT_DATE) - pr.""CreatedAt""::date)) AS ""CycleTimeDays"",
                    pr.""Status"" AS ""PrStatus"",
                    COALESCE(po.""Status"", 'Pending PO') AS ""PoStatus""
                FROM ""purchaserequisitions"" pr
                LEFT JOIN ""purchaseorders"" po ON po.""RequisitionId"" = pr.""Id"" AND po.""IsDeleted"" = FALSE
                WHERE pr.""TenantId"" = @TenantId AND COALESCE(pr.""IsDeleted"", FALSE) = FALSE
                ORDER BY pr.""CreatedAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Procurement Cycle Time Report",
                Category = "3. RFQ & Comparative Statement",
                Columns = new()
                {
                    new("prNumber", "PR #"),
                    new("prDate", "PR Date", "left", "date"),
                    new("poNumber", "PO #"),
                    new("poDate", "PO Date", "left", "date"),
                    new("cycleTimeDays", "Cycle Time (Days)", "right", "number"),
                    new("prStatus", "PR Status"),
                    new("poStatus", "PO Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "rfq-lead-time")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    po.""PoNumber"",
                    po.""OrderDate"",
                    grn.""GrnNumber"",
                    grn.""ReceivedDate""::date AS ""ReceivedDate"",
                    GREATEST(0, (grn.""ReceivedDate""::date - po.""OrderDate""::date)) AS ""LeadTimeDays""
                FROM ""goodsreceivednotes"" grn
                JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                ORDER BY ""LeadTimeDays"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Lead Time Report",
                Category = "3. RFQ & Comparative Statement",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("poNumber", "PO #"),
                    new("orderDate", "PO Date", "left", "date"),
                    new("grnNumber", "GRN #"),
                    new("receivedDate", "Received Date", "left", "date"),
                    new("leadTimeDays", "Lead Time (Days)", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 15. WARRANTY & SERIAL TRACKING REPORTS (4)
        // =========================================================================
        if (key is "war-serial-registry" or "war-expiry-alert")
        {
            var extraWhere = key == "war-expiry-alert"
                ? @"AND ps.""IsWarranty"" = TRUE AND ps.""WarrantyEndDate"" IS NOT NULL AND ps.""WarrantyEndDate""::date <= (CURRENT_DATE + INTERVAL '90 days')"
                : "";
            var rows = ToDictList(await conn.QueryAsync($@"
                SELECT
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    COALESCE(prod.""SKU"", '-') AS ""SKU"",
                    ps.""SerialNumber"",
                    COALESCE((SELECT bp.""Name"" FROM ""purchaseitems"" pi2 JOIN ""purchases"" p2 ON pi2.""PurchaseId"" = p2.""Id"" LEFT JOIN ""businesspartners"" bp ON p2.""SupplierId"" = bp.""Id"" WHERE pi2.""ProductId"" = ps.""ProductId"" AND p2.""TenantId"" = @TenantId AND p2.""IsDeleted"" = FALSE ORDER BY p2.""PurchaseDate"" DESC LIMIT 1), '-') AS ""SupplierName"",
                    (SELECT p2.""PurchaseDate"" FROM ""purchaseitems"" pi2 JOIN ""purchases"" p2 ON pi2.""PurchaseId"" = p2.""Id"" WHERE pi2.""ProductId"" = ps.""ProductId"" AND p2.""TenantId"" = @TenantId AND p2.""IsDeleted"" = FALSE ORDER BY p2.""PurchaseDate"" DESC LIMIT 1) AS ""PurchaseDate"",
                    COALESCE((SELECT p2.""InvoiceNo"" FROM ""purchaseitems"" pi2 JOIN ""purchases"" p2 ON pi2.""PurchaseId"" = p2.""Id"" WHERE pi2.""ProductId"" = ps.""ProductId"" AND p2.""TenantId"" = @TenantId AND p2.""IsDeleted"" = FALSE ORDER BY p2.""PurchaseDate"" DESC LIMIT 1), '-') AS ""InvoiceNumber"",
                    COALESCE((SELECT grn.""GrnNumber"" FROM ""goodsreceivednotelines"" gl JOIN ""goodsreceivednotes"" grn ON gl.""GoodsReceivedNoteId"" = grn.""Id"" WHERE gl.""ProductId"" = ps.""ProductId"" AND grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE ORDER BY grn.""ReceivedDate"" DESC LIMIT 1), '-') AS ""GrnNumber"",
                    ps.""WarrantyStartDate"",
                    ps.""WarrantyEndDate"",
                    CASE
                        WHEN ps.""WarrantyEndDate"" IS NULL THEN '-'
                        WHEN ps.""WarrantyEndDate""::date < CURRENT_DATE THEN '0 days (Expired)'
                        ELSE CONCAT((ps.""WarrantyEndDate""::date - CURRENT_DATE)::text, ' days')
                    END AS ""RemainingWarranty"",
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    COALESCE(ps.""Status"", 'InStock') AS ""StockStatus"",
                    CASE
                        WHEN COALESCE(ps.""IsWarranty"", FALSE) = FALSE THEN 'No Warranty'
                        WHEN ps.""WarrantyEndDate"" IS NOT NULL AND ps.""WarrantyEndDate""::date < CURRENT_DATE THEN 'Expired'
                        ELSE 'Active'
                    END AS ""WarrantyStatus""
                FROM ""productserialnumbers"" ps
                LEFT JOIN ""products"" prod ON ps.""ProductId"" = prod.""Id""
                LEFT JOIN ""warehouses"" w ON ps.""WarehouseId"" = w.""Id""
                WHERE ps.""TenantId"" = @TenantId
                  {extraWhere}
                  AND (@WarehouseId::uuid IS NULL OR ps.""WarehouseId"" = @WarehouseId::uuid)
                  AND (@Search IS NULL OR ps.""SerialNumber"" ILIKE CONCAT('%', @Search, '%') OR prod.""Name"" ILIKE CONCAT('%', @Search, '%') OR prod.""SKU"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY ps.""WarrantyEndDate"" ASC NULLS LAST, ps.""SerialNumber"";", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "war-expiry-alert" ? "Warranty Expiry Alert Report" : "Warranty & Serial Registry Report",
                Category = "10. Warranty & Serial Tracking",
                Columns = new()
                {
                    new("productName", "Product"),
                    new("sku", "SKU"),
                    new("serialNumber", "Serial #"),
                    new("supplierName", "Supplier"),
                    new("purchaseDate", "Purchase Date", "left", "date"),
                    new("invoiceNumber", "Invoice #"),
                    new("grnNumber", "GRN #"),
                    new("warrantyStartDate", "Warranty Start", "left", "date"),
                    new("warrantyEndDate", "Warranty End", "left", "date"),
                    new("remainingWarranty", "Remaining"),
                    new("warehouseName", "Warehouse"),
                    new("stockStatus", "Stock Status"),
                    new("warrantyStatus", "Warranty Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "war-claim-history")
        {
            var hasClaimsTable = await conn.ExecuteScalarAsync<string?>(@"SELECT to_regclass('public.warrantyclaims')::text;");
            var rows = hasClaimsTable != null
                ? ToDictList(await conn.QueryAsync(@"
                    SELECT
                        wc.""ClaimNumber"",
                        wc.""ClaimDate"",
                        COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                        COALESCE(w.""SerialNumber"", '-') AS ""SerialNumber"",
                        wc.""CustomerIssue"" AS ""IssueDescription"",
                        wc.""Status"",
                        COALESCE(wc.""Resolution"", '-') AS ""Resolution""
                    FROM ""warrantyclaims"" wc
                    JOIN ""warranties"" w ON wc.""WarrantyId"" = w.""Id""
                    LEFT JOIN ""products"" prod ON w.""ProductId"" = prod.""Id""
                    WHERE wc.""TenantId"" = @TenantId
                    ORDER BY wc.""ClaimDate"" DESC;", p))
                : ToDictList(await conn.QueryAsync(@"
                    SELECT
                        CONCAT('CLM-', RIGHT(ps.""Id""::text, 6)) AS ""ClaimNumber"",
                        ps.""WarrantyStartDate"" AS ""ClaimDate"",
                        COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                        ps.""SerialNumber"",
                        'Warranty Claim / Service' AS ""IssueDescription"",
                        ps.""Status"",
                        '-' AS ""Resolution""
                    FROM ""productserialnumbers"" ps
                    LEFT JOIN ""products"" prod ON ps.""ProductId"" = prod.""Id""
                    WHERE ps.""TenantId"" = @TenantId AND ps.""Status"" ILIKE '%Claim%'
                    ORDER BY ps.""WarrantyStartDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Warranty Claim History",
                Category = "10. Warranty & Serial Tracking",
                Columns = new()
                {
                    new("claimNumber", "Claim #"),
                    new("claimDate", "Claim Date", "left", "date"),
                    new("productName", "Product"),
                    new("serialNumber", "Serial #"),
                    new("issueDescription", "Issue"),
                    new("status", "Status"),
                    new("resolution", "Resolution"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "war-serial-movement")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    ps.""SerialNumber"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                    COALESCE(ps.""BatchNumber"", '-') AS ""BatchNumber"",
                    ps.""Status"" AS ""CurrentStatus"",
                    ps.""WarrantyEndDate""
                FROM ""productserialnumbers"" ps
                LEFT JOIN ""products"" prod ON ps.""ProductId"" = prod.""Id""
                LEFT JOIN ""warehouses"" w ON ps.""WarehouseId"" = w.""Id""
                WHERE ps.""TenantId"" = @TenantId
                  AND (@Search IS NULL OR ps.""SerialNumber"" ILIKE CONCAT('%', @Search, '%') OR prod.""Name"" ILIKE CONCAT('%', @Search, '%'))
                ORDER BY ps.""SerialNumber"";", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Serial-wise Movement History",
                Category = "10. Warranty & Serial Tracking",
                Columns = new()
                {
                    new("serialNumber", "Serial #"),
                    new("productName", "Product"),
                    new("warehouseName", "Current Warehouse"),
                    new("batchNumber", "Batch #"),
                    new("currentStatus", "Status"),
                    new("warrantyEndDate", "Warranty End", "left", "date"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 16. BUDGET, CONTRACT & VARIANCE REPORTS (4)
        // =========================================================================
        if (key == "bud-vs-actual")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    b.""Code"" AS ""BudgetCode"",
                    b.""Name"" AS ""BudgetName"",
                    b.""FiscalYear"",
                    COALESCE(b.""Department"", 'General') AS ""Department"",
                    b.""TotalAllocated"",
                    b.""TotalUtilized"",
                    (b.""TotalAllocated"" - b.""TotalUtilized"") AS ""RemainingBudget"",
                    CASE WHEN b.""TotalAllocated"" > 0 THEN ROUND((b.""TotalUtilized"" / b.""TotalAllocated"") * 100, 2) ELSE 0 END AS ""UtilizationPct"",
                    b.""Status""
                FROM ""budgets"" b
                WHERE b.""TenantId"" = @TenantId
                ORDER BY b.""CreatedAt"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Budget vs Actual Report",
                Category = "13. Budget & Contract",
                Columns = new()
                {
                    new("budgetCode", "Code"),
                    new("budgetName", "Budget Name"),
                    new("fiscalYear", "Fiscal Year"),
                    new("department", "Department"),
                    new("totalAllocated", "Allocated", "right", "currency"),
                    new("totalUtilized", "Actual / Utilized", "right", "currency"),
                    new("remainingBudget", "Remaining", "right", "currency"),
                    new("utilizationPct", "Utilization %", "right", "number"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "bud-contract-purchase")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    c.""ContractNumber"",
                    c.""Title"",
                    c.""PartnerName"" AS ""SupplierName"",
                    c.""Type"",
                    c.""StartDate"",
                    c.""EndDate"",
                    c.""TotalValue"" AS ""ContractValue"",
                    c.""Status""
                FROM ""contracts"" c
                WHERE c.""TenantId"" = @TenantId
                  AND (c.""Type"" ILIKE '%Vendor%' OR c.""Type"" ILIKE '%Supply%' OR c.""Type"" ILIKE '%Purchase%')
                ORDER BY c.""EndDate"" ASC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Contract Purchase Report",
                Category = "13. Budget & Contract",
                Columns = new()
                {
                    new("contractNumber", "Contract #"),
                    new("title", "Title"),
                    new("supplierName", "Supplier"),
                    new("type", "Type"),
                    new("startDate", "Start Date", "left", "date"),
                    new("endDate", "End Date", "left", "date"),
                    new("contractValue", "Contract Value", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "bud-blanket-po")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    po.""PoNumber"",
                    po.""OrderDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    po.""TotalAmount"" AS ""CommittedAmount"",
                    COALESCE((SELECT SUM(p.""GrandTotal"") FROM ""purchases"" p WHERE p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE), 0) AS ""UtilizedAmount"",
                    GREATEST(po.""TotalAmount"" - COALESCE((SELECT SUM(p.""GrandTotal"") FROM ""purchases"" p WHERE p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE), 0), 0) AS ""RemainingAmount"",
                    CASE WHEN po.""TotalAmount"" > 0 THEN ROUND((COALESCE((SELECT SUM(p.""GrandTotal"") FROM ""purchases"" p WHERE p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE), 0) / po.""TotalAmount"") * 100, 2) ELSE 0 END AS ""UtilizationPct"",
                    po.""Status""
                FROM ""purchaseorders"" po
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE
                ORDER BY po.""OrderDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Blanket PO Utilization Report",
                Category = "13. Budget & Contract",
                Columns = new()
                {
                    new("poNumber", "PO #"),
                    new("orderDate", "Order Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("committedAmount", "Committed", "right", "currency"),
                    new("utilizedAmount", "Utilized", "right", "currency"),
                    new("remainingAmount", "Remaining", "right", "currency"),
                    new("utilizationPct", "Utilization %", "right", "number"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "bud-price-variance")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    p.""PurchaseDate"",
                    COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                    COALESCE(prod.""StandardCost"", 0) AS ""StandardCost"",
                    pi.""UnitCost"" AS ""ActualPrice"",
                    (pi.""UnitCost"" - COALESCE(prod.""StandardCost"", 0)) AS ""PriceVariance"",
                    pi.""Quantity"",
                    ((pi.""UnitCost"" - COALESCE(prod.""StandardCost"", 0)) * pi.""Quantity"") AS ""TotalVariance""
                FROM ""purchaseitems"" pi
                JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                ORDER BY ABS((pi.""UnitCost"" - COALESCE(prod.""StandardCost"", 0)) * pi.""Quantity"") DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Price Variance Report",
                Category = "13. Budget & Contract",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("productName", "Product"),
                    new("standardCost", "Standard Cost", "right", "currency"),
                    new("actualPrice", "Actual Price", "right", "currency"),
                    new("priceVariance", "Unit Variance", "right", "currency"),
                    new("quantity", "Qty", "right", "number"),
                    new("totalVariance", "Total Variance", "right", "currency"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        // =========================================================================
        // 17. SPECIAL CONTROL REPORTS (10)
        // =========================================================================
        if (key == "ctrl-three-way-match")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                    COALESCE(grn.""GrnNumber"", '-') AS ""GrnNumber"",
                    p.""InvoiceNo"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    COALESCE(po.""TotalAmount"", 0) AS ""PoAmount"",
                    COALESCE(grn.""GrandTotal"", 0) AS ""GrnAmount"",
                    p.""GrandTotal"" AS ""InvoiceAmount"",
                    CASE
                        WHEN po.""Id"" IS NULL THEN 'No PO (Direct)'
                        WHEN grn.""Id"" IS NULL THEN 'No GRN'
                        WHEN ABS(p.""GrandTotal"" - COALESCE(grn.""GrandTotal"", 0)) <= 1 THEN 'Matched'
                        ELSE 'Variance Detected'
                    END AS ""MatchStatus""
                FROM ""purchases"" p
                LEFT JOIN ""purchaseorders"" po ON p.""PurchaseOrderId"" = po.""Id""
                LEFT JOIN ""goodsreceivednotes"" grn ON p.""GoodsReceivedNoteId"" = grn.""Id""
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                ORDER BY p.""PurchaseDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Three-Way Matching Report (PO vs GRN vs Invoice)",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("poNumber", "PO #"),
                    new("grnNumber", "GRN #"),
                    new("invoiceNo", "Invoice #"),
                    new("supplierName", "Supplier"),
                    new("poAmount", "PO Amount", "right", "currency"),
                    new("grnAmount", "GRN Amount", "right", "currency"),
                    new("invoiceAmount", "Invoice Amount", "right", "currency"),
                    new("matchStatus", "Match Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-duplicate-payment")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    COALESCE(p.""InvoiceNo"", '-') AS ""InvoiceNo"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    pp.""PaymentDate""::date AS ""PaymentDate"",
                    pp.""Amount"",
                    COUNT(*) AS ""PaymentCount""
                FROM ""purchasepayments"" pp
                LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id""
                LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
                WHERE pp.""TenantId"" = @TenantId
                GROUP BY p.""InvoiceNo"", bp.""Name"", pp.""PaymentDate""::date, pp.""Amount""
                HAVING COUNT(*) > 1
                ORDER BY pp.""PaymentDate""::date DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Duplicate Payment Detection Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("supplierName", "Supplier"),
                    new("paymentDate", "Payment Date", "left", "date"),
                    new("amount", "Amount", "right", "currency"),
                    new("paymentCount", "Duplicate Count", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-maverick-purchase")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    p.""InvoiceNo"",
                    p.""PurchaseDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    p.""GrandTotal"",
                    p.""PurchaseStatus"",
                    'No Purchase Order / Direct Spend' AS ""Reason""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE AND p.""PurchaseOrderId"" IS NULL
                ORDER BY p.""GrandTotal"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Maverick Purchase Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("grandTotal", "Amount", "right", "currency"),
                    new("purchaseStatus", "Status"),
                    new("reason", "Control Finding"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-supplier-concentration")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                WITH tot AS (
                    SELECT NULLIF(SUM(""GrandTotal""), 0) AS ""AllSpend"" FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
                )
                SELECT
                    COALESCE(bp.""Name"", 'Unknown') AS ""SupplierName"",
                    COUNT(*) AS ""InvoiceCount"",
                    COALESCE(SUM(p.""GrandTotal""), 0) AS ""TotalSpend"",
                    ROUND(COALESCE(SUM(p.""GrandTotal"") / (SELECT ""AllSpend"" FROM tot) * 100, 0), 2) AS ""SpendSharePct""
                FROM ""purchases"" p
                LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                GROUP BY bp.""Name""
                ORDER BY ""TotalSpend"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Concentration Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("invoiceCount", "Invoices", "right", "number"),
                    new("totalSpend", "Total Spend", "right", "currency"),
                    new("spendSharePct", "Spend Share %", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-purchase-commitment")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    po.""PoNumber"",
                    po.""OrderDate"",
                    po.""ExpectedDeliveryDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    po.""TotalAmount"" AS ""PoCommitment"",
                    COALESCE((SELECT SUM(p.""GrandTotal"") FROM ""purchases"" p WHERE p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE), 0) AS ""BilledAmount"",
                    GREATEST(po.""TotalAmount"" - COALESCE((SELECT SUM(p.""GrandTotal"") FROM ""purchases"" p WHERE p.""PurchaseOrderId"" = po.""Id"" AND p.""IsDeleted"" = FALSE), 0), 0) AS ""OpenCommitment"",
                    po.""Status""
                FROM ""purchaseorders"" po
                LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE AND po.""Status"" NOT IN ('Closed', 'Cancelled')
                ORDER BY po.""OrderDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Commitment Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("poNumber", "PO #"),
                    new("orderDate", "Order Date", "left", "date"),
                    new("expectedDeliveryDate", "Expected Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("poCommitment", "PO Total", "right", "currency"),
                    new("billedAmount", "Billed", "right", "currency"),
                    new("openCommitment", "Open Commitment", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key is "ctrl-unmatched-grn" or "ctrl-unbilled-receipt")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    grn.""GrnNumber"",
                    grn.""ReceivedDate"",
                    COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    grn.""GrandTotal"" AS ""ReceiptValue"",
                    grn.""Status""
                FROM ""goodsreceivednotes"" grn
                LEFT JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
                LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
                WHERE grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
                  AND NOT EXISTS (SELECT 1 FROM ""purchases"" p WHERE p.""GoodsReceivedNoteId"" = grn.""Id"" AND p.""IsDeleted"" = FALSE)
                ORDER BY grn.""ReceivedDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = key == "ctrl-unbilled-receipt" ? "Unbilled Receipt Report" : "Unmatched GRN Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("grnNumber", "GRN #"),
                    new("receivedDate", "Received Date", "left", "date"),
                    new("poNumber", "PO #"),
                    new("supplierName", "Supplier"),
                    new("receiptValue", "Unbilled Value", "right", "currency"),
                    new("status", "GRN Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-return-recovery")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    r.""ReturnNumber"",
                    r.""ReturnDate"",
                    COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                    r.""TotalAmount"" AS ""ReturnValue"",
                    CASE WHEN LOWER(COALESCE(r.""Status"", '')) IN ('refunded', 'settled', 'completed', 'approved') THEN r.""TotalAmount"" ELSE 0 END AS ""RecoveredAmount"",
                    CASE WHEN LOWER(COALESCE(r.""Status"", '')) IN ('refunded', 'settled', 'completed', 'approved') THEN 0 ELSE r.""TotalAmount"" END AS ""PendingRecovery"",
                    r.""Status""
                FROM ""purchasereturns"" r
                LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
                WHERE r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                ORDER BY r.""ReturnDate"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Return Recovery Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("returnNumber", "Return #"),
                    new("returnDate", "Return Date", "left", "date"),
                    new("supplierName", "Supplier"),
                    new("returnValue", "Return Value", "right", "currency"),
                    new("recoveredAmount", "Recovered", "right", "currency"),
                    new("pendingRecovery", "Pending Recovery", "right", "currency"),
                    new("status", "Status"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-price-change-alert")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                WITH hist AS (
                    SELECT
                        COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                        COALESCE(prod.""Name"", 'Unknown') AS ""ProductName"",
                        p.""InvoiceNo"",
                        p.""PurchaseDate"",
                        pi.""UnitCost"" AS ""NewPrice"",
                        LAG(pi.""UnitCost"") OVER (PARTITION BY p.""SupplierId"", pi.""ProductId"" ORDER BY p.""PurchaseDate"", p.""CreatedAt"") AS ""PrevPrice""
                    FROM ""purchaseitems"" pi
                    JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
                    LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
                    LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
                    WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
                )
                SELECT
                    ""SupplierName"", ""ProductName"", ""InvoiceNo"", ""PurchaseDate"",
                    ""PrevPrice"", ""NewPrice"",
                    ROUND(CASE WHEN ""PrevPrice"" > 0 THEN ((""NewPrice"" - ""PrevPrice"") / ""PrevPrice"") * 100 ELSE 0 END, 2) AS ""ChangePct""
                FROM hist
                WHERE ""PrevPrice"" IS NOT NULL AND ""PrevPrice"" <> ""NewPrice""
                ORDER BY ABS(""NewPrice"" - ""PrevPrice"") DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Supplier Price Change Alert",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("supplierName", "Supplier"),
                    new("productName", "Product"),
                    new("invoiceNo", "Invoice #"),
                    new("purchaseDate", "Date", "left", "date"),
                    new("prevPrice", "Previous Price", "right", "currency"),
                    new("newPrice", "New Price", "right", "currency"),
                    new("changePct", "Change %", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        if (key == "ctrl-approval-bottleneck")
        {
            var rows = ToDictList(await conn.QueryAsync(@"
                SELECT
                    'Purchase Order' AS ""DocumentType"",
                    COALESCE(po.""CurrentApproverRole"", 'Manager') AS ""PendingRole"",
                    COUNT(*) AS ""PendingCount"",
                    ROUND(AVG(GREATEST(0, EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - po.""CreatedAt"")) / 86400.0)), 1) AS ""AvgPendingDays"",
                    MAX(GREATEST(0, (CURRENT_DATE - po.""CreatedAt""::date))) AS ""MaxPendingDays""
                FROM ""purchaseorders"" po
                WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE AND po.""Status"" IN ('Draft', 'Pending')
                GROUP BY po.""CurrentApproverRole""
                UNION ALL
                SELECT
                    'Requisition' AS ""DocumentType"",
                    COALESCE(pr.""CurrentApproverRole"", 'Manager') AS ""PendingRole"",
                    COUNT(*) AS ""PendingCount"",
                    ROUND(AVG(GREATEST(0, EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - pr.""CreatedAt"")) / 86400.0)), 1) AS ""AvgPendingDays"",
                    MAX(GREATEST(0, (CURRENT_DATE - pr.""CreatedAt""::date))) AS ""MaxPendingDays""
                FROM ""purchaserequisitions"" pr
                WHERE pr.""TenantId"" = @TenantId AND COALESCE(pr.""IsDeleted"", FALSE) = FALSE AND pr.""Status"" = 'Pending'
                GROUP BY pr.""CurrentApproverRole""
                ORDER BY ""AvgPendingDays"" DESC;", p));
            return new ReportResultDto
            {
                ReportKey = key,
                Title = "Purchase Approval Bottleneck Report",
                Category = "15. Control & Audit",
                Columns = new()
                {
                    new("documentType", "Document Type"),
                    new("pendingRole", "Approver Role"),
                    new("pendingCount", "Pending Count", "right", "number"),
                    new("avgPendingDays", "Avg Pending (Days)", "right", "number"),
                    new("maxPendingDays", "Max Pending (Days)", "right", "number"),
                },
                Rows = rows,
                TotalCount = rows.Count
            };
        }

        return null;
    }
}
