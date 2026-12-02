using System.Data;
using System.Text;
using ClosedXML.Excel;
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

    // =========================================================================
    // DIRECT PURCHASES (BILLS & INVOICES) - P2P CORE MODULE
    // =========================================================================

    [HttpGet("purchases")]
    public async Task<IActionResult> GetPurchases(
        [FromQuery] Guid? tenantId,
        [FromQuery] Guid? companyId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? paymentStatus,
        [FromQuery] Guid? supplierId,
        [FromQuery] Guid? warehouseId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                p.""Id"", p.""TenantId"", p.""CompanyId"", p.""BranchId"", p.""WarehouseId"", p.""SupplierId"",
                p.""PurchaseOrderId"", COALESCE(po.""PoNumber"", '') AS ""PoNumber"",
                p.""GoodsReceivedNoteId"", COALESCE(grn.""GrnNumber"", '') AS ""GrnNumber"",
                p.""InvoiceNo"", p.""PurchaseDate"", p.""SubTotal"", p.""TotalDiscount"", p.""TotalTax"",
                p.""ShippingCost"", p.""GrandTotal"", p.""TotalQty"", p.""PurchaseStatus"", p.""PaymentStatus"",
                p.""PaidAmount"", p.""DueAmount"", p.""Notes"", p.""DocumentUrl"", p.""CreatedAt"",
                COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName"",
                bp.""Phone"" AS ""SupplierPhone"",
                COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                COALESCE(b.""Name"", 'Main Branch') AS ""BranchName"",
                (SELECT COUNT(*) FROM ""purchaseitems"" pi WHERE pi.""PurchaseId"" = p.""Id"") AS ""ItemCount""
            FROM ""purchases"" p
            LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON p.""WarehouseId"" = w.""Id""
            LEFT JOIN ""branches"" b ON p.""BranchId"" = b.""Id""
            LEFT JOIN ""purchaseorders"" po ON p.""PurchaseOrderId"" = po.""Id""
            LEFT JOIN ""goodsreceivednotes"" grn ON p.""GoodsReceivedNoteId"" = grn.""Id""
            WHERE p.""TenantId"" = @TenantId
              AND p.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR COALESCE(po.""PoNumber"", '') ILIKE CONCAT('%', @Search, '%') OR COALESCE(grn.""GrnNumber"", '') ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(p.""PurchaseStatus"") = LOWER(@Status))
              AND (@PaymentStatus IS NULL OR LOWER(p.""PaymentStatus"") = LOWER(@PaymentStatus))
              AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
              AND (@WarehouseId IS NULL OR p.""WarehouseId"" = @WarehouseId)
              AND (@FromDate::date IS NULL OR p.""PurchaseDate""::date >= @FromDate::date)
              AND (@ToDate::date IS NULL OR p.""PurchaseDate""::date <= @ToDate::date)
            ORDER BY p.""PurchaseDate"" DESC, p.""CreatedAt"" DESC;";

        var list = (await conn.QueryAsync<PurchaseListRowDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            PaymentStatus = string.IsNullOrWhiteSpace(paymentStatus) || paymentStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : paymentStatus.Trim(),
            SupplierId = supplierId,
            WarehouseId = warehouseId,
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        var kpi = new PurchaseKpiDto
        {
            TotalPurchases = list.Count,
            TotalGrandTotal = list.Sum(p => p.GrandTotal),
            TotalPaid = list.Sum(p => p.PaidAmount),
            TotalDue = list.Sum(p => p.DueAmount),
            CompletedCount = list.Count(p => p.PurchaseStatus.Equals("completed", StringComparison.OrdinalIgnoreCase)),
            PendingCount = list.Count(p => p.PurchaseStatus.Equals("pending", StringComparison.OrdinalIgnoreCase)),
            InProgressCount = list.Count(p => p.PurchaseStatus.Equals("in_progress", StringComparison.OrdinalIgnoreCase) || p.PurchaseStatus.Equals("ordered", StringComparison.OrdinalIgnoreCase))
        };

        return Ok(ApiResponse<PurchaseListResponseDto>.Ok(new PurchaseListResponseDto
        {
            Items = list,
            Kpi = kpi
        }));
    }

    [HttpGet("purchases/{id:guid}")]
    public async Task<IActionResult> GetPurchaseById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                p.""Id"", p.""TenantId"", p.""CompanyId"", p.""BranchId"", p.""WarehouseId"", p.""SupplierId"",
                p.""PurchaseOrderId"", COALESCE(po.""PoNumber"", '') AS ""PoNumber"",
                p.""GoodsReceivedNoteId"", COALESCE(grn.""GrnNumber"", '') AS ""GrnNumber"",
                p.""InvoiceNo"", p.""PurchaseDate"", p.""SubTotal"", p.""TotalDiscount"", p.""TotalTax"",
                p.""ShippingCost"", p.""GrandTotal"", p.""TotalQty"", p.""PurchaseStatus"", p.""PaymentStatus"",
                p.""PaidAmount"", p.""DueAmount"", p.""Notes"", p.""DocumentUrl"", p.""CreatedAt"",
                COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName"",
                bp.""Phone"" AS ""SupplierPhone"",
                bp.""Email"" AS ""SupplierEmail"",
                bp.""Address"" AS ""SupplierAddress"",
                COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName"",
                COALESCE(b.""Name"", 'Main Branch') AS ""BranchName""
            FROM ""purchases"" p
            LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON p.""WarehouseId"" = w.""Id""
            LEFT JOIN ""branches"" b ON p.""BranchId"" = b.""Id""
            LEFT JOIN ""purchaseorders"" po ON p.""PurchaseOrderId"" = po.""Id""
            LEFT JOIN ""goodsreceivednotes"" grn ON p.""GoodsReceivedNoteId"" = grn.""Id""
            WHERE p.""Id"" = @Id AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE;";

        var header = await conn.QuerySingleOrDefaultAsync<PurchaseDetailHeaderDto>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null)
        {
            return NotFound(ApiResponse<PurchaseDetailHeaderDto>.Fail("Purchase record not found."));
        }

        var itemsSql = @"
            SELECT 
                pi.""Id"", pi.""TenantId"", pi.""PurchaseId"", pi.""WarehouseId"", pi.""ProductId"", pi.""ProductVariantId"",
                pi.""Quantity"", pi.""UnitCost"", pi.""UnitId"", pi.""DiscountType"", pi.""DiscountValue"", pi.""TotalDiscount"",
                pi.""TaxType"", pi.""TaxValue"", pi.""TotalTax"", pi.""Total"", pi.""BatchNumber"", pi.""ExpiryDate"",
                pi.""IsWarranty"", pi.""WarrantyMonths"",
                COALESCE(prod.""Name"", 'Unknown Product') AS ""ProductName"",
                COALESCE(prod.""Code"", '') AS ""ProductCode"",
                COALESCE(prod.""SKU"", '') AS ""SKU"",
                COALESCE(u.""Name"", 'Pcs') AS ""UnitName"",
                COALESCE(w.""Name"", 'Main Warehouse') AS ""WarehouseName""
            FROM ""purchaseitems"" pi
            LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id""
            LEFT JOIN ""units"" u ON pi.""UnitId"" = u.""Id""
            LEFT JOIN ""warehouses"" w ON pi.""WarehouseId"" = w.""Id""
            WHERE pi.""PurchaseId"" = @Id;";

        var items = (await conn.QueryAsync<PurchaseItemDetailDto>(itemsSql, new { Id = id })).ToList();

        var paymentsSql = @"
            SELECT 
                pp.""Id"", pp.""TenantId"", pp.""PurchaseId"", pp.""SupplierId"", pp.""PaymentMethod"",
                pp.""PaymentDate"", pp.""Amount"", pp.""ReferenceNo"", pp.""Note"", pp.""CreatedAt""
            FROM ""purchasepayments"" pp
            WHERE pp.""PurchaseId"" = @Id
            ORDER BY pp.""PaymentDate"" DESC, pp.""CreatedAt"" DESC;";

        var payments = (await conn.QueryAsync<PurchasePaymentRecordDto>(paymentsSql, new { Id = id })).ToList();

        header.Items = items;
        header.Payments = payments;

        return Ok(ApiResponse<PurchaseDetailHeaderDto>.Ok(header));
    }

    [HttpPost("purchases")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager,Accountant")]
    public async Task<IActionResult> CreatePurchase([FromBody] CreatePurchaseRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222221");
        var newPurchaseId = Guid.NewGuid();

        var invoiceNo = !string.IsNullOrWhiteSpace(req.InvoiceNo)
            ? req.InvoiceNo.Trim()
            : $"PUR-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";

        var paymentEntries = new List<CreatePurchasePaymentDto>();
        if (req.Payments != null && req.Payments.Any())
        {
            paymentEntries.AddRange(req.Payments.Where(p => p.Amount > 0));
        }
        else if (req.Payment != null && req.Payment.Amount > 0)
        {
            paymentEntries.Add(req.Payment);
        }

        decimal paidAmount = paymentEntries.Sum(p => p.Amount);
        decimal dueAmount = req.GrandTotal - paidAmount;
        if (dueAmount < 0) dueAmount = 0;

        string paymentStatus = paidAmount >= req.GrandTotal && req.GrandTotal > 0
            ? "paid"
            : (paidAmount > 0 ? "partial" : "unpaid");

        string purchaseStatus = !string.IsNullOrWhiteSpace(req.PurchaseStatus)
            ? req.PurchaseStatus.ToLowerInvariant()
            : "received";

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            Guid? resolvedPoId = req.PurchaseOrderId;
            Guid? resolvedGrnId = req.GoodsReceivedNoteId;

            if (resolvedGrnId.HasValue && resolvedGrnId.Value != Guid.Empty && (!resolvedPoId.HasValue || resolvedPoId.Value == Guid.Empty))
            {
                resolvedPoId = await conn.QueryFirstOrDefaultAsync<Guid?>(@"
                    SELECT ""PurchaseOrderId"" FROM ""goodsreceivednotes""
                    WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
                    new { Id = resolvedGrnId.Value, TenantId = targetTenantId }, tx);
            }

            if (resolvedPoId.HasValue && resolvedPoId.Value != Guid.Empty)
            {
                var poStatus = await conn.QueryFirstOrDefaultAsync<string?>(@"
                    SELECT ""Status"" FROM ""purchaseorders""
                    WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
                    new { Id = resolvedPoId.Value, TenantId = targetTenantId }, tx);
                var normPo = (poStatus ?? "").Trim().ToLowerInvariant();
                if (poStatus == null || (normPo != "approved" && normPo != "sent" && normPo != "partial" && normPo != "completed"))
                {
                    tx.Rollback();
                    return BadRequest(ApiResponse<Guid>.Fail($"Only an Approved/Sent/Partial/Completed Purchase Order can be billed (current status: {poStatus ?? "Not Found"})."));
                }
            }

            var insertPurchaseSql = @"
                INSERT INTO ""purchases"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                    ""PurchaseOrderId"", ""GoodsReceivedNoteId"",
                    ""InvoiceNo"", ""PurchaseDate"", ""SubTotal"", ""TotalDiscount"", ""TotalTax"",
                    ""ShippingCost"", ""GrandTotal"", ""TotalQty"", ""PurchaseStatus"", ""PaymentStatus"",
                    ""PaidAmount"", ""DueAmount"", ""Notes"", ""DocumentUrl"", ""CreatedBy""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @WarehouseId, @SupplierId,
                    @PurchaseOrderId, @GoodsReceivedNoteId,
                    @InvoiceNo, @PurchaseDate, @SubTotal, @TotalDiscount, @TotalTax,
                    @ShippingCost, @GrandTotal, @TotalQty, @PurchaseStatus, @PaymentStatus,
                    @PaidAmount, @DueAmount, @Notes, @DocumentUrl, @CreatedBy
                );";

            await conn.ExecuteAsync(insertPurchaseSql, new
            {
                Id = newPurchaseId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                BranchId = targetBranchId,
                req.WarehouseId,
                req.SupplierId,
                PurchaseOrderId = resolvedPoId,
                GoodsReceivedNoteId = resolvedGrnId,
                InvoiceNo = invoiceNo,
                PurchaseDate = req.PurchaseDate ?? DateTime.UtcNow,
                req.SubTotal,
                req.TotalDiscount,
                req.TotalTax,
                req.ShippingCost,
                req.GrandTotal,
                req.TotalQty,
                PurchaseStatus = purchaseStatus,
                PaymentStatus = paymentStatus,
                PaidAmount = paidAmount,
                DueAmount = dueAmount,
                req.Notes,
                req.DocumentUrl,
                CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
            }, tx);

            if (req.Items != null && req.Items.Any())
            {
                var insertItemSql = @"
                    INSERT INTO ""purchaseitems"" (
                        ""Id"", ""TenantId"", ""PurchaseId"", ""WarehouseId"", ""ProductId"", ""ProductVariantId"",
                        ""Quantity"", ""UnitCost"", ""UnitId"", ""DiscountType"", ""DiscountValue"", ""TotalDiscount"",
                        ""TaxType"", ""TaxValue"", ""TotalTax"", ""Total"", ""BatchNumber"", ""ExpiryDate"",
                        ""IsWarranty"", ""WarrantyMonths""
                    ) VALUES (
                        @Id, @TenantId, @PurchaseId, @WarehouseId, @ProductId, @ProductVariantId,
                        @Quantity, @UnitCost, @UnitId, @DiscountType, @DiscountValue, @TotalDiscount,
                        @TaxType, @TaxValue, @TotalTax, @Total, @BatchNumber, @ExpiryDate,
                        @IsWarranty, @WarrantyMonths
                    );";

                var defaultWarehouseId = req.WarehouseId ?? Guid.Parse("99999999-9999-9999-9999-999999999991");
                bool isDirectStockIn = (!resolvedGrnId.HasValue || resolvedGrnId.Value == Guid.Empty) &&
                                       (purchaseStatus == "received" || purchaseStatus == "completed");

                foreach (var item in req.Items)
                {
                    var lineWarehouseId = item.WarehouseId ?? defaultWarehouseId;
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        Id = Guid.NewGuid(),
                        TenantId = targetTenantId,
                        PurchaseId = newPurchaseId,
                        WarehouseId = lineWarehouseId,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        item.UnitCost,
                        item.UnitId,
                        DiscountType = item.DiscountType ?? "percentage",
                        item.DiscountValue,
                        item.TotalDiscount,
                        TaxType = item.TaxType ?? "percentage",
                        item.TaxValue,
                        item.TotalTax,
                        item.Total,
                        item.BatchNumber,
                        item.ExpiryDate,
                        IsWarranty = item.IsWarranty,
                        WarrantyMonths = item.WarrantyMonths
                    }, tx);

                    // Direct / Spot Purchase (without GRN): increment inventory stock directly & register serials
                    if (isDirectStockIn && item.Quantity > 0)
                    {
                        var serials = (item.SerialNumbers ?? new List<string>())
                            .Select(s => s?.Trim())
                            .Where(s => !string.IsNullOrWhiteSpace(s))
                            .Cast<string>()
                            .ToList();

                        if (serials.Count != serials.Distinct(StringComparer.OrdinalIgnoreCase).Count())
                        {
                            tx.Rollback();
                            return BadRequest(ApiResponse<Guid>.Fail("Duplicate serial numbers found within the same purchase item line."));
                        }

                        if (serials.Count > 0)
                        {
                            var existingSerial = await conn.QueryFirstOrDefaultAsync<string?>(@"
                                SELECT ""SerialNumber"" FROM ""productserialnumbers""
                                WHERE ""TenantId"" = @TenantId AND LOWER(""SerialNumber"") = ANY(@Serials)
                                LIMIT 1;",
                                new { TenantId = targetTenantId, Serials = serials.Select(s => s.ToLowerInvariant()).ToArray() }, tx);
                            if (existingSerial != null)
                            {
                                tx.Rollback();
                                return BadRequest(ApiResponse<Guid>.Fail($"Serial number '{existingSerial}' already exists in inventory."));
                            }

                            DateTime purchaseDt = (req.PurchaseDate ?? DateTime.UtcNow).Date;
                            DateTime? warrantyStart = item.IsWarranty ? (item.WarrantyStartDate ?? purchaseDt) : null;
                            DateTime? warrantyEnd = item.IsWarranty
                                ? (item.WarrantyEndDate ?? (item.WarrantyMonths > 0 ? warrantyStart!.Value.AddMonths(item.WarrantyMonths) : null))
                                : null;

                            foreach (var sn in serials)
                            {
                                await conn.ExecuteAsync(@"
                                    INSERT INTO ""productserialnumbers"" (
                                        ""Id"", ""TenantId"", ""ProductId"", ""ProductVariantId"", ""WarehouseId"",
                                        ""SerialNumber"", ""BatchNumber"", ""ExpiryDate"", ""IsWarranty"",
                                        ""WarrantyPeriodMonths"", ""WarrantyStartDate"", ""WarrantyEndDate"", ""Status""
                                    ) VALUES (
                                        gen_random_uuid(), @TenantId, @ProductId, @ProductVariantId, @WarehouseId,
                                        @SerialNumber, @BatchNumber, @ExpiryDate, @IsWarranty,
                                        @WarrantyPeriodMonths, @WarrantyStartDate, @WarrantyEndDate, 'InStock'
                                    );", new
                                {
                                    TenantId = targetTenantId,
                                    item.ProductId,
                                    item.ProductVariantId,
                                    WarehouseId = lineWarehouseId,
                                    SerialNumber = sn,
                                    item.BatchNumber,
                                    item.ExpiryDate,
                                    item.IsWarranty,
                                    WarrantyPeriodMonths = item.WarrantyMonths,
                                    WarrantyStartDate = warrantyStart,
                                    WarrantyEndDate = warrantyEnd
                                }, tx);
                            }
                        }

                        var stockUpdated = await conn.ExecuteAsync(@"
                            UPDATE ""stockitems""
                            SET ""CurrentStock"" = COALESCE(""CurrentStock"", 0) + @Qty,
                                ""AvailableStock"" = COALESCE(""AvailableStock"", 0) + @Qty
                            WHERE ""TenantId"" = @TenantId AND ""WarehouseId"" = @WarehouseId AND ""ProductId"" = @ProductId;",
                            new
                            {
                                TenantId = targetTenantId,
                                WarehouseId = lineWarehouseId,
                                item.ProductId,
                                Qty = item.Quantity
                            }, tx);

                        if (stockUpdated == 0)
                        {
                            await conn.ExecuteAsync(@"
                                INSERT INTO ""stockitems"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""ProductId"", ""CurrentStock"", ""AllocatedStock"", ""AvailableStock"")
                                VALUES (gen_random_uuid(), @TenantId, @CompanyId, @BranchId, @WarehouseId, @ProductId, @Qty, 0, @Qty);",
                                new
                                {
                                    TenantId = targetTenantId,
                                    CompanyId = targetCompanyId,
                                    BranchId = targetBranchId,
                                    WarehouseId = lineWarehouseId,
                                    item.ProductId,
                                    Qty = item.Quantity
                                }, tx);
                        }
                    }
                }
            }

            if (paymentEntries.Count > 0)
            {
                var insertPaymentSql = @"
                    INSERT INTO ""purchasepayments"" (
                        ""Id"", ""TenantId"", ""PurchaseId"", ""SupplierId"", ""PaymentMethod"",
                        ""PaymentDate"", ""Amount"", ""ReferenceNo"", ""Note""
                    ) VALUES (
                        gen_random_uuid(), @TenantId, @PurchaseId, @SupplierId, @PaymentMethod,
                        @PaymentDate, @Amount, @ReferenceNo, @Note
                    );";

                foreach (var pay in paymentEntries)
                {
                    await conn.ExecuteAsync(insertPaymentSql, new
                    {
                        TenantId = targetTenantId,
                        PurchaseId = newPurchaseId,
                        SupplierId = req.SupplierId,
                        PaymentMethod = pay.PaymentMethod ?? "Cash",
                        PaymentDate = pay.PaymentDate ?? DateTime.UtcNow,
                        pay.Amount,
                        pay.ReferenceNo,
                        pay.Note
                    }, tx);
                }
            }

            // Auto-create 3-Way Match record when PurchaseOrderId or GoodsReceivedNoteId is linked
            if (resolvedPoId.HasValue || resolvedGrnId.HasValue)
            {
                decimal poQty = 0, poTotal = 0, grnQty = 0;
                if (resolvedPoId.HasValue)
                {
                    var poStats = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                        SELECT COALESCE(SUM(pol.""Quantity""), 0) AS ""Qty"", COALESCE(po.""TotalAmount"", 0) AS ""Total""
                        FROM ""purchaseorders"" po
                        LEFT JOIN ""purchaseorderlines"" pol ON pol.""PurchaseOrderId"" = po.""Id""
                        WHERE po.""Id"" = @PoId
                        GROUP BY po.""TotalAmount"";", new { PoId = resolvedPoId.Value }, tx);
                    if (poStats != null)
                    {
                        poQty = (decimal)(poStats.Qty ?? 0);
                        poTotal = (decimal)(poStats.Total ?? 0);
                    }
                }
                if (resolvedGrnId.HasValue)
                {
                    grnQty = await conn.QueryFirstOrDefaultAsync<decimal>(@"
                        SELECT COALESCE(""TotalAcceptedQty"", 0) FROM ""goodsreceivednotes"" WHERE ""Id"" = @GrnId;",
                        new { GrnId = resolvedGrnId.Value }, tx);
                }

                decimal varianceAmount = Math.Abs(req.GrandTotal - poTotal);
                string matchStatus = (varianceAmount <= 0.01m && (poQty == 0 || Math.Abs(req.TotalQty - poQty) <= 0.01m) && (grnQty == 0 || Math.Abs(req.TotalQty - grnQty) <= 0.01m))
                    ? "Matched"
                    : "VarianceDetected";

                await conn.ExecuteAsync(@"
                    INSERT INTO ""purchasebillmatches"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""PurchaseOrderId"", ""GoodsReceivedNoteId"", ""PurchaseBillId"",
                        ""MatchStatus"", ""PoQuantity"", ""GrnQuantity"", ""InvoicedQuantity"",
                        ""PoUnitCost"", ""InvoicedUnitCost"", ""PoTotalAmount"", ""InvoicedTotalAmount"",
                        ""VarianceAmount"", ""ToleranceAllowed"", ""IsVarianceApproved"", ""AuditNotes"", ""CreatedAt""
                    ) VALUES (
                        gen_random_uuid(), @TenantId, @CompanyId, @PoId, @GrnId, @BillId,
                        @MatchStatus, @PoQty, @GrnQty, @InvQty,
                        @PoUnitCost, @InvUnitCost, @PoTotal, @InvTotal,
                        @VarianceAmount, 0, @IsApproved, @AuditNotes, CURRENT_TIMESTAMP
                    );", new
                {
                    TenantId = targetTenantId,
                    CompanyId = targetCompanyId,
                    PoId = resolvedPoId,
                    GrnId = resolvedGrnId,
                    BillId = newPurchaseId,
                    MatchStatus = matchStatus,
                    PoQty = poQty,
                    GrnQty = grnQty,
                    InvQty = req.TotalQty,
                    PoUnitCost = poQty > 0 ? Math.Round(poTotal / poQty, 2) : 0,
                    InvUnitCost = req.TotalQty > 0 ? Math.Round(req.GrandTotal / req.TotalQty, 2) : 0,
                    PoTotal = poTotal,
                    InvTotal = req.GrandTotal,
                    VarianceAmount = varianceAmount,
                    IsApproved = matchStatus == "Matched",
                    AuditNotes = $"Auto 3-Way Match on {invoiceNo}"
                }, tx);
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newPurchaseId, $"Purchase invoice {invoiceNo} created successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create purchase: {ex.Message}"));
        }
    }

    [HttpPut("purchases/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager,Accountant")]
    public async Task<IActionResult> UpdatePurchase(Guid id, [FromBody] UpdatePurchaseRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var updateHeaderSql = @"
                UPDATE ""purchases""
                SET ""SupplierId"" = @SupplierId,
                    ""WarehouseId"" = @WarehouseId,
                    ""PurchaseOrderId"" = COALESCE(@PurchaseOrderId, ""PurchaseOrderId""),
                    ""GoodsReceivedNoteId"" = COALESCE(@GoodsReceivedNoteId, ""GoodsReceivedNoteId""),
                    ""PurchaseDate"" = @PurchaseDate,
                    ""SubTotal"" = @SubTotal,
                    ""TotalDiscount"" = @TotalDiscount,
                    ""TotalTax"" = @TotalTax,
                    ""ShippingCost"" = @ShippingCost,
                    ""GrandTotal"" = @GrandTotal,
                    ""TotalQty"" = @TotalQty,
                    ""DueAmount"" = GREATEST(0, @GrandTotal - ""PaidAmount""),
                    ""PaymentStatus"" = CASE 
                        WHEN ""PaidAmount"" >= @GrandTotal AND @GrandTotal > 0 THEN 'paid' 
                        WHEN ""PaidAmount"" > 0 THEN 'partial' 
                        ELSE 'unpaid' 
                    END,
                    ""Notes"" = @Notes,
                    ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";

            await conn.ExecuteAsync(updateHeaderSql, new
            {
                Id = id,
                TenantId = targetTenantId,
                req.SupplierId,
                req.WarehouseId,
                req.PurchaseOrderId,
                req.GoodsReceivedNoteId,
                PurchaseDate = req.PurchaseDate ?? DateTime.UtcNow,
                req.SubTotal,
                req.TotalDiscount,
                req.TotalTax,
                req.ShippingCost,
                req.GrandTotal,
                req.TotalQty,
                req.Notes
            }, tx);

            if (req.Items != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""purchaseitems"" WHERE ""PurchaseId"" = @Id;", new { Id = id }, tx);

                var insertItemSql = @"
                    INSERT INTO ""purchaseitems"" (
                        ""Id"", ""TenantId"", ""PurchaseId"", ""WarehouseId"", ""ProductId"", ""ProductVariantId"",
                        ""Quantity"", ""UnitCost"", ""UnitId"", ""DiscountType"", ""DiscountValue"", ""TotalDiscount"",
                        ""TaxType"", ""TaxValue"", ""TotalTax"", ""Total"", ""BatchNumber"", ""ExpiryDate"",
                        ""IsWarranty"", ""WarrantyMonths""
                    ) VALUES (
                        @Id, @TenantId, @PurchaseId, @WarehouseId, @ProductId, @ProductVariantId,
                        @Quantity, @UnitCost, @UnitId, @DiscountType, @DiscountValue, @TotalDiscount,
                        @TaxType, @TaxValue, @TotalTax, @Total, @BatchNumber, @ExpiryDate,
                        @IsWarranty, @WarrantyMonths
                    );";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        Id = Guid.NewGuid(),
                        TenantId = targetTenantId,
                        PurchaseId = id,
                        WarehouseId = item.WarehouseId ?? req.WarehouseId,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        item.UnitCost,
                        item.UnitId,
                        DiscountType = item.DiscountType ?? "percentage",
                        item.DiscountValue,
                        item.TotalDiscount,
                        TaxType = item.TaxType ?? "percentage",
                        item.TaxValue,
                        item.TotalTax,
                        item.Total,
                        item.BatchNumber,
                        item.ExpiryDate,
                        IsWarranty = item.IsWarranty,
                        WarrantyMonths = item.WarrantyMonths
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to update purchase: {ex.Message}"));
        }
    }

    [HttpDelete("purchases/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeletePurchase(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchases"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase not found."));

        return Ok(ApiResponse<bool>.Ok(true, "Purchase invoice deleted successfully."));
    }

    [HttpDelete("purchases/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeletePurchase(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(@"DELETE FROM ""purchasepayments"" WHERE ""PurchaseId"" = @Id;", new { Id = id }, tx);
            await conn.ExecuteAsync(@"DELETE FROM ""purchaseitems"" WHERE ""PurchaseId"" = @Id;", new { Id = id }, tx);
            var rows = await conn.ExecuteAsync(@"DELETE FROM ""purchases"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            if (rows == 0) { tx.Rollback(); return NotFound(ApiResponse<bool>.Fail("Purchase invoice not found.")); }
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase invoice permanently deleted."));
        }
        catch (Exception ex) { tx.Rollback(); return BadRequest(ApiResponse<bool>.Fail($"Hard delete failed: {ex.Message}")); }
    }

    [HttpGet("purchases/export")]
    public async Task<IActionResult> ExportPurchases([FromQuery] Guid? tenantId, [FromQuery] string? search, [FromQuery] string? status, [FromQuery] string format = "xlsx")
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT p.""InvoiceNo"", p.""PurchaseDate"", COALESCE(bp.""Name"", 'Unknown') AS ""SupplierName"",
                   p.""GrandTotal"", p.""PaidAmount"", p.""DueAmount"", p.""PurchaseStatus"", p.""PaymentStatus""
            FROM ""purchases"" p
            LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(p.""PurchaseStatus"") = LOWER(@Status))
            ORDER BY p.""PurchaseDate"" DESC;",
            new { TenantId = targetTenantId, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(), Status = string.IsNullOrWhiteSpace(status) || status == "all" ? null : status.Trim() })).ToList();

        if (format.Equals("xlsx", StringComparison.OrdinalIgnoreCase))
        {
            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("Purchases");
            var headers = new[] { "Invoice No", "Date", "Supplier", "Grand Total", "Paid", "Due", "Purchase Status", "Payment Status" };
            for (int c = 0; c < headers.Length; c++)
            {
                var cell = ws.Cell(1, c + 1); cell.Value = headers[c]; cell.Style.Font.Bold = true; cell.Style.Font.FontColor = XLColor.White; cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
            }
            for (int r = 0; r < rows.Count; r++)
            {
                var row = rows[r];
                ws.Cell(r + 2, 1).Value = Convert.ToString(row.InvoiceNo ?? "");
                ws.Cell(r + 2, 2).Value = DateTime.TryParse(Convert.ToString(row.PurchaseDate ?? ""), out DateTime pd) ? pd.ToString("yyyy-MM-dd") : "";
                ws.Cell(r + 2, 3).Value = Convert.ToString(row.SupplierName ?? "");
                ws.Cell(r + 2, 4).Value = Convert.ToDecimal(row.GrandTotal ?? 0);
                ws.Cell(r + 2, 5).Value = Convert.ToDecimal(row.PaidAmount ?? 0);
                ws.Cell(r + 2, 6).Value = Convert.ToDecimal(row.DueAmount ?? 0);
                ws.Cell(r + 2, 7).Value = Convert.ToString(row.PurchaseStatus ?? "");
                ws.Cell(r + 2, 8).Value = Convert.ToString(row.PaymentStatus ?? "");
            }
            ws.Columns().AdjustToContents();
            using var ms = new MemoryStream(); wb.SaveAs(ms);
            return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"purchases_{DateTime.UtcNow:yyyyMMdd}.xlsx");
        }
        var sb = new StringBuilder("Invoice No,Date,Supplier,Grand Total,Paid,Due,Status,Payment Status\n");
        foreach (var row in rows) sb.AppendLine($"\"{row.InvoiceNo}\",\"{row.PurchaseDate}\",\"{row.SupplierName}\",{row.GrandTotal},{row.PaidAmount},{row.DueAmount},\"{row.PurchaseStatus}\",\"{row.PaymentStatus}\"");
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"purchases_{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("purchases/{id:guid}/print")]
    public async Task<IActionResult> PrintPurchase(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var header = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT p.*, COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName""
            FROM ""purchases"" p LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            WHERE p.""Id"" = @Id AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE;", new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<object>.Fail("Purchase not found."));
        var items = (await conn.QueryAsync<dynamic>(@"SELECT pi.*, COALESCE(prod.""Name"", 'Product') AS ""ProductName"" FROM ""purchaseitems"" pi LEFT JOIN ""products"" prod ON pi.""ProductId"" = prod.""Id"" WHERE pi.""PurchaseId"" = @Id;", new { Id = id })).ToList();
        return Ok(ApiResponse<object>.Ok(new { VoucherTitle = "OFFICIAL PURCHASE INVOICE VOUCHER", Header = header, Items = items }));
    }

    [HttpPost("purchases/{id:guid}/payments")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,Accountant")]
    public async Task<IActionResult> RecordPurchasePayment(Guid id, [FromBody] RecordPaymentRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var purchase = await conn.QuerySingleOrDefaultAsync<PurchaseHeaderRowDto>(
            @"SELECT ""Id"", ""SupplierId"", ""GrandTotal"", ""PaidAmount"" FROM ""purchases"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { Id = id, TenantId = targetTenantId });

        if (purchase == null) return NotFound(ApiResponse<bool>.Fail("Purchase not found."));

        var insertPaymentSql = @"
            INSERT INTO ""purchasepayments"" (
                ""Id"", ""TenantId"", ""PurchaseId"", ""SupplierId"", ""PaymentMethod"",
                ""PaymentDate"", ""Amount"", ""ReferenceNo"", ""Note""
            ) VALUES (
                gen_random_uuid(), @TenantId, @PurchaseId, @SupplierId, @PaymentMethod,
                @PaymentDate, @Amount, @ReferenceNo, @Note
            );";

        await conn.ExecuteAsync(insertPaymentSql, new
        {
            TenantId = targetTenantId,
            PurchaseId = id,
            SupplierId = req.SupplierId ?? purchase.SupplierId,
            PaymentMethod = req.PaymentMethod ?? "Cash",
            PaymentDate = req.PaymentDate ?? DateTime.UtcNow,
            req.Amount,
            req.ReferenceNo,
            req.Note
        });

        // Recalculate total paid
        var totalPaid = await conn.ExecuteScalarAsync<decimal>(
            @"SELECT COALESCE(SUM(""Amount""), 0) FROM ""purchasepayments"" WHERE ""PurchaseId"" = @Id;",
            new { Id = id });

        decimal due = purchase.GrandTotal - totalPaid;
        if (due < 0) due = 0;
        string pStatus = totalPaid >= purchase.GrandTotal && purchase.GrandTotal > 0 ? "paid" : (totalPaid > 0 ? "partial" : "unpaid");

        await conn.ExecuteAsync(@"
            UPDATE ""purchases"" 
            SET ""PaidAmount"" = @PaidAmount, ""DueAmount"" = @DueAmount, ""PaymentStatus"" = @PaymentStatus, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id;",
            new { Id = id, PaidAmount = totalPaid, DueAmount = due, PaymentStatus = pStatus });

        return Ok(ApiResponse<bool>.Ok(true, "Payment logged successfully."));
    }

    // =========================================================================
    // PURCHASE PAYMENTS REGISTER & VOUCHERS - 100% REPLICATED
    // =========================================================================

    [HttpGet("payments")]
    public async Task<IActionResult> GetPurchasePayments(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] Guid? supplierId,
        [FromQuery] string? paymentMethod,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                pp.""Id"", pp.""TenantId"", pp.""PurchaseId"",
                COALESCE(p.""InvoiceNo"", 'INV-UNKNOWN') AS ""InvoiceNo"",
                COALESCE(p.""PurchaseDate"", pp.""PaymentDate"") AS ""PurchaseDate"",
                pp.""SupplierId"",
                COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName"",
                pp.""PaymentMethod"",
                pp.""PaymentDate"",
                pp.""Amount"",
                pp.""ReferenceNo"",
                pp.""Note"",
                COALESCE(p.""GrandTotal"", 0) AS ""InvoiceGrandTotal"",
                COALESCE(p.""PaidAmount"", 0) AS ""InvoicePaidAmount"",
                COALESCE(p.""DueAmount"", 0) AS ""InvoiceDueAmount"",
                COALESCE(p.""PaymentStatus"", 'unpaid') AS ""InvoicePaymentStatus"",
                pp.""CreatedAt""
            FROM ""purchasepayments"" pp
            LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id""
            LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
            WHERE pp.""TenantId"" = @TenantId
              AND (@Search IS NULL OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR pp.""ReferenceNo"" ILIKE CONCAT('%', @Search, '%'))
              AND (@SupplierId::uuid IS NULL OR pp.""SupplierId"" = @SupplierId::uuid)
              AND (@PaymentMethod IS NULL OR LOWER(pp.""PaymentMethod"") = LOWER(@PaymentMethod))
              AND (@FromDate::timestamp IS NULL OR pp.""PaymentDate"" >= @FromDate::timestamp)
              AND (@ToDate::timestamp IS NULL OR pp.""PaymentDate"" <= @ToDate::timestamp)
            ORDER BY pp.""PaymentDate"" DESC, pp.""CreatedAt"" DESC;";

        var list = (await conn.QueryAsync<PurchasePaymentVoucherDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            SupplierId = supplierId,
            PaymentMethod = string.IsNullOrWhiteSpace(paymentMethod) || paymentMethod.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : paymentMethod.Trim(),
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        var kpiSql = @"
            SELECT 
                COALESCE(SUM(""GrandTotal""), 0) AS ""TotalInvoiced"",
                COALESCE(SUM(""PaidAmount""), 0) AS ""TotalPaid"",
                COALESCE(SUM(""DueAmount""), 0) AS ""TotalDue""
            FROM ""purchases""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";

        var purchaseTotals = await conn.QueryFirstOrDefaultAsync<dynamic>(kpiSql, new { TenantId = targetTenantId });

        var kpi = new PurchasePaymentKpiDto
        {
            TotalInvoiced = (decimal)(purchaseTotals?.TotalInvoiced ?? 0),
            TotalPaid = (decimal)(purchaseTotals?.TotalPaid ?? 0),
            TotalDue = (decimal)(purchaseTotals?.TotalDue ?? 0),
            TotalVouchers = list.Count
        };

        return Ok(ApiResponse<PurchasePaymentsListResponseDto>.Ok(new PurchasePaymentsListResponseDto
        {
            Items = list,
            Kpi = kpi
        }));
    }

    [HttpGet("payments/{id:guid}")]
    public async Task<IActionResult> GetPurchasePaymentById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                pp.""Id"",
                pp.""TenantId"",
                pp.""CompanyId"",
                pp.""BranchId"",
                pp.""PurchaseId"",
                p.""InvoiceNo"" AS ""PurchaseInvoiceNo"",
                pp.""SupplierId"",
                s.""Name"" AS ""SupplierName"",
                pp.""PaymentDate"",
                pp.""Amount"",
                pp.""PaymentMethod"",
                pp.""ReferenceNo"",
                pp.""Note"",
                p.""GrandTotal"" AS ""InvoiceTotalAmount"",
                p.""PaidAmount"" AS ""InvoicePaidAmount"",
                p.""DueAmount"" AS ""InvoiceDueAmount"",
                p.""PaymentStatus"" AS ""InvoicePaymentStatus""
            FROM ""purchasepayments"" pp
            JOIN ""suppliers"" s ON pp.""SupplierId"" = s.""Id""
            LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id""
            WHERE pp.""Id"" = @Id AND pp.""TenantId"" = @TenantId
            LIMIT 1;";

        var voucher = await conn.QueryFirstOrDefaultAsync<PurchasePaymentVoucherDto>(sql, new { Id = id, TenantId = targetTenantId });
        if (voucher == null)
            return NotFound(ApiResponse<string>.Fail("Payment voucher not found"));

        return Ok(ApiResponse<PurchasePaymentVoucherDto>.Ok(voucher));
    }

    [HttpGet("payments/due-invoices")]
    public async Task<IActionResult> GetDueInvoices([FromQuery] Guid? tenantId, [FromQuery] Guid? supplierId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                p.""Id"", p.""InvoiceNo"", p.""PurchaseDate"", p.""SupplierId"",
                COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName"",
                p.""GrandTotal"", p.""PaidAmount"", p.""DueAmount"", p.""PaymentStatus""
            FROM ""purchases"" p
            LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            WHERE p.""TenantId"" = @TenantId
              AND p.""IsDeleted"" = FALSE
              AND p.""DueAmount"" > 0
              AND (@SupplierId::uuid IS NULL OR p.""SupplierId"" = @SupplierId::uuid)
            ORDER BY p.""PurchaseDate"" DESC;";

        var list = (await conn.QueryAsync<DueInvoiceDto>(sql, new { TenantId = targetTenantId, SupplierId = supplierId })).ToList();
        return Ok(ApiResponse<List<DueInvoiceDto>>.Ok(list));
    }

    [HttpGet("payments/supplier-dues")]
    public async Task<IActionResult> GetSupplierDues(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                bp.""Id"" AS ""SupplierId"",
                COALESCE(bp.""Code"", 'PRT-' || SUBSTRING(bp.""Id""::text, 1, 6)) AS ""SupplierCode"",
                bp.""Name"" AS ""SupplierName"",
                COALESCE(bp.""Phone"", 'N/A') AS ""MobileNo"",
                COALESCE(SUM(p.""GrandTotal""), 0) AS ""TotalAmount"",
                0.00 AS ""ReturnAmount"",
                COALESCE(SUM(p.""PaidAmount""), 0) AS ""PaymentAmount"",
                COALESCE(SUM(p.""DueAmount""), 0) AS ""DueAmount"",
                COUNT(p.""Id"") AS ""BillsCount""
            FROM ""businesspartners"" bp
            LEFT JOIN ""purchases"" p ON bp.""Id"" = p.""SupplierId"" AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
            WHERE bp.""TenantId"" = @TenantId
              AND bp.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR bp.""Code"" ILIKE CONCAT('%', @Search, '%'))
            GROUP BY bp.""Id"", bp.""Code"", bp.""Name"", bp.""Phone""
            ORDER BY ""DueAmount"" DESC, bp.""Name"" ASC;";

        var list = (await conn.QueryAsync<SupplierDueSummaryDto>(sql, new 
        { 
            TenantId = targetTenantId, 
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim()
        })).ToList();

        return Ok(ApiResponse<List<SupplierDueSummaryDto>>.Ok(list));
    }

    [HttpPost("payments")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,Accountant")]
    public async Task<IActionResult> RecordStandalonePayment([FromBody] CreateStandalonePaymentRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var purchase = await conn.QuerySingleOrDefaultAsync<PurchaseHeaderRowDto>(
            @"SELECT ""Id"", ""SupplierId"", ""GrandTotal"", ""PaidAmount"", ""DueAmount"" FROM ""purchases"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { Id = req.PurchaseId, TenantId = targetTenantId });

        if (purchase == null) return NotFound(ApiResponse<bool>.Fail("Purchase invoice not found."));

        if (req.Amount <= 0) return BadRequest(ApiResponse<bool>.Fail("Payment amount must be greater than zero."));

        var insertPaymentSql = @"
            INSERT INTO ""purchasepayments"" (
                ""Id"", ""TenantId"", ""PurchaseId"", ""SupplierId"", ""PaymentMethod"",
                ""PaymentDate"", ""Amount"", ""ReferenceNo"", ""Note""
            ) VALUES (
                gen_random_uuid(), @TenantId, @PurchaseId, @SupplierId, @PaymentMethod,
                @PaymentDate, @Amount, @ReferenceNo, @Note
            );";

        await conn.ExecuteAsync(insertPaymentSql, new
        {
            TenantId = targetTenantId,
            PurchaseId = req.PurchaseId,
            SupplierId = req.SupplierId ?? purchase.SupplierId,
            PaymentMethod = string.IsNullOrWhiteSpace(req.PaymentMethod) ? "Cash" : req.PaymentMethod.Trim(),
            PaymentDate = req.PaymentDate ?? DateTime.UtcNow,
            req.Amount,
            req.ReferenceNo,
            req.Note
        });

        // Recalculate total paid
        var totalPaid = await conn.ExecuteScalarAsync<decimal>(
            @"SELECT COALESCE(SUM(""Amount""), 0) FROM ""purchasepayments"" WHERE ""PurchaseId"" = @Id;",
            new { Id = req.PurchaseId });

        decimal due = purchase.GrandTotal - totalPaid;
        if (due < 0) due = 0;
        string pStatus = totalPaid >= purchase.GrandTotal && purchase.GrandTotal > 0 ? "paid" : (totalPaid > 0 ? "partial" : "unpaid");

        await conn.ExecuteAsync(@"
            UPDATE ""purchases"" 
            SET ""PaidAmount"" = @PaidAmount, ""DueAmount"" = @DueAmount, ""PaymentStatus"" = @PaymentStatus, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id;",
            new { Id = req.PurchaseId, PaidAmount = totalPaid, DueAmount = due, PaymentStatus = pStatus });

        return Ok(ApiResponse<bool>.Ok(true, "Payment recorded successfully and purchase invoice updated."));
    }

    [HttpDelete("payments/{id:guid}")]
    [HttpDelete("payments/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,Accountant")]
    public async Task<IActionResult> DeletePayment(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var payment = await conn.QueryFirstOrDefaultAsync<dynamic>(@"SELECT ""Id"", ""PurchaseId"" FROM ""purchasepayments"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (payment == null) return NotFound(ApiResponse<bool>.Fail("Payment not found."));
        Guid purchaseId = (Guid)payment.PurchaseId;
        await conn.ExecuteAsync(@"DELETE FROM ""purchasepayments"" WHERE ""Id"" = @Id;", new { Id = id });
        var totalPaid = await conn.ExecuteScalarAsync<decimal>(@"SELECT COALESCE(SUM(""Amount""), 0) FROM ""purchasepayments"" WHERE ""PurchaseId"" = @PurchaseId;", new { PurchaseId = purchaseId });
        var grandTotal = await conn.ExecuteScalarAsync<decimal>(@"SELECT COALESCE(""GrandTotal"", 0) FROM ""purchases"" WHERE ""Id"" = @PurchaseId;", new { PurchaseId = purchaseId });
        decimal due = Math.Max(0, grandTotal - totalPaid);
        string pStatus = totalPaid >= grandTotal && grandTotal > 0 ? "paid" : (totalPaid > 0 ? "partial" : "unpaid");
        await conn.ExecuteAsync(@"UPDATE ""purchases"" SET ""PaidAmount"" = @PaidAmount, ""DueAmount"" = @DueAmount, ""PaymentStatus"" = @PaymentStatus, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @PurchaseId;", new { PurchaseId = purchaseId, PaidAmount = totalPaid, DueAmount = due, PaymentStatus = pStatus });
        return Ok(ApiResponse<bool>.Ok(true, "Payment deleted and invoice balance recalculated."));
    }

    [HttpGet("payments/export")]
    public async Task<IActionResult> ExportPayments([FromQuery] Guid? tenantId, [FromQuery] string? search, [FromQuery] string format = "xlsx")
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT pp.""PaymentDate"", pp.""ReferenceNo"", COALESCE(p.""InvoiceNo"", '-') AS ""InvoiceNo"",
                   COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName"", pp.""PaymentMethod"", pp.""Amount"", COALESCE(pp.""Note"", '') AS ""Note""
            FROM ""purchasepayments"" pp
            LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id""
            LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
            WHERE pp.""TenantId"" = @TenantId
              AND (@Search IS NULL OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR pp.""ReferenceNo"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY pp.""PaymentDate"" DESC;", new { TenantId = targetTenantId, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim() })).ToList();

        if (format.Equals("xlsx", StringComparison.OrdinalIgnoreCase))
        {
            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("Payments");
            var headers = new[] { "Payment Date", "Reference No", "Invoice No", "Supplier", "Method", "Amount", "Note" };
            for (int c = 0; c < headers.Length; c++)
            {
                var cell = ws.Cell(1, c + 1); cell.Value = headers[c]; cell.Style.Font.Bold = true; cell.Style.Font.FontColor = XLColor.White; cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
            }
            for (int r = 0; r < rows.Count; r++)
            {
                var row = rows[r];
                ws.Cell(r + 2, 1).Value = DateTime.TryParse(Convert.ToString(row.PaymentDate ?? ""), out DateTime pd) ? pd.ToString("yyyy-MM-dd") : "";
                ws.Cell(r + 2, 2).Value = Convert.ToString(row.ReferenceNo ?? "");
                ws.Cell(r + 2, 3).Value = Convert.ToString(row.InvoiceNo ?? "");
                ws.Cell(r + 2, 4).Value = Convert.ToString(row.SupplierName ?? "");
                ws.Cell(r + 2, 5).Value = Convert.ToString(row.PaymentMethod ?? "");
                ws.Cell(r + 2, 6).Value = Convert.ToDecimal(row.Amount ?? 0);
                ws.Cell(r + 2, 7).Value = Convert.ToString(row.Note ?? "");
            }
            ws.Columns().AdjustToContents();
            using var ms = new MemoryStream(); wb.SaveAs(ms);
            return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"purchase_payments_{DateTime.UtcNow:yyyyMMdd}.xlsx");
        }
        var sb = new StringBuilder("Payment Date,Reference No,Invoice No,Supplier,Method,Amount,Note\n");
        foreach (var row in rows) sb.AppendLine($"\"{row.PaymentDate}\",\"{row.ReferenceNo}\",\"{row.InvoiceNo}\",\"{row.SupplierName}\",\"{row.PaymentMethod}\",{row.Amount},\"{row.Note}\"");
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"purchase_payments_{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("payments/{id:guid}/print")]
    public async Task<IActionResult> PrintPayment(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var voucher = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT pp.*, COALESCE(p.""InvoiceNo"", '-') AS ""InvoiceNo"", COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName""
            FROM ""purchasepayments"" pp LEFT JOIN ""purchases"" p ON pp.""PurchaseId"" = p.""Id"" LEFT JOIN ""businesspartners"" bp ON pp.""SupplierId"" = bp.""Id""
            WHERE pp.""Id"" = @Id AND pp.""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (voucher == null) return NotFound(ApiResponse<object>.Fail("Payment voucher not found."));
        return Ok(ApiResponse<object>.Ok(new { VoucherTitle = "OFFICIAL SUPPLIER PAYMENT VOUCHER", Header = voucher }));
    }

    [HttpPost("purchases/{id:guid}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> UpdatePurchaseStatus(Guid id, [FromBody] UpdatePurchaseStatusRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchases"" SET ""PurchaseStatus"" = @Status, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Status = req.Status.ToLowerInvariant() });
        return Ok(ApiResponse<bool>.Ok(true, $"Purchase status updated to {req.Status}."));
    }

    [HttpPost("purchases/{id:guid}/complete")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> CompletePurchase(Guid id, [FromQuery] Guid? tenantId)
    {
        return await UpdatePurchaseStatus(id, new UpdatePurchaseStatusRequest("completed"), tenantId);
    }

    [HttpPost("purchases/{id:guid}/cancel")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CancelPurchase(Guid id, [FromQuery] Guid? tenantId)
    {
        return await UpdatePurchaseStatus(id, new UpdatePurchaseStatusRequest("cancelled"), tenantId);
    }

    // --- SUPPLIERS QUICK LIST ---
    [HttpGet("suppliers")]
    public async Task<IActionResult> GetSuppliersDropdown([FromQuery] Guid? tenantId, [FromQuery] string? search)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", ""Email"", ""Phone"", ""Address"", ""TaxNumber"",
                   ""CreditLimit"", ""CreditDays"", ""Balance"", ""IsActive"", ""CreatedAt""
            FROM ""businesspartners""
            WHERE ""TenantId"" = @TenantId AND ""Type"" IN (2, 3) AND ""IsDeleted"" = FALSE
              AND (@Search IS NULL OR ""Name"" ILIKE CONCAT('%', @Search, '%') OR ""Code"" ILIKE CONCAT('%', @Search, '%') OR ""Phone"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY ""Name"" ASC;";
        var searchParam = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        var list = await conn.QueryAsync<SupplierRowDto>(sql, new { TenantId = targetTenantId, Search = searchParam });
        return Ok(ApiResponse<IEnumerable<SupplierRowDto>>.Ok(list));
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders(
        [FromQuery] Guid? tenantId,
        [FromQuery] Guid? companyId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] Guid? supplierId,
        [FromQuery] Guid? branchId,
        [FromQuery] Guid? createdBy,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                po.""Id"", po.""TenantId"", po.""CompanyId"", po.""BranchId"", po.""SupplierId"",
                COALESCE(b.""Name"", 'Head Office') AS ""BranchName"",
                po.""CreatedBy"",
                COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), u.""Email"", 'System') AS ""CreatedByName"",
                COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName"",
                bp.""Phone"" AS ""SupplierPhone"",
                bp.""Email"" AS ""SupplierEmail"",
                po.""PoNumber"",
                po.""OrderDate"",
                po.""ExpectedDeliveryDate"",
                po.""RequisitionId"",
                pr.""PrNumber"" AS ""RequisitionNo"",
                po.""RfqId"",
                rfq.""RfqCode"",
                po.""CsId"",
                cs.""CsNumber"",
                COALESCE(po.""SubTotal"", 0) AS ""SubTotal"",
                COALESCE(po.""DiscountAmount"", 0) AS ""DiscountAmount"",
                COALESCE(po.""TaxAmount"", 0) AS ""TaxAmount"",
                COALESCE(po.""ShippingCost"", 0) AS ""ShippingCost"",
                COALESCE(po.""TotalAmount"", 0) AS ""TotalAmount"",
                LOWER(COALESCE(po.""Status"", 'draft')) AS ""Status"",
                COALESCE(po.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(po.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                po.""CurrentApproverRole"",
                po.""RejectionReason"",
                (SELECT COUNT(*) FROM ""purchaseorderlines"" pol WHERE pol.""PurchaseOrderId"" = po.""Id"") AS ""ItemsCount"",
                COALESCE((SELECT SUM(pol.""Quantity"") FROM ""purchaseorderlines"" pol WHERE pol.""PurchaseOrderId"" = po.""Id""), 0) AS ""TotalOrderedQty"",
                COALESCE((SELECT SUM(pol.""ReceivedQuantity"") FROM ""purchaseorderlines"" pol WHERE pol.""PurchaseOrderId"" = po.""Id""), 0) AS ""TotalReceivedQty"",
                po.""Notes"",
                po.""TermsAndConditions"",
                po.""CreatedAt""
            FROM ""purchaseorders"" po
            LEFT JOIN ""branches"" b ON po.""BranchId"" = b.""Id""
            LEFT JOIN ""users"" u ON po.""CreatedBy"" = u.""Id""
            LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
            LEFT JOIN ""purchaserequisitions"" pr ON po.""RequisitionId"" = pr.""Id""
            LEFT JOIN ""requestforquotations"" rfq ON po.""RfqId"" = rfq.""Id""
            LEFT JOIN ""comparativestatements"" cs ON po.""CsId"" = cs.""Id""
            WHERE po.""TenantId"" = @TenantId
              AND po.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR po.""PoNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR pr.""PrNumber"" ILIKE CONCAT('%', @Search, '%') OR rfq.""RfqCode"" ILIKE CONCAT('%', @Search, '%') OR cs.""CsNumber"" ILIKE CONCAT('%', @Search, '%'))
              AND (@SupplierId::uuid IS NULL OR po.""SupplierId"" = @SupplierId::uuid)
              AND (@BranchId::uuid IS NULL OR po.""BranchId"" = @BranchId::uuid)
              AND (@CreatedBy::uuid IS NULL OR po.""CreatedBy"" = @CreatedBy::uuid)
              AND (@FromDate::timestamp IS NULL OR po.""OrderDate"" >= @FromDate::timestamp)
              AND (@ToDate::timestamp IS NULL OR po.""OrderDate"" <= @ToDate::timestamp)
            ORDER BY po.""OrderDate"" DESC, po.""CreatedAt"" DESC;";

        var allList = (await conn.QueryAsync<PurchaseOrderRowDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            SupplierId = supplierId,
            BranchId = branchId,
            CreatedBy = createdBy,
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        // Calculate KPI stats before filtering by status
        var kpi = new PurchaseOrderKpiDto
        {
            TotalOrders = allList.Count,
            DraftCount = allList.Count(o => o.Status == "draft"),
            SentCount = allList.Count(o => o.Status == "sent" || o.Status == "approved"),
            PartialCount = allList.Count(o => o.Status == "partial" || o.Status == "partiallyreceived"),
            CompletedCount = allList.Count(o => o.Status == "completed" || o.Status == "received"),
            CancelledCount = allList.Count(o => o.Status == "cancelled"),
            TotalValue = allList.Sum(o => o.TotalAmount)
        };

        var filteredList = allList;
        if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            var s = status.Trim().ToLowerInvariant();
            if (s == "sent")
                filteredList = allList.Where(o => o.Status == "sent" || o.Status == "approved").ToList();
            else if (s == "partial")
                filteredList = allList.Where(o => o.Status == "partial" || o.Status == "partiallyreceived").ToList();
            else if (s == "completed")
                filteredList = allList.Where(o => o.Status == "completed" || o.Status == "received").ToList();
            else if (s == "pending")
                filteredList = allList.Where(o => o.Status == "pending" || o.Status == "pending_approval" || o.Status == "review").ToList();
            else
                filteredList = allList.Where(o => o.Status == s).ToList();
        }

        return Ok(ApiResponse<PurchaseOrderListResponseDto>.Ok(new PurchaseOrderListResponseDto
        {
            Items = filteredList,
            Kpi = kpi
        }));
    }

    [HttpGet("orders/{id:guid}")]
    public async Task<IActionResult> GetOrderById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                po.""Id"", po.""TenantId"", po.""CompanyId"", po.""BranchId"", po.""SupplierId"",
                COALESCE(bp.""Name"", 'Unknown Supplier') AS ""SupplierName"",
                bp.""Phone"" AS ""SupplierPhone"",
                bp.""Email"" AS ""SupplierEmail"",
                bp.""Address"" AS ""SupplierAddress"",
                po.""PoNumber"",
                po.""OrderDate"",
                po.""ExpectedDeliveryDate"",
                po.""RequisitionId"",
                pr.""PrNumber"" AS ""RequisitionNo"",
                po.""RfqId"",
                rfq.""RfqCode"",
                po.""CsId"",
                cs.""CsNumber"",
                COALESCE(po.""SubTotal"", 0) AS ""SubTotal"",
                COALESCE(po.""DiscountAmount"", 0) AS ""DiscountAmount"",
                COALESCE(po.""TaxAmount"", 0) AS ""TaxAmount"",
                COALESCE(po.""ShippingCost"", 0) AS ""ShippingCost"",
                COALESCE(po.""TotalAmount"", 0) AS ""TotalAmount"",
                LOWER(COALESCE(po.""Status"", 'draft')) AS ""Status"",
                COALESCE(po.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(po.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                po.""CurrentApproverRole"",
                po.""RejectionReason"",
                po.""Notes"",
                po.""TermsAndConditions"",
                po.""CreatedAt""
            FROM ""purchaseorders"" po
            LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
            LEFT JOIN ""purchaserequisitions"" pr ON po.""RequisitionId"" = pr.""Id""
            LEFT JOIN ""requestforquotations"" rfq ON po.""RfqId"" = rfq.""Id""
            LEFT JOIN ""comparativestatements"" cs ON po.""CsId"" = cs.""Id""
            WHERE po.""Id"" = @Id AND po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE;";

        var header = await conn.QueryFirstOrDefaultAsync<PurchaseOrderDetailsDto>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<PurchaseOrderDetailsDto>.Fail("Purchase order not found."));

        var linesSql = @"
            SELECT 
                pol.""Id"", pol.""PurchaseOrderId"", pol.""ProductId"",
                pol.""ProductVariantId"", COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                COALESCE(p.""Name"", 'Unknown Product') AS ""ProductName"",
                COALESCE(p.""SKU"", '') AS ""Sku"",
                NULL AS ""ImageUrl"",
                pol.""Quantity"",
                pol.""UnitPrice"",
                pol.""UnitId"",
                COALESCE(u.""Name"", 'Pcs') AS ""UnitName"",
                COALESCE(pol.""DiscountAmount"", 0) AS ""DiscountAmount"",
                COALESCE(pol.""TaxAmount"", 0) AS ""TaxAmount"",
                COALESCE(pol.""TaxPercent"", 0) AS ""TaxPercent"",
                COALESCE(pol.""TotalLineAmount"", (pol.""Quantity"" * pol.""UnitPrice"")) AS ""TotalLineAmount"",
                COALESCE(pol.""ReceivedQuantity"", 0) AS ""ReceivedQuantity"",
                GREATEST(0, pol.""Quantity"" - COALESCE(pol.""ReceivedQuantity"", 0)) AS ""RemainingQuantity"",
                pol.""Notes""
            FROM ""purchaseorderlines"" pol
            LEFT JOIN ""products"" p ON pol.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON pol.""ProductVariantId"" = pv.""Id""
            LEFT JOIN ""units"" u ON pol.""UnitId"" = u.""Id""
            WHERE pol.""PurchaseOrderId"" = @Id
            ORDER BY pol.""Id"" ASC;";

        header.Lines = (await conn.QueryAsync<PurchaseOrderLineItemDto>(linesSql, new { Id = id })).ToList();
        return Ok(ApiResponse<PurchaseOrderDetailsDto>.Ok(header));
    }

    [HttpGet("orders/{id:guid}/remaining-lines")]
    public async Task<IActionResult> GetOrderRemainingLines(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                pol.""Id"", pol.""PurchaseOrderId"", pol.""ProductId"",
                pol.""ProductVariantId"", COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                COALESCE(p.""Name"", 'Unknown Product') AS ""ProductName"",
                COALESCE(p.""SKU"", '') AS ""Sku"",
                NULL AS ""ImageUrl"",
                pol.""Quantity"",
                pol.""UnitPrice"",
                pol.""UnitId"",
                COALESCE(u.""Name"", 'Pcs') AS ""UnitName"",
                COALESCE(pol.""ReceivedQuantity"", 0) AS ""ReceivedQuantity"",
                GREATEST(0, pol.""Quantity"" - COALESCE(pol.""ReceivedQuantity"", 0)) AS ""RemainingQuantity""
            FROM ""purchaseorderlines"" pol
            LEFT JOIN ""products"" p ON pol.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON pol.""ProductVariantId"" = pv.""Id""
            LEFT JOIN ""units"" u ON pol.""UnitId"" = u.""Id""
            WHERE pol.""PurchaseOrderId"" = @Id
              AND pol.""Quantity"" > COALESCE(pol.""ReceivedQuantity"", 0)
            ORDER BY pol.""Id"" ASC;";

        var lines = (await conn.QueryAsync<PurchaseOrderLineItemDto>(sql, new { Id = id })).ToList();
        return Ok(ApiResponse<List<PurchaseOrderLineItemDto>>.Ok(lines));
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateOrderFull([FromBody] CreatePurchaseOrderFullRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var companyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var branchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");
        var userId = Guid.Parse("33333333-3333-3333-3333-333333333333");
        var newPoId = Guid.NewGuid();

        using var conn = _dbConnectionFactory.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            if (req.RequisitionId.HasValue && req.RequisitionId.Value != Guid.Empty)
            {
                var prStatus = await conn.QuerySingleOrDefaultAsync<string?>(@"
                    SELECT ""Status"" FROM ""purchaserequisitions""
                    WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
                    new { Id = req.RequisitionId.Value, TenantId = targetTenantId }, tx);
                if (prStatus == null || !string.Equals(prStatus, "Approved", StringComparison.OrdinalIgnoreCase))
                {
                    tx.Rollback();
                    return BadRequest(ApiResponse<Guid>.Fail($"Only an Approved Purchase Requisition can be used to create a Purchase Order (current status: {prStatus ?? "Not Found"})."));
                }
            }

            if (req.RfqId.HasValue && req.RfqId.Value != Guid.Empty)
            {
                var rfqStatus = await conn.QuerySingleOrDefaultAsync<string?>(@"
                    SELECT ""Status"" FROM ""requestforquotations""
                    WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
                    new { Id = req.RfqId.Value, TenantId = targetTenantId }, tx);
                if (rfqStatus == null || !string.Equals(rfqStatus, "Approved", StringComparison.OrdinalIgnoreCase))
                {
                    tx.Rollback();
                    return BadRequest(ApiResponse<Guid>.Fail($"Only an Approved RFQ can be used to create a Purchase Order (current status: {rfqStatus ?? "Not Found"})."));
                }
            }

            var poNumber = string.IsNullOrWhiteSpace(req.PoNumber)
                ? $"PO-{DateTime.UtcNow:yyyyMM}-{new Random().Next(100, 999)}"
                : req.PoNumber.Trim();

            var matchedWf = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT ""Id""
                FROM ""approvalworkflows""
                WHERE ""TenantId"" = @TenantId
                  AND ""IsActive"" = TRUE
                  AND LOWER(""TransactionType"") IN ('purchaseorder', 'purchase_order', 'po')
                  AND @Amount >= COALESCE(""MinAmount"", 0)
                  AND @Amount <= COALESCE(""MaxAmount"", 999999999)
                ORDER BY COALESCE(""MinAmount"", 0) DESC, ""CreatedAt"" DESC
                LIMIT 1;", new { TenantId = targetTenantId, Amount = req.TotalAmount }, tx);

            Guid? workflowId = matchedWf?.Id;
            int totalSteps = 1;
            string? firstApproverRole = "PurchaseManager";
            if (workflowId.HasValue)
            {
                var wfSteps = (await conn.QueryAsync<dynamic>(@"
                    SELECT ""StepNumber"", ""ApproverRole""
                    FROM ""approvalworkflowsteps""
                    WHERE ""WorkflowId"" = @WorkflowId AND ""TenantId"" = @TenantId
                    ORDER BY ""StepNumber"" ASC;", new { WorkflowId = workflowId.Value, TenantId = targetTenantId }, tx)).ToList();
                if (wfSteps.Count > 0)
                {
                    totalSteps = wfSteps.Count;
                    firstApproverRole = (string?)wfSteps[0].ApproverRole ?? "PurchaseManager";
                }
            }

            Guid? resolvedCsId = req.CsId;
            if (!resolvedCsId.HasValue && req.RfqId.HasValue)
            {
                resolvedCsId = await conn.QueryFirstOrDefaultAsync<Guid?>(@"
                    SELECT ""Id"" FROM ""comparativestatements""
                    WHERE ""RfqId"" = @RfqId AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
                    ORDER BY ""CreatedAt"" DESC LIMIT 1;",
                    new { RfqId = req.RfqId.Value, TenantId = targetTenantId }, tx);
            }

            var insertPoSql = @"
                INSERT INTO ""purchaseorders"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SupplierId"", ""PoNumber"",
                    ""OrderDate"", ""ExpectedDeliveryDate"", ""RequisitionId"", ""RfqId"", ""CsId"", ""SubTotal"",
                    ""DiscountAmount"", ""TaxAmount"", ""ShippingCost"", ""TotalAmount"",
                    ""Status"", ""ApprovalWorkflowId"", ""CurrentApprovalStep"", ""TotalApprovalSteps"", ""CurrentApproverRole"",
                    ""Notes"", ""TermsAndConditions"", ""CreatedBy"", ""CreatedAt""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @SupplierId, @PoNumber,
                    @OrderDate, @ExpectedDeliveryDate, @RequisitionId, @RfqId, @CsId, @SubTotal,
                    @DiscountAmount, @TaxAmount, @ShippingCost, @TotalAmount,
                    @Status, @ApprovalWorkflowId, 1, @TotalApprovalSteps, @CurrentApproverRole,
                    @Notes, @TermsAndConditions, @CreatedBy, CURRENT_TIMESTAMP
                );";

            await conn.ExecuteAsync(insertPoSql, new
            {
                Id = newPoId,
                TenantId = targetTenantId,
                CompanyId = companyId,
                BranchId = branchId,
                req.SupplierId,
                PoNumber = poNumber,
                OrderDate = req.OrderDate ?? DateTime.UtcNow,
                req.ExpectedDeliveryDate,
                req.RequisitionId,
                req.RfqId,
                CsId = resolvedCsId,
                req.SubTotal,
                req.DiscountAmount,
                req.TaxAmount,
                req.ShippingCost,
                req.TotalAmount,
                Status = string.IsNullOrWhiteSpace(req.Status) ? "pending" : req.Status.ToLowerInvariant(),
                ApprovalWorkflowId = workflowId,
                TotalApprovalSteps = totalSteps,
                CurrentApproverRole = firstApproverRole,
                req.Notes,
                req.TermsAndConditions,
                CreatedBy = userId
            }, tx);

            if (req.Lines != null && req.Lines.Count > 0)
            {
                var insertLineSql = @"
                    INSERT INTO ""purchaseorderlines"" (
                        ""Id"", ""PurchaseOrderId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"",
                        ""TotalLineAmount"", ""ReceivedQuantity"", ""UnitId"", ""DiscountAmount"",
                        ""TaxAmount"", ""TaxPercent"", ""Notes""
                    ) VALUES (
                        gen_random_uuid(), @PurchaseOrderId, @ProductId, @ProductVariantId, @Quantity, @UnitPrice,
                        @TotalLineAmount, 0, @UnitId, @DiscountAmount,
                        @TaxAmount, @TaxPercent, @Notes
                    );";

                foreach (var line in req.Lines)
                {
                    await conn.ExecuteAsync(insertLineSql, new
                    {
                        PurchaseOrderId = newPoId,
                        line.ProductId,
                        line.ProductVariantId,
                        line.Quantity,
                        line.UnitPrice,
                        line.TotalLineAmount,
                        line.UnitId,
                        line.DiscountAmount,
                        line.TaxAmount,
                        line.TaxPercent,
                        line.Notes
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newPoId, $"Purchase order {poNumber} created successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return StatusCode(500, ApiResponse<Guid>.Fail($"Failed to create purchase order: {ex.Message}"));
        }
    }

    [HttpPut("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> UpdateOrderFull(Guid id, [FromBody] CreatePurchaseOrderFullRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var updatePoSql = @"
                UPDATE ""purchaseorders"" SET
                    ""SupplierId"" = @SupplierId,
                    ""OrderDate"" = @OrderDate,
                    ""ExpectedDeliveryDate"" = @ExpectedDeliveryDate,
                    ""RequisitionId"" = @RequisitionId,
                    ""RfqId"" = @RfqId,
                    ""CsId"" = @CsId,
                    ""SubTotal"" = @SubTotal,
                    ""DiscountAmount"" = @DiscountAmount,
                    ""TaxAmount"" = @TaxAmount,
                    ""ShippingCost"" = @ShippingCost,
                    ""TotalAmount"" = @TotalAmount,
                    ""Status"" = @Status,
                    ""Notes"" = @Notes,
                    ""TermsAndConditions"" = @TermsAndConditions,
                    ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";

            var affected = await conn.ExecuteAsync(updatePoSql, new
            {
                Id = id,
                TenantId = targetTenantId,
                req.SupplierId,
                OrderDate = req.OrderDate ?? DateTime.UtcNow,
                req.ExpectedDeliveryDate,
                req.RequisitionId,
                req.RfqId,
                req.CsId,
                req.SubTotal,
                req.DiscountAmount,
                req.TaxAmount,
                req.ShippingCost,
                req.TotalAmount,
                Status = string.IsNullOrWhiteSpace(req.Status) ? "draft" : req.Status.ToLowerInvariant(),
                req.Notes,
                req.TermsAndConditions
            }, tx);

            if (affected == 0)
            {
                tx.Rollback();
                return NotFound(ApiResponse<bool>.Fail("Purchase order not found."));
            }

            if (req.Lines != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""purchaseorderlines"" WHERE ""PurchaseOrderId"" = @Id;", new { Id = id }, tx);

                var insertLineSql = @"
                    INSERT INTO ""purchaseorderlines"" (
                        ""Id"", ""PurchaseOrderId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"",
                        ""TotalLineAmount"", ""ReceivedQuantity"", ""UnitId"", ""DiscountAmount"",
                        ""TaxAmount"", ""TaxPercent"", ""Notes""
                    ) VALUES (
                        gen_random_uuid(), @PurchaseOrderId, @ProductId, @ProductVariantId, @Quantity, @UnitPrice,
                        @TotalLineAmount, 0, @UnitId, @DiscountAmount,
                        @TaxAmount, @TaxPercent, @Notes
                    );";

                foreach (var line in req.Lines)
                {
                    await conn.ExecuteAsync(insertLineSql, new
                    {
                        PurchaseOrderId = id,
                        line.ProductId,
                        line.ProductVariantId,
                        line.Quantity,
                        line.UnitPrice,
                        line.TotalLineAmount,
                        line.UnitId,
                        line.DiscountAmount,
                        line.TaxAmount,
                        line.TaxPercent,
                        line.Notes
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase order updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return StatusCode(500, ApiResponse<bool>.Fail($"Failed to update purchase order: {ex.Message}"));
        }
    }

    [HttpDelete("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchaseorders"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Purchase order deleted successfully."));
    }

    [HttpPost("orders/{id:guid}/send")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> SendPurchaseOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchaseorders"" SET ""Status"" = 'sent', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Purchase order sent to supplier successfully."));
    }

    [HttpPost("orders/{id:guid}/complete")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CompletePurchaseOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchaseorders"" SET ""Status"" = 'completed', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Purchase order marked as completed."));
    }

    [HttpPost("orders/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager,FinanceDirector")]
    public async Task<IActionResult> ApprovePurchaseOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var po = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT ""Id"", ""PoNumber"", ""Status"", ""ApprovalWorkflowId"",
                   COALESCE(""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                   COALESCE(""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                   ""CurrentApproverRole""
            FROM ""purchaseorders""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { Id = id, TenantId = targetTenantId });

        if (po == null) return NotFound(ApiResponse<bool>.Fail("Purchase order not found."));

        int currentStep = (int)po.CurrentApprovalStep;
        int totalSteps = (int)po.TotalApprovalSteps;
        Guid? workflowId = po.ApprovalWorkflowId;
        string? requiredRole = po.CurrentApproverRole;
        string prevStatus = (string?)po.Status ?? "pending";

        var userRoles = User.Claims
            .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .ToList();
        bool isAdmin = userRoles.Any(r => r.Equals("Admin", StringComparison.OrdinalIgnoreCase) || r.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase));
        if (!isAdmin && !string.IsNullOrWhiteSpace(requiredRole) && !userRoles.Any(r => r.Equals(requiredRole, StringComparison.OrdinalIgnoreCase)))
        {
            return BadRequest(ApiResponse<bool>.Fail($"Step {currentStep}/{totalSteps} requires approval from role: {requiredRole}."));
        }

        string newStatus;
        int nextStep = currentStep;
        string? nextRole = null;
        string message;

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
                    new { WorkflowId = workflowId.Value, TenantId = targetTenantId, StepNumber = nextStep });
            }
            nextRole ??= nextStep == totalSteps ? "FinanceDirector" : "PurchaseManager";
            newStatus = "underreview";
            message = $"Step {currentStep}/{totalSteps} approved. Forwarded to {nextRole}.";
        }
        else
        {
            newStatus = "approved";
            nextRole = null;
            message = totalSteps > 1
                ? $"Final step ({currentStep}/{totalSteps}) approved. Purchase Order is now Approved."
                : "Purchase Order approved.";
        }

        await conn.ExecuteAsync(@"
            UPDATE ""purchaseorders""
            SET ""Status"" = @NewStatus,
                ""CurrentApprovalStep"" = @NextStep,
                ""CurrentApproverRole"" = @NextRole,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new { NewStatus = newStatus, NextStep = nextStep, NextRole = nextRole, Id = id, TenantId = targetTenantId });

        var actorName = User.Identity?.Name ?? "Approver";
        await conn.ExecuteAsync(@"
            INSERT INTO ""documentapprovals"" (
                ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                ""PreviousStatus"", ""NewStatus""
            ) VALUES (
                gen_random_uuid(), @TenantId, 'PurchaseOrder', @DocumentId, @DocumentNumber,
                @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                @PreviousStatus, @NewStatus
            )",
            new
            {
                TenantId = targetTenantId,
                DocumentId = id,
                DocumentNumber = (string?)po.PoNumber ?? id.ToString()[..8],
                Action = newStatus == "approved" ? "Approve" : "StepApproved",
                ActionBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                ActionByName = actorName,
                Comments = message,
                PreviousStatus = prevStatus,
                NewStatus = newStatus
            });

        return Ok(ApiResponse<bool>.Ok(true, message));
    }

    [HttpPost("orders/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager,FinanceDirector")]
    public async Task<IActionResult> RejectPurchaseOrder(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"
            UPDATE ""purchaseorders""
            SET ""Status"" = 'rejected', ""RejectionReason"" = @Reason, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase order rejected."));
    }

    [HttpPost("orders/{id:guid}/cancel")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CancelPurchaseOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchaseorders"" SET ""Status"" = 'cancelled', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Purchase order cancelled."));
    }

    [HttpDelete("orders/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(@"DELETE FROM ""purchaseorderitems"" WHERE ""PurchaseOrderId"" = @Id;", new { Id = id }, tx);
            var rows = await conn.ExecuteAsync(@"DELETE FROM ""purchaseorders"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            if (rows == 0) { tx.Rollback(); return NotFound(ApiResponse<bool>.Fail("Purchase order not found.")); }
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase order permanently deleted."));
        }
        catch (Exception ex) { tx.Rollback(); return BadRequest(ApiResponse<bool>.Fail($"Hard delete failed: {ex.Message}")); }
    }

    [HttpGet("orders/export")]
    public async Task<IActionResult> ExportOrders([FromQuery] Guid? tenantId, [FromQuery] string? search, [FromQuery] string? status, [FromQuery] string format = "xlsx")
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT po.""PoNumber"", po.""OrderDate"", COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName"",
                   COALESCE(po.""TotalAmount"", 0) AS ""TotalAmount"", po.""Status"", COALESCE(po.""Notes"", '') AS ""Notes""
            FROM ""purchaseorders"" po
            LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
            WHERE po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR po.""PoNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR pr.""PrNumber"" ILIKE CONCAT('%', @Search, '%') OR rfq.""RfqCode"" ILIKE CONCAT('%', @Search, '%') OR cs.""CsNumber"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(po.""Status"") = LOWER(@Status))
            ORDER BY po.""OrderDate"" DESC;", new { TenantId = targetTenantId, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(), Status = string.IsNullOrWhiteSpace(status) || status == "all" ? null : status.Trim() })).ToList();

        if (format.Equals("xlsx", StringComparison.OrdinalIgnoreCase))
        {
            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("PurchaseOrders");
            var headers = new[] { "PO Number", "Order Date", "Supplier", "Total Amount", "Status", "Notes" };
            for (int c = 0; c < headers.Length; c++)
            {
                var cell = ws.Cell(1, c + 1); cell.Value = headers[c]; cell.Style.Font.Bold = true; cell.Style.Font.FontColor = XLColor.White; cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
            }
            for (int r = 0; r < rows.Count; r++)
            {
                var row = rows[r];
                ws.Cell(r + 2, 1).Value = Convert.ToString(row.PoNumber ?? "");
                ws.Cell(r + 2, 2).Value = DateTime.TryParse(Convert.ToString(row.OrderDate ?? ""), out DateTime od) ? od.ToString("yyyy-MM-dd") : "";
                ws.Cell(r + 2, 3).Value = Convert.ToString(row.SupplierName ?? "");
                ws.Cell(r + 2, 4).Value = Convert.ToDecimal(row.TotalAmount ?? 0);
                ws.Cell(r + 2, 5).Value = Convert.ToString(row.Status ?? "");
                ws.Cell(r + 2, 6).Value = Convert.ToString(row.Notes ?? "");
            }
            ws.Columns().AdjustToContents();
            using var ms = new MemoryStream(); wb.SaveAs(ms);
            return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"purchase_orders_{DateTime.UtcNow:yyyyMMdd}.xlsx");
        }
        var sb = new StringBuilder("PO Number,Order Date,Supplier,Total Amount,Status,Notes\n");
        foreach (var row in rows) sb.AppendLine($"\"{row.PoNumber}\",\"{row.OrderDate}\",\"{row.SupplierName}\",{row.TotalAmount},\"{row.Status}\",\"{row.Notes}\"");
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"purchase_orders_{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("orders/{id:guid}/print")]
    public async Task<IActionResult> PrintOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var header = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT po.*, COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName""
            FROM ""purchaseorders"" po LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
            WHERE po.""Id"" = @Id AND po.""TenantId"" = @TenantId AND po.""IsDeleted"" = FALSE;", new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<object>.Fail("Purchase order not found."));
        var items = (await conn.QueryAsync<dynamic>(@"SELECT poi.*, COALESCE(p.""Name"", 'Item') AS ""ProductName"" FROM ""purchaseorderitems"" poi LEFT JOIN ""products"" p ON poi.""ProductId"" = p.""Id"" WHERE poi.""PurchaseOrderId"" = @Id;", new { Id = id })).ToList();
        return Ok(ApiResponse<object>.Ok(new { VoucherTitle = "OFFICIAL PURCHASE ORDER VOUCHER", Header = header, Items = items }));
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

    // =========================================================================
    // PURCHASE REQUISITIONS (INDENTS & APPROVALS) - 100% REPLICATED
    // =========================================================================

    [HttpGet("requisitions")]
    public async Task<IActionResult> GetRequisitions(
        [FromQuery] Guid? tenantId,
        [FromQuery] Guid? companyId,
        [FromQuery] string? search,
        [FromQuery] string? priority,
        [FromQuery] string? status,
        [FromQuery] Guid? departmentId,
        [FromQuery] Guid? warehouseId,
        [FromQuery] Guid? branchId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 500);
        int offset = (page - 1) * pageSize;

        using var conn = _dbConnectionFactory.CreateConnection();

        const string whereClause = @"
            WHERE r.""TenantId"" = @TenantId
              AND r.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR r.""PrNumber"" ILIKE CONCAT('%', @Search, '%') OR r.""Notes"" ILIKE CONCAT('%', @Search, '%') OR r.""Department"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Priority IS NULL OR LOWER(r.""Priority"") = LOWER(@Priority))
              AND (@Status IS NULL OR LOWER(r.""Status"") = LOWER(@Status))
              AND (@DepartmentId::uuid IS NULL OR r.""DepartmentId"" = @DepartmentId::uuid)
              AND (@WarehouseId::uuid IS NULL OR r.""WarehouseId"" = @WarehouseId::uuid)
              AND (@BranchId::uuid IS NULL OR r.""BranchId"" = @BranchId::uuid)
              AND (@FromDate::timestamp IS NULL OR r.""RequisitionDate"" >= @FromDate::timestamp)
              AND (@ToDate::timestamp IS NULL OR r.""RequisitionDate"" <= (@ToDate::timestamp + INTERVAL '1 day' - INTERVAL '1 second'))";

        var sql = $@"
            SELECT 
                r.""Id"", r.""TenantId"", r.""CompanyId"", r.""BranchId"",
                COALESCE(b.""Name"", 'Head Office') AS ""BranchName"",
                r.""DepartmentId"",
                COALESCE(d.""Name"", r.""Department"", 'General') AS ""DepartmentName"",
                r.""WarehouseId"",
                COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                r.""PrNumber"" AS ""RequisitionNo"",
                r.""RequestedBy"",
                COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), 'Enterprise Admin') AS ""RequesterName"",
                COALESCE(r.""RequisitionDate"", r.""CreatedAt"") AS ""RequisitionDate"",
                r.""RequiredDate"",
                COALESCE(r.""Priority"", 'Medium') AS ""Priority"",
                r.""ReferenceNumber"",
                COALESCE(r.""Status"", 'Pending') AS ""Status"",
                COALESCE(r.""TotalEstimatedCost"", 0) AS ""TotalEstimated"",
                COALESCE(r.""TotalQty"", 0) AS ""TotalQty"",
                r.""Notes"" AS ""Note"",
                r.""RejectionReason"",
                r.""ApprovalWorkflowId"",
                COALESCE(r.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(r.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                r.""CurrentApproverRole"",
                (SELECT COUNT(*) FROM ""purchaserequisitionlines"" l WHERE l.""PurchaseRequisitionId"" = r.""Id"") AS ""ItemsCount"",
                r.""CreatedAt""
            FROM ""purchaserequisitions"" r
            LEFT JOIN ""branches"" b ON r.""BranchId"" = b.""Id""
            LEFT JOIN ""departments"" d ON r.""DepartmentId"" = d.""Id""
            LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
            LEFT JOIN ""users"" u ON r.""RequestedBy"" = u.""Id""
            {whereClause}
            ORDER BY r.""CreatedAt"" DESC
            LIMIT @PageSize OFFSET @Offset;";

        var kpiSql = $@"
            SELECT
                COUNT(*)::int AS ""TotalRequisitions"",
                COALESCE(SUM(COALESCE(r.""TotalEstimatedCost"", 0)), 0) AS ""TotalEstimated"",
                COUNT(*) FILTER (WHERE LOWER(COALESCE(r.""Priority"", '')) = 'urgent')::int AS ""UrgentCount"",
                COUNT(*) FILTER (WHERE LOWER(COALESCE(r.""Priority"", '')) = 'high')::int AS ""HighCount"",
                COUNT(*) FILTER (WHERE LOWER(COALESCE(r.""Status"", 'pending')) = 'pending')::int AS ""PendingCount"",
                COUNT(*) FILTER (WHERE LOWER(COALESCE(r.""Status"", '')) = 'approved')::int AS ""ApprovedCount""
            FROM ""purchaserequisitions"" r
            {whereClause};";

        var queryParams = new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Priority = string.IsNullOrWhiteSpace(priority) || priority.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : priority.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            DepartmentId = departmentId,
            WarehouseId = warehouseId,
            BranchId = branchId,
            FromDate = fromDate,
            ToDate = toDate,
            PageSize = pageSize,
            Offset = offset
        };

        var list = (await conn.QueryAsync<PurchaseRequisitionListRowDto>(sql, queryParams)).ToList();
        var kpi = await conn.QueryFirstOrDefaultAsync<PurchaseRequisitionKpiDto>(kpiSql, queryParams) ?? new PurchaseRequisitionKpiDto();

        return Ok(ApiResponse<PurchaseRequisitionListResponseDto>.Ok(new PurchaseRequisitionListResponseDto
        {
            Items = list,
            Kpi = kpi,
            TotalCount = kpi.TotalRequisitions,
            Page = page,
            PageSize = pageSize,
            TotalPages = pageSize > 0 ? Math.Max(1, (int)Math.Ceiling((double)kpi.TotalRequisitions / pageSize)) : 1
        }));
    }

    [HttpGet("requisitions/{id:guid}")]
    public async Task<IActionResult> GetRequisitionById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                r.""Id"", r.""TenantId"", r.""CompanyId"", r.""BranchId"",
                COALESCE(b.""Name"", 'Head Office') AS ""BranchName"",
                r.""DepartmentId"",
                COALESCE(d.""Name"", r.""Department"", 'General') AS ""DepartmentName"",
                r.""WarehouseId"",
                COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                r.""PrNumber"" AS ""RequisitionNo"",
                r.""RequestedBy"",
                COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), 'Enterprise Admin') AS ""RequesterName"",
                COALESCE(r.""RequisitionDate"", r.""CreatedAt"") AS ""RequisitionDate"",
                r.""RequiredDate"",
                COALESCE(r.""Priority"", 'Medium') AS ""Priority"",
                r.""ReferenceNumber"",
                COALESCE(r.""Status"", 'Pending') AS ""Status"",
                COALESCE(r.""TotalEstimatedCost"", 0) AS ""TotalEstimated"",
                COALESCE(r.""TotalQty"", 0) AS ""TotalQty"",
                r.""Notes"" AS ""Note"",
                r.""RejectionReason"",
                r.""ApprovalWorkflowId"",
                COALESCE(r.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(r.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                r.""CurrentApproverRole"",
                r.""CreatedAt""
            FROM ""purchaserequisitions"" r
            LEFT JOIN ""branches"" b ON r.""BranchId"" = b.""Id""
            LEFT JOIN ""departments"" d ON r.""DepartmentId"" = d.""Id""
            LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
            LEFT JOIN ""users"" u ON r.""RequestedBy"" = u.""Id""
            WHERE r.""Id"" = @Id AND r.""TenantId"" = @TenantId AND r.""IsDeleted"" = FALSE;";

        var header = await conn.QuerySingleOrDefaultAsync<PurchaseRequisitionDetailDto>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<PurchaseRequisitionDetailDto>.Fail("Requisition not found."));

        var linesSql = @"
            SELECT 
                l.""Id"", l.""PurchaseRequisitionId"" AS ""RequisitionId"", l.""ProductId"",
                l.""ProductVariantId"", COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                l.""Quantity"", l.""EstimatedUnitPrice"" AS ""EstimatedPrice"",
                l.""EstimatedTotalAmount"" AS ""TotalEstimated"", l.""Notes"" AS ""Note"",
                COALESCE(p.""Name"", 'Product') AS ""ProductName"",
                COALESCE(p.""Code"", '') AS ""ProductCode"",
                COALESCE(p.""SKU"", '') AS ""SKU"",
                l.""UnitId"",
                COALESCE(u.""Name"", 'Pcs') AS ""UnitName""
            FROM ""purchaserequisitionlines"" l
            LEFT JOIN ""products"" p ON l.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON l.""ProductVariantId"" = pv.""Id""
            LEFT JOIN ""units"" u ON l.""UnitId"" = u.""Id""
            WHERE l.""PurchaseRequisitionId"" = @Id;";

        var lines = (await conn.QueryAsync<PurchaseRequisitionLineDetailDto>(linesSql, new { Id = id })).ToList();
        header.Items = lines;
        header.ItemsCount = lines.Count;

        return Ok(ApiResponse<PurchaseRequisitionDetailDto>.Ok(header));
    }

    [HttpPost("requisitions")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,DepartmentManager,Employee")]
    public async Task<IActionResult> CreatePurchaseRequisitionFull([FromBody] CreatePurchaseRequisitionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");
        var newId = Guid.NewGuid();

        var prNumber = !string.IsNullOrWhiteSpace(req.RequisitionNo)
            ? req.RequisitionNo.Trim()
            : $"PR-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(100, 999)}";

        decimal totalEst = req.Items?.Sum(i => i.Quantity * i.EstimatedPrice) ?? 0;
        decimal totalQty = req.Items?.Sum(i => i.Quantity) ?? 0;

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var matchedWf = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT ""Id""
                FROM ""approvalworkflows""
                WHERE ""TenantId"" = @TenantId
                  AND ""IsActive"" = TRUE
                  AND LOWER(""TransactionType"") IN ('purchaserequisition', 'purchase_requisition')
                  AND @Amount >= COALESCE(""MinAmount"", 0)
                  AND @Amount <= COALESCE(""MaxAmount"", 999999999)
                ORDER BY COALESCE(""MinAmount"", 0) DESC, ""CreatedAt"" DESC
                LIMIT 1;", new { TenantId = targetTenantId, Amount = totalEst }, tx);

            Guid? workflowId = matchedWf?.Id;
            int totalSteps = 1;
            string? firstApproverRole = "PurchaseManager";

            if (workflowId.HasValue)
            {
                var wfSteps = (await conn.QueryAsync<dynamic>(@"
                    SELECT ""StepNumber"", ""ApproverRole""
                    FROM ""approvalworkflowsteps""
                    WHERE ""WorkflowId"" = @WorkflowId AND ""TenantId"" = @TenantId
                    ORDER BY ""StepNumber"" ASC;", new { WorkflowId = workflowId.Value, TenantId = targetTenantId }, tx)).ToList();

                if (wfSteps.Count > 0)
                {
                    totalSteps = wfSteps.Count;
                    firstApproverRole = (string?)wfSteps[0].ApproverRole ?? "PurchaseManager";
                }
            }

            var insertSql = @"
                INSERT INTO ""purchaserequisitions"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""DepartmentId"", ""Department"",
                    ""WarehouseId"", ""PrNumber"", ""RequisitionDate"", ""RequiredDate"", ""Priority"",
                    ""ReferenceNumber"", ""Status"", ""TotalEstimatedCost"", ""TotalQty"", ""Notes"",
                    ""ApprovalWorkflowId"", ""CurrentApprovalStep"", ""TotalApprovalSteps"", ""CurrentApproverRole"",
                    ""RequestedBy"", ""CreatedBy"", ""CreatedAt""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @DepartmentId, @Department,
                    @WarehouseId, @PrNumber, @RequisitionDate, @RequiredDate, @Priority,
                    @ReferenceNumber, @Status, @TotalEstimatedCost, @TotalQty, @Notes,
                    @ApprovalWorkflowId, 1, @TotalApprovalSteps, @CurrentApproverRole,
                    @RequestedBy, @CreatedBy, CURRENT_TIMESTAMP
                );";

            await conn.ExecuteAsync(insertSql, new
            {
                Id = newId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                BranchId = targetBranchId,
                req.DepartmentId,
                Department = !string.IsNullOrWhiteSpace(req.Department) ? req.Department : "General Operations",
                req.WarehouseId,
                PrNumber = prNumber,
                RequisitionDate = req.RequisitionDate ?? DateTime.UtcNow,
                RequiredDate = req.RequiredDate ?? DateTime.UtcNow.AddDays(7),
                Priority = !string.IsNullOrWhiteSpace(req.Priority) ? req.Priority : "Medium",
                req.ReferenceNumber,
                Status = !string.IsNullOrWhiteSpace(req.Status) ? req.Status : "Pending",
                TotalEstimatedCost = totalEst,
                TotalQty = totalQty,
                Notes = req.Note,
                ApprovalWorkflowId = workflowId,
                TotalApprovalSteps = totalSteps,
                CurrentApproverRole = firstApproverRole,
                RequestedBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
            }, tx);

            if (req.Items != null && req.Items.Any())
            {
                var insertLineSql = @"
                    INSERT INTO ""purchaserequisitionlines"" (
                        ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""ProductVariantId"", ""Quantity"",
                        ""EstimatedUnitPrice"", ""EstimatedTotalAmount"", ""UnitId"", ""Notes""
                    ) VALUES (
                        gen_random_uuid(), @PurchaseRequisitionId, @ProductId, @ProductVariantId, @Quantity,
                        @EstimatedUnitPrice, @EstimatedTotalAmount, @UnitId, @Notes
                    );";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertLineSql, new
                    {
                        PurchaseRequisitionId = newId,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        EstimatedUnitPrice = item.EstimatedPrice,
                        EstimatedTotalAmount = item.Quantity * item.EstimatedPrice,
                        item.UnitId,
                        Notes = item.Note
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newId, $"Purchase requisition {prNumber} submitted successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create requisition: {ex.Message}"));
        }
    }

    [HttpPut("requisitions/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,DepartmentManager")]
    public async Task<IActionResult> UpdatePurchaseRequisitionFull(Guid id, [FromBody] CreatePurchaseRequisitionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        decimal totalEst = req.Items?.Sum(i => i.Quantity * i.EstimatedPrice) ?? 0;
        decimal totalQty = req.Items?.Sum(i => i.Quantity) ?? 0;

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var updateSql = @"
                UPDATE ""purchaserequisitions""
                SET ""BranchId"" = COALESCE(@BranchId, ""BranchId""),
                    ""DepartmentId"" = @DepartmentId,
                    ""Department"" = @Department,
                    ""WarehouseId"" = @WarehouseId,
                    ""RequiredDate"" = @RequiredDate,
                    ""Priority"" = @Priority,
                    ""ReferenceNumber"" = @ReferenceNumber,
                    ""TotalEstimatedCost"" = @TotalEstimatedCost,
                    ""TotalQty"" = @TotalQty,
                    ""Notes"" = @Notes,
                    ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";

            await conn.ExecuteAsync(updateSql, new
            {
                Id = id,
                TenantId = targetTenantId,
                req.BranchId,
                req.DepartmentId,
                Department = !string.IsNullOrWhiteSpace(req.Department) ? req.Department : "General Operations",
                req.WarehouseId,
                RequiredDate = req.RequiredDate ?? DateTime.UtcNow.AddDays(7),
                Priority = !string.IsNullOrWhiteSpace(req.Priority) ? req.Priority : "Medium",
                req.ReferenceNumber,
                TotalEstimatedCost = totalEst,
                TotalQty = totalQty,
                Notes = req.Note
            }, tx);

            if (req.Items != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""purchaserequisitionlines"" WHERE ""PurchaseRequisitionId"" = @Id;", new { Id = id }, tx);

                var insertLineSql = @"
                    INSERT INTO ""purchaserequisitionlines"" (
                        ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""ProductVariantId"", ""Quantity"",
                        ""EstimatedUnitPrice"", ""EstimatedTotalAmount"", ""UnitId"", ""Notes""
                    ) VALUES (
                        gen_random_uuid(), @PurchaseRequisitionId, @ProductId, @ProductVariantId, @Quantity,
                        @EstimatedUnitPrice, @EstimatedTotalAmount, @UnitId, @Notes
                    );";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertLineSql, new
                    {
                        PurchaseRequisitionId = id,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        EstimatedUnitPrice = item.EstimatedPrice,
                        EstimatedTotalAmount = item.Quantity * item.EstimatedPrice,
                        item.UnitId,
                        Notes = item.Note
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase requisition updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to update requisition: {ex.Message}"));
        }
    }

    [HttpDelete("requisitions/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteRequisition(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchaserequisitions"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Requisition not found."));

        return Ok(ApiResponse<bool>.Ok(true, "Purchase requisition deleted successfully."));
    }

    [HttpGet("requisitions/dropdown")]
    public async Task<IActionResult> GetRequisitionsDropdown([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"
            SELECT r.""Id"", r.""PrNumber"" AS ""RequisitionNo"",
                   COALESCE(r.""Department"", 'General') AS ""Department"",
                   COALESCE(r.""TotalEstimatedCost"", 0) AS ""TotalEstimated"",
                   COALESCE(r.""Status"", 'Pending') AS ""Status""
            FROM ""purchaserequisitions"" r
            WHERE r.""TenantId"" = @TenantId AND r.""IsDeleted"" = FALSE
              AND LOWER(COALESCE(r.""Status"", '')) = 'approved'
            ORDER BY r.""CreatedAt"" DESC;";

        var list = await conn.QueryAsync<PurchaseRequisitionDropdownDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<PurchaseRequisitionDropdownDto>>.Ok(list));
    }

    // --- PURCHASE REQUISITION APPROVALS (MULTI-LAYER WORKFLOW) ---
    [HttpPost("requisitions/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager")]
    public async Task<IActionResult> ApproveRequisition(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var pr = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT ""Id"", ""PrNumber"", ""Status"", ""ApprovalWorkflowId"",
                   COALESCE(""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                   COALESCE(""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                   ""CurrentApproverRole""
            FROM ""purchaserequisitions""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { Id = id, TenantId = targetTenantId });

        if (pr == null) return NotFound(ApiResponse<bool>.Fail("Purchase requisition not found."));

        int currentStep = (int)pr.CurrentApprovalStep;
        int totalSteps = (int)pr.TotalApprovalSteps;
        Guid? workflowId = pr.ApprovalWorkflowId;
        string? requiredRole = pr.CurrentApproverRole;
        string prevStatus = (string?)pr.Status ?? "Pending";

        var userRoles = User.Claims
            .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .ToList();
        bool isAdmin = userRoles.Any(r => r.Equals("Admin", StringComparison.OrdinalIgnoreCase) || r.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase));
        if (!isAdmin && !string.IsNullOrWhiteSpace(requiredRole) && !userRoles.Any(r => r.Equals(requiredRole, StringComparison.OrdinalIgnoreCase)))
        {
            return BadRequest(ApiResponse<bool>.Fail($"Step {currentStep}/{totalSteps} requires approval from role: {requiredRole}."));
        }

        string newStatus;
        int nextStep = currentStep;
        string? nextRole = null;
        string message;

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
                    new { WorkflowId = workflowId.Value, TenantId = targetTenantId, StepNumber = nextStep });
            }
            nextRole ??= nextStep == totalSteps ? "PurchaseManager" : "Admin";
            newStatus = "UnderReview";
            message = $"Step {currentStep}/{totalSteps} approved. Forwarded to {nextRole}.";
        }
        else
        {
            newStatus = "Approved";
            nextRole = null;
            message = totalSteps > 1
                ? $"Final step ({currentStep}/{totalSteps}) approved. Requisition is now Approved."
                : "Purchase requisition approved.";
        }

        await conn.ExecuteAsync(@"
            UPDATE ""purchaserequisitions""
            SET ""Status"" = @NewStatus,
                ""CurrentApprovalStep"" = @NextStep,
                ""CurrentApproverRole"" = @NextRole,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new { NewStatus = newStatus, NextStep = nextStep, NextRole = nextRole, Id = id, TenantId = targetTenantId });

        var actorName = User.Identity?.Name ?? "Approver";
        await conn.ExecuteAsync(@"
            INSERT INTO ""documentapprovals"" (
                ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                ""PreviousStatus"", ""NewStatus""
            ) VALUES (
                gen_random_uuid(), @TenantId, 'PurchaseRequisition', @DocumentId, @DocumentNumber,
                @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                @PreviousStatus, @NewStatus
            )",
            new
            {
                TenantId = targetTenantId,
                DocumentId = id,
                DocumentNumber = (string?)pr.PrNumber ?? id.ToString()[..8],
                Action = newStatus == "Approved" ? "Approve" : "StepApproved",
                ActionBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                ActionByName = actorName,
                Comments = message,
                PreviousStatus = prevStatus,
                NewStatus = newStatus
            });

        return Ok(ApiResponse<bool>.Ok(true, message));
    }

    [HttpPost("requisitions/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> RejectRequisition(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""purchaserequisitions"" SET ""Status"" = 'Rejected', ""RejectionReason"" = @Reason, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase requisition rejected."));
    }

    // --- HARD DELETE (PERMANENT PURGE FROM DATABASE) ---
    [HttpDelete("requisitions/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteRequisition(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            // 1. Delete associated child lines first
            await conn.ExecuteAsync(@"DELETE FROM ""purchaserequisitionlines"" WHERE ""PurchaseRequisitionId"" = @Id;", new { Id = id }, tx);

            // 2. Permanently delete the requisition header
            var rows = await conn.ExecuteAsync(@"DELETE FROM ""purchaserequisitions"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            if (rows == 0)
            {
                tx.Rollback();
                return NotFound(ApiResponse<bool>.Fail("Purchase requisition record not found or already permanently deleted."));
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase requisition permanently deleted from database."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to permanently delete requisition: {ex.Message}"));
        }
    }

    // --- EXPORT (CSV / EXCEL DATA STREAM) ---
    [HttpGet("requisitions/export")]
    public async Task<IActionResult> ExportRequisitions(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] string? priority,
        [FromQuery] string? status,
        [FromQuery] Guid? departmentId,
        [FromQuery] Guid? warehouseId,
        [FromQuery] Guid? branchId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] string format = "csv")
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                r.""PrNumber"" AS ""RequisitionNo"",
                COALESCE(r.""RequisitionDate"", r.""CreatedAt"") AS ""RequisitionDate"",
                r.""RequiredDate"",
                COALESCE(d.""Name"", r.""Department"", 'General') AS ""Department"",
                COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), 'Enterprise Admin') AS ""Requester"",
                COALESCE(r.""Priority"", 'Medium') AS ""Priority"",
                COALESCE(r.""Status"", 'Pending') AS ""Status"",
                (SELECT COUNT(*) FROM ""purchaserequisitionlines"" l WHERE l.""PurchaseRequisitionId"" = r.""Id"") AS ""ItemsCount"",
                COALESCE(r.""TotalEstimatedCost"", 0) AS ""TotalEstimatedCost"",
                COALESCE(w.""Name"", 'Central Depot') AS ""Warehouse"",
                COALESCE(b.""Name"", 'Head Office') AS ""Branch"",
                COALESCE(r.""Notes"", '') AS ""Notes""
            FROM ""purchaserequisitions"" r
            LEFT JOIN ""branches"" b ON r.""BranchId"" = b.""Id""
            LEFT JOIN ""departments"" d ON r.""DepartmentId"" = d.""Id""
            LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
            LEFT JOIN ""users"" u ON r.""RequestedBy"" = u.""Id""
            WHERE r.""TenantId"" = @TenantId
              AND r.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR r.""PrNumber"" ILIKE CONCAT('%', @Search, '%') OR r.""Notes"" ILIKE CONCAT('%', @Search, '%') OR r.""Department"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Priority IS NULL OR LOWER(r.""Priority"") = LOWER(@Priority))
              AND (@Status IS NULL OR LOWER(r.""Status"") = LOWER(@Status))
              AND (@DepartmentId::uuid IS NULL OR r.""DepartmentId"" = @DepartmentId::uuid)
              AND (@WarehouseId::uuid IS NULL OR r.""WarehouseId"" = @WarehouseId::uuid)
              AND (@BranchId::uuid IS NULL OR r.""BranchId"" = @BranchId::uuid)
              AND (@FromDate::timestamp IS NULL OR r.""RequisitionDate"" >= @FromDate::timestamp)
              AND (@ToDate::timestamp IS NULL OR r.""RequisitionDate"" <= @ToDate::timestamp)
            ORDER BY r.""CreatedAt"" DESC;";

        var rows = (await conn.QueryAsync<dynamic>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Priority = string.IsNullOrWhiteSpace(priority) || priority.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : priority.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            DepartmentId = departmentId,
            WarehouseId = warehouseId,
            BranchId = branchId,
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        var sb = new StringBuilder();
        sb.AppendLine("Requisition No,Requisition Date,Required Date,Department,Requester,Priority,Status,Items Count,Total Estimated (BDT),Warehouse,Branch,Notes");

        foreach (var r in rows)
        {
            string reqDateStr = Convert.ToString(r.RequisitionDate ?? "");
            if (DateTime.TryParse(reqDateStr, out DateTime parsedReq)) reqDateStr = parsedReq.ToString("yyyy-MM-dd");
            string reqdDateStr = Convert.ToString(r.RequiredDate ?? "");
            if (DateTime.TryParse(reqdDateStr, out DateTime parsedReqd)) reqdDateStr = parsedReqd.ToString("yyyy-MM-dd");
            string notes = Convert.ToString(r.Notes ?? "").Replace("\"", "\"\"");
            decimal totalEst = Convert.ToDecimal(r.TotalEstimatedCost ?? 0);

            sb.AppendLine($"\"{r.RequisitionNo}\",\"{reqDateStr}\",\"{reqdDateStr}\",\"{r.Department}\",\"{r.Requester}\",\"{r.Priority}\",\"{r.Status}\",{r.ItemsCount},{totalEst:F2},\"{r.Warehouse}\",\"{r.Branch}\",\"{notes}\"");
        }

        var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray();
        var fileName = $"Purchase_Requisitions_{DateTime.UtcNow:yyyyMMdd_HHmmss}.csv";
        return File(bytes, "text/csv; charset=utf-8", fileName);
    }

    // --- BULK DATA IMPORT ---
    [HttpPost("requisitions/import")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> ImportRequisitions([FromBody] BulkImportRequisitionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = Guid.Parse("22222222-2222-2222-2222-222222222222");

        if (req == null || ((req.Requisitions == null || !req.Requisitions.Any()) && (req.FlatItems == null || !req.FlatItems.Any())))
        {
            return BadRequest(ApiResponse<object>.Fail("No requisition data provided for bulk import."));
        }

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            int importedHeadersCount = 0;
            int importedLinesCount = 0;

            if (req.Requisitions != null && req.Requisitions.Any())
            {
                var insertSql = @"
                    INSERT INTO ""purchaserequisitions"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""DepartmentId"", ""Department"",
                        ""WarehouseId"", ""PrNumber"", ""RequisitionDate"", ""RequiredDate"", ""Priority"",
                        ""ReferenceNumber"", ""Status"", ""TotalEstimatedCost"", ""TotalQty"", ""Notes"",
                        ""RequestedBy"", ""CreatedBy"", ""CreatedAt""
                    ) VALUES (
                        @Id, @TenantId, @CompanyId, @BranchId, @DepartmentId, @Department,
                        @WarehouseId, @PrNumber, @RequisitionDate, @RequiredDate, @Priority,
                        @ReferenceNumber, @Status, @TotalEstimatedCost, @TotalQty, @Notes,
                        @RequestedBy, @CreatedBy, CURRENT_TIMESTAMP
                    );";

                var insertLineSql = @"
                    INSERT INTO ""purchaserequisitionlines"" (
                        ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""Quantity"",
                        ""EstimatedUnitPrice"", ""EstimatedTotalAmount"", ""UnitId"", ""Notes""
                    ) VALUES (
                        gen_random_uuid(), @PurchaseRequisitionId, @ProductId, @Quantity,
                        @EstimatedUnitPrice, @EstimatedTotalAmount, @UnitId, @Notes
                    );";

                foreach (var item in req.Requisitions)
                {
                    var newId = Guid.NewGuid();
                    var prNum = !string.IsNullOrWhiteSpace(item.RequisitionNo)
                        ? item.RequisitionNo.Trim()
                        : $"PR-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(1000, 9999)}";

                    decimal totalEst = item.Items?.Sum(i => i.Quantity * i.EstimatedPrice) ?? 0;
                    decimal totalQty = item.Items?.Sum(i => i.Quantity) ?? 0;

                    await conn.ExecuteAsync(insertSql, new
                    {
                        Id = newId,
                        TenantId = targetTenantId,
                        CompanyId = item.CompanyId ?? targetCompanyId,
                        BranchId = item.BranchId ?? targetBranchId,
                        item.DepartmentId,
                        Department = !string.IsNullOrWhiteSpace(item.Department) ? item.Department : "General Operations",
                        item.WarehouseId,
                        PrNumber = prNum,
                        RequisitionDate = item.RequisitionDate ?? DateTime.UtcNow,
                        RequiredDate = item.RequiredDate ?? DateTime.UtcNow.AddDays(7),
                        Priority = !string.IsNullOrWhiteSpace(item.Priority) ? item.Priority : "Medium",
                        item.ReferenceNumber,
                        Status = !string.IsNullOrWhiteSpace(item.Status) ? item.Status : "Pending",
                        TotalEstimatedCost = totalEst,
                        TotalQty = totalQty,
                        Notes = item.Note ?? "Imported from bulk file",
                        RequestedBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                        CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
                    }, tx);

                    if (item.Items != null)
                    {
                        foreach (var line in item.Items)
                        {
                            await conn.ExecuteAsync(insertLineSql, new
                            {
                                PurchaseRequisitionId = newId,
                                line.ProductId,
                                line.Quantity,
                                EstimatedUnitPrice = line.EstimatedPrice,
                                EstimatedTotalAmount = line.Quantity * line.EstimatedPrice,
                                line.UnitId,
                                Notes = line.Note
                            }, tx);
                            importedLinesCount++;
                        }
                    }

                    importedHeadersCount++;
                }
            }
            else if (req.FlatItems != null && req.FlatItems.Any())
            {
                var defaultProduct = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    @"SELECT ""Id"", ""Name"" FROM ""products"" WHERE ""TenantId"" = @TenantId LIMIT 1;",
                    new { TenantId = targetTenantId }, tx);
                var defaultProductId = defaultProduct != null ? (Guid)defaultProduct.Id : Guid.NewGuid();

                var grouped = req.FlatItems
                    .GroupBy(x => !string.IsNullOrWhiteSpace(x.RequisitionNo) ? x.RequisitionNo : $"PR-IMP-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString().Substring(0, 4)}");

                foreach (var grp in grouped)
                {
                    var newId = Guid.NewGuid();
                    var firstRow = grp.First();
                    decimal totalEst = grp.Sum(x => x.Quantity * x.EstimatedPrice);
                    decimal totalQty = grp.Sum(x => x.Quantity);

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""purchaserequisitions"" (
                            ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Department"",
                            ""PrNumber"", ""RequisitionDate"", ""RequiredDate"", ""Priority"",
                            ""Status"", ""TotalEstimatedCost"", ""TotalQty"", ""Notes"",
                            ""RequestedBy"", ""CreatedBy"", ""CreatedAt""
                        ) VALUES (
                            @Id, @TenantId, @CompanyId, @BranchId, @Department,
                            @PrNumber, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '7 days', @Priority,
                            'Pending', @TotalEstimatedCost, @TotalQty, @Notes,
                            @RequestedBy, @CreatedBy, CURRENT_TIMESTAMP
                        );", new
                    {
                        Id = newId,
                        TenantId = targetTenantId,
                        CompanyId = targetCompanyId,
                        BranchId = targetBranchId,
                        Department = !string.IsNullOrWhiteSpace(firstRow.Department) ? firstRow.Department : "General Operations",
                        PrNumber = grp.Key,
                        Priority = !string.IsNullOrWhiteSpace(firstRow.Priority) ? firstRow.Priority : "Medium",
                        TotalEstimatedCost = totalEst,
                        TotalQty = totalQty,
                        Notes = firstRow.Note ?? "Bulk Imported Requisition",
                        RequestedBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                        CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
                    }, tx);

                    foreach (var line in grp)
                    {
                        Guid prodId = defaultProductId;
                        if (!string.IsNullOrWhiteSpace(line.ProductCode) || !string.IsNullOrWhiteSpace(line.ProductName))
                        {
                            var matchedProd = await conn.QueryFirstOrDefaultAsync<dynamic>(
                                @"SELECT ""Id"" FROM ""products"" WHERE ""TenantId"" = @TenantId AND (""Code"" = @Code OR ""Name"" ILIKE @Name) LIMIT 1;",
                                new { TenantId = targetTenantId, Code = line.ProductCode ?? "", Name = line.ProductName ?? "" }, tx);
                            if (matchedProd != null) prodId = (Guid)matchedProd.Id;
                        }

                        await conn.ExecuteAsync(@"
                            INSERT INTO ""purchaserequisitionlines"" (
                                ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""Quantity"",
                                ""EstimatedUnitPrice"", ""EstimatedTotalAmount"", ""Notes""
                            ) VALUES (
                                gen_random_uuid(), @PurchaseRequisitionId, @ProductId, @Quantity,
                                @EstimatedUnitPrice, @EstimatedTotalAmount, @Notes
                            );", new
                        {
                            PurchaseRequisitionId = newId,
                            ProductId = prodId,
                            line.Quantity,
                            EstimatedUnitPrice = line.EstimatedPrice,
                            EstimatedTotalAmount = line.Quantity * line.EstimatedPrice,
                            Notes = line.Note ?? line.ProductName
                        }, tx);

                        importedLinesCount++;
                    }

                    importedHeadersCount++;
                }
            }

            tx.Commit();
            return Ok(ApiResponse<object>.Ok(new
            {
                ImportedRequisitions = importedHeadersCount,
                ImportedLines = importedLinesCount
            }, $"Successfully imported {importedHeadersCount} purchase requisition(s) with {importedLinesCount} line item(s)."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<object>.Fail($"Bulk import failed: {ex.Message}"));
        }
    }

    // --- DOWNLOAD EXCEL IMPORT TEMPLATE (.XLSX) ---
    [HttpGet("requisitions/import-template")]
    public async Task<IActionResult> DownloadRequisitionImportTemplate([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sampleProduct = await conn.QueryFirstOrDefaultAsync<dynamic>(
            @"SELECT ""Name"", ""Code"", ""PurchasePrice"" FROM ""products"" WHERE ""TenantId"" = @TenantId LIMIT 1;",
            new { TenantId = targetTenantId });

        var sampleDept = await conn.QueryFirstOrDefaultAsync<string>(
            @"SELECT ""Name"" FROM ""departments"" WHERE ""TenantId"" = @TenantId LIMIT 1;",
            new { TenantId = targetTenantId });

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Requisitions");

        var headers = new[]
        {
            "RequisitionNo",
            "Department",
            "ProductCodeOrName",
            "Quantity",
            "EstimatedUnitPrice",
            "Priority",
            "Notes"
        };

        for (int c = 0; c < headers.Length; c++)
        {
            var cell = ws.Cell(1, c + 1);
            cell.Value = headers[c];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
        }

        ws.Cell(2, 1).Value = $"PR-IMP-{DateTime.UtcNow:yyyyMMdd}-01";
        ws.Cell(2, 2).Value = sampleDept ?? "Procurement";
        ws.Cell(2, 3).Value = sampleProduct != null ? (string)(sampleProduct.Code ?? sampleProduct.Name) : "ITEM-001";
        ws.Cell(2, 4).Value = 10;
        ws.Cell(2, 5).Value = sampleProduct != null ? Convert.ToDecimal(sampleProduct.PurchasePrice ?? 0) : 500;
        ws.Cell(2, 6).Value = "Medium";
        ws.Cell(2, 7).Value = "Excel bulk import sample row";

        ws.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return File(
            ms.ToArray(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "purchase_requisitions_import_template.xlsx");
    }

    // --- EXCEL / CSV FILE UPLOAD BULK IMPORT ---
    [HttpPost("requisitions/import-excel")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> ImportRequisitionsExcel(IFormFile file, [FromQuery] Guid? tenantId)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(ApiResponse<object>.Fail("Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) file."));
        }

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext != ".xlsx" && ext != ".xls" && ext != ".csv")
        {
            return BadRequest(ApiResponse<object>.Fail("Unsupported file format. Please upload .xlsx, .xls, or .csv."));
        }

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = Guid.Parse("22222222-2222-2222-2222-222222222222");

        var parsedRows = new List<BulkImportRequisitionItemDto>();

        using (var stream = file.OpenReadStream())
        {
            if (ext == ".csv")
            {
                using var reader = new StreamReader(stream);
                bool isFirst = true;
                string? line;
                while ((line = await reader.ReadLineAsync()) != null)
                {
                    if (isFirst) { isFirst = false; continue; }
                    if (string.IsNullOrWhiteSpace(line)) continue;

                    var parts = line.Split(',').Select(p => p.Trim().Trim('"')).ToArray();
                    if (parts.Length < 3) continue;

                    parsedRows.Add(new BulkImportRequisitionItemDto
                    {
                        RequisitionNo = parts.ElementAtOrDefault(0),
                        Department = string.IsNullOrWhiteSpace(parts.ElementAtOrDefault(1)) ? "General Operations" : parts[1],
                        ProductName = parts.ElementAtOrDefault(2),
                        ProductCode = parts.ElementAtOrDefault(2),
                        Quantity = decimal.TryParse(parts.ElementAtOrDefault(3), out var q) && q > 0 ? q : 1,
                        EstimatedPrice = decimal.TryParse(parts.ElementAtOrDefault(4), out var p) ? p : 0,
                        Priority = string.IsNullOrWhiteSpace(parts.ElementAtOrDefault(5)) ? "Medium" : parts[5],
                        Note = parts.ElementAtOrDefault(6) ?? "Imported via CSV"
                    });
                }
            }
            else
            {
                using var wb = new XLWorkbook(stream);
                var ws = wb.Worksheet(1);
                foreach (var row in ws.RowsUsed().Skip(1))
                {
                    var prodText = row.Cell(3).GetString().Trim();
                    var deptText = row.Cell(2).GetString().Trim();
                    if (string.IsNullOrWhiteSpace(prodText) && string.IsNullOrWhiteSpace(deptText)) continue;

                    decimal qty = row.Cell(4).TryGetValue(out decimal qVal) && qVal > 0 ? qVal : 1;
                    decimal price = row.Cell(5).TryGetValue(out decimal pVal) ? pVal : 0;

                    parsedRows.Add(new BulkImportRequisitionItemDto
                    {
                        RequisitionNo = row.Cell(1).GetString().Trim(),
                        Department = string.IsNullOrWhiteSpace(deptText) ? "General Operations" : deptText,
                        ProductName = prodText,
                        ProductCode = prodText,
                        Quantity = qty,
                        EstimatedPrice = price,
                        Priority = string.IsNullOrWhiteSpace(row.Cell(6).GetString().Trim()) ? "Medium" : row.Cell(6).GetString().Trim(),
                        Note = string.IsNullOrWhiteSpace(row.Cell(7).GetString().Trim()) ? "Imported via Excel" : row.Cell(7).GetString().Trim()
                    });
                }
            }
        }

        if (!parsedRows.Any())
        {
            return BadRequest(ApiResponse<object>.Fail("No valid data rows found in the uploaded file."));
        }

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var defaultProduct = await conn.QueryFirstOrDefaultAsync<dynamic>(
                @"SELECT ""Id"" FROM ""products"" WHERE ""TenantId"" = @TenantId LIMIT 1;",
                new { TenantId = targetTenantId }, tx);
            if (defaultProduct == null)
            {
                return BadRequest(ApiResponse<object>.Fail("No products exist in the database to link imported line items."));
            }
            Guid defaultProductId = (Guid)defaultProduct.Id;

            int importedHeadersCount = 0;
            int importedLinesCount = 0;

            var grouped = parsedRows.GroupBy(x =>
                !string.IsNullOrWhiteSpace(x.RequisitionNo)
                    ? x.RequisitionNo!
                    : $"PR-XLS-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..4].ToUpper()}");

            foreach (var grp in grouped)
            {
                var newId = Guid.NewGuid();
                var firstRow = grp.First();
                decimal totalEst = grp.Sum(x => x.Quantity * x.EstimatedPrice);
                decimal totalQty = grp.Sum(x => x.Quantity);

                var deptId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                    @"SELECT ""Id"" FROM ""departments"" WHERE ""TenantId"" = @TenantId AND ""Name"" ILIKE @Name LIMIT 1;",
                    new { TenantId = targetTenantId, Name = firstRow.Department ?? "" }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO ""purchaserequisitions"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""DepartmentId"", ""Department"",
                        ""PrNumber"", ""RequisitionDate"", ""RequiredDate"", ""Priority"",
                        ""Status"", ""TotalEstimatedCost"", ""TotalQty"", ""Notes"",
                        ""RequestedBy"", ""CreatedBy"", ""CreatedAt""
                    ) VALUES (
                        @Id, @TenantId, @CompanyId, @BranchId, @DepartmentId, @Department,
                        @PrNumber, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '7 days', @Priority,
                        'Pending', @TotalEstimatedCost, @TotalQty, @Notes,
                        @RequestedBy, @CreatedBy, CURRENT_TIMESTAMP
                    );", new
                {
                    Id = newId,
                    TenantId = targetTenantId,
                    CompanyId = targetCompanyId,
                    BranchId = targetBranchId,
                    DepartmentId = deptId,
                    Department = firstRow.Department ?? "General Operations",
                    PrNumber = grp.Key,
                    Priority = firstRow.Priority ?? "Medium",
                    TotalEstimatedCost = totalEst,
                    TotalQty = totalQty,
                    Notes = firstRow.Note ?? "Excel Imported Requisition",
                    RequestedBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                    CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
                }, tx);

                foreach (var line in grp)
                {
                    Guid prodId = defaultProductId;
                    if (!string.IsNullOrWhiteSpace(line.ProductCode) || !string.IsNullOrWhiteSpace(line.ProductName))
                    {
                        var matchedProdId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                            @"SELECT ""Id"" FROM ""products"" WHERE ""TenantId"" = @TenantId AND (""Code"" ILIKE @Term OR ""SKU"" ILIKE @Term OR ""Name"" ILIKE @Term) LIMIT 1;",
                            new { TenantId = targetTenantId, Term = line.ProductCode ?? line.ProductName ?? "" }, tx);
                        if (matchedProdId.HasValue) prodId = matchedProdId.Value;
                    }

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""purchaserequisitionlines"" (
                            ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""Quantity"",
                            ""EstimatedUnitPrice"", ""EstimatedTotalAmount"", ""Notes""
                        ) VALUES (
                            gen_random_uuid(), @PurchaseRequisitionId, @ProductId, @Quantity,
                            @EstimatedUnitPrice, @EstimatedTotalAmount, @Notes
                        );", new
                    {
                        PurchaseRequisitionId = newId,
                        ProductId = prodId,
                        line.Quantity,
                        EstimatedUnitPrice = line.EstimatedPrice,
                        EstimatedTotalAmount = line.Quantity * line.EstimatedPrice,
                        Notes = line.Note ?? line.ProductName
                    }, tx);

                    importedLinesCount++;
                }

                importedHeadersCount++;
            }

            tx.Commit();
            return Ok(ApiResponse<object>.Ok(new
            {
                ImportedRequisitions = importedHeadersCount,
                ImportedLines = importedLinesCount
            }, $"Successfully imported {importedHeadersCount} requisition(s) with {importedLinesCount} item(s) from Excel/CSV."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<object>.Fail($"Excel import failed: {ex.Message}"));
        }
    }

    // --- PRINT (OFFICIAL VOUCHER PAYLOAD) ---
    [HttpGet("requisitions/{id:guid}/print")]
    public async Task<IActionResult> GetRequisitionPrintVoucher(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                r.""Id"", r.""TenantId"", r.""CompanyId"", r.""BranchId"",
                COALESCE(b.""Name"", 'Headquarters Dhaka') AS ""BranchName"",
                r.""DepartmentId"",
                COALESCE(d.""Name"", r.""Department"", 'Operations & Logistics') AS ""DepartmentName"",
                r.""WarehouseId"",
                COALESCE(w.""Name"", 'Central Logistics Warehouse') AS ""WarehouseName"",
                r.""PrNumber"" AS ""RequisitionNo"",
                COALESCE(r.""RequisitionDate"", r.""CreatedAt"") AS ""RequisitionDate"",
                r.""RequiredDate"",
                COALESCE(r.""Priority"", 'Medium') AS ""Priority"",
                r.""ReferenceNumber"",
                COALESCE(r.""Status"", 'Pending') AS ""Status"",
                COALESCE(r.""TotalEstimatedCost"", 0) AS ""TotalEstimatedCost"",
                COALESCE(r.""TotalQty"", 0) AS ""TotalQty"",
                r.""Notes"" AS ""Note"",
                r.""RejectionReason"",
                r.""ApprovalWorkflowId"",
                COALESCE(r.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(r.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                r.""CurrentApproverRole"",
                r.""CreatedAt"",
                COALESCE(NULLIF(TRIM(CONCAT(u.""FirstName"", ' ', u.""LastName"")), ''), 'Enterprise Admin') AS ""RequesterName"",
                u.""Email"" AS ""RequesterEmail"",
                c.""Name"" AS ""CompanyName"",
                COALESCE(c.""AddressLine1"", b.""Address"", 'Corporate Tower, Level 8, Dhaka, Bangladesh') AS ""CompanyAddress"",
                c.""Phone"" AS ""CompanyPhone"",
                c.""Email"" AS ""CompanyEmail"",
                c.""TaxNumber"" AS ""CompanyTaxNumber""
            FROM ""purchaserequisitions"" r
            LEFT JOIN ""branches"" b ON r.""BranchId"" = b.""Id""
            LEFT JOIN ""departments"" d ON r.""DepartmentId"" = d.""Id""
            LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
            LEFT JOIN ""users"" u ON r.""RequestedBy"" = u.""Id""
            LEFT JOIN ""companies"" c ON r.""CompanyId"" = c.""Id""
            WHERE r.""Id"" = @Id AND r.""TenantId"" = @TenantId AND r.""IsDeleted"" = FALSE;";

        var header = await conn.QuerySingleOrDefaultAsync<dynamic>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<object>.Fail("Purchase requisition not found."));

        var linesSql = @"
            SELECT 
                l.""Id"", l.""Quantity"", l.""EstimatedUnitPrice"", l.""EstimatedTotalAmount"", l.""Notes"",
                COALESCE(p.""Name"", 'Standard Item') AS ""ProductName"",
                COALESCE(p.""Code"", '') AS ""ProductCode"",
                COALESCE(p.""SKU"", '') AS ""SKU"",
                COALESCE(u.""Name"", 'Pcs') AS ""UnitName""
            FROM ""purchaserequisitionlines"" l
            LEFT JOIN ""products"" p ON l.""ProductId"" = p.""Id""
            LEFT JOIN ""units"" u ON l.""UnitId"" = u.""Id""
            WHERE l.""PurchaseRequisitionId"" = @Id
            ORDER BY l.""Id"" ASC;";

        var rawLines = (await conn.QueryAsync<dynamic>(linesSql, new { Id = id })).ToList();
        var printLines = new List<PurchaseRequisitionPrintLineDto>();
        int sl = 1;
        foreach (var l in rawLines)
        {
            printLines.Add(new PurchaseRequisitionPrintLineDto
            {
                SlNo = sl++,
                ProductName = Convert.ToString(l.ProductName ?? ""),
                ProductCode = Convert.ToString(l.ProductCode ?? ""),
                UnitName = Convert.ToString(l.UnitName ?? "Pcs"),
                Quantity = Convert.ToDecimal(l.Quantity ?? 0),
                EstimatedUnitPrice = Convert.ToDecimal(l.EstimatedUnitPrice ?? 0),
                EstimatedTotalAmount = Convert.ToDecimal(l.EstimatedTotalAmount ?? 0),
                Notes = Convert.ToString(l.Notes ?? "")
            });
        }

        string rawReqDate = Convert.ToString(header.RequisitionDate ?? "");
        DateTime reqDate = DateTime.UtcNow;
        if (DateTime.TryParse(rawReqDate, out DateTime parsedDt))
            reqDate = parsedDt;

        string rawReqdDate = Convert.ToString(header.RequiredDate ?? "");
        DateTime? reqdDate = null;
        if (DateTime.TryParse(rawReqdDate, out DateTime parsedReqd))
            reqdDate = parsedReqd;

        var voucher = new PurchaseRequisitionPrintVoucherDto
        {
            Id = header.Id,
            VoucherNo = Convert.ToString(header.RequisitionNo ?? ""),
            VoucherTitle = "OFFICIAL PURCHASE REQUISITION VOUCHER",
            PrintedAt = DateTime.UtcNow,
            PrintedBy = "System Administrator",
            CompanyName = Convert.ToString(header.CompanyName ?? "Ultimate Enterprise ERP"),
            CompanyAddress = Convert.ToString(header.CompanyAddress ?? "Level 8, Motijheel C/A, Dhaka-1000"),
            CompanyPhone = Convert.ToString(header.CompanyPhone ?? "+880 2-9568421"),
            CompanyEmail = Convert.ToString(header.CompanyEmail ?? "procurement@enterpriseerp.com"),
            RequisitionNo = Convert.ToString(header.RequisitionNo ?? ""),
            RequisitionDate = reqDate,
            RequiredDate = reqdDate,
            Priority = Convert.ToString(header.Priority ?? "Medium"),
            Status = Convert.ToString(header.Status ?? "Pending"),
            DepartmentName = Convert.ToString(header.DepartmentName ?? "General Operations"),
            WarehouseName = Convert.ToString(header.WarehouseName ?? "Central Warehouse"),
            BranchName = Convert.ToString(header.BranchName ?? "Head Office"),
            RequesterName = Convert.ToString(header.RequesterName ?? "Enterprise Admin"),
            ReferenceNumber = Convert.ToString(header.ReferenceNumber ?? ""),
            Note = Convert.ToString(header.Note ?? ""),
            TotalEstimatedCost = Convert.ToDecimal(header.TotalEstimatedCost ?? 0),
            TotalQty = Convert.ToDecimal(header.TotalQty ?? 0),
            Items = printLines,
            PreparedBy = Convert.ToString(header.RequesterName ?? "Enterprise Admin"),
            VerifiedBy = "Internal Audit & Accounts",
            ApprovedBy = header.Status == "Approved" ? "Authorized Signatory (Approved)" : "Pending Approval",
            ApprovalStatusText = Convert.ToString(header.Status ?? "Pending")
        };

        return Ok(ApiResponse<PurchaseRequisitionPrintVoucherDto>.Ok(voucher));
    }

    // =========================================================================
    // SUPPLIER QUOTATIONS (VENDOR BIDS & COMPARISONS) - 100% REPLICATED
    // =========================================================================

    [HttpGet("quotations")]
    public async Task<IActionResult> GetQuotations(
        [FromQuery] Guid? tenantId,
        [FromQuery] Guid? companyId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] Guid? supplierId,
        [FromQuery] Guid? requisitionId,
        [FromQuery] Guid? rfqId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                q.""Id"", q.""TenantId"", q.""CompanyId"",
                q.""QuotationNumber"" AS ""QuotationNo"",
                q.""RfqId"",
                rfq.""RfqCode"",
                q.""RequisitionId"",
                COALESCE(pr.""PrNumber"", 'PR-DIRECT') AS ""RequisitionNo"",
                q.""SupplierId"",
                COALESCE(bp.""Name"", 'Approved Supplier') AS ""SupplierName"",
                bp.""Phone"" AS ""SupplierPhone"",
                bp.""Email"" AS ""SupplierEmail"",
                COALESCE(q.""QuotationDate"", q.""CreatedAt"") AS ""QuotationDate"",
                q.""ValidUntil"",
                COALESCE(q.""Currency"", 'BDT') AS ""Currency"",
                q.""PaymentTerms"",
                q.""DeliveryTerms"",
                q.""DeliveryLocation"",
                COALESCE(q.""LeadTimeDays"", 7) AS ""LeadTimeDays"",
                COALESCE(q.""SubTotal"", 0) AS ""SubTotal"",
                COALESCE(q.""ShippingCharges"", 0) AS ""ShippingCharges"",
                COALESCE(q.""FreightCharges"", 0) AS ""FreightCharges"",
                COALESCE(q.""TaxAmount"", 0) AS ""VatAmount"",
                COALESCE(q.""OtherCharges"", 0) AS ""OtherCharges"",
                COALESCE(q.""GrandTotal"", 0) AS ""TotalAmount"",
                COALESCE(q.""TotalQty"", 0) AS ""TotalQty"",
                COALESCE(q.""Status"", 'Pending') AS ""Status"",
                q.""Notes"" AS ""SupplierNotes"",
                (SELECT COUNT(*) FROM ""supplierquotationitems"" qi WHERE qi.""QuotationId"" = q.""Id"") AS ""ItemsCount"",
                q.""CreatedAt""
            FROM ""supplierquotations"" q
            LEFT JOIN ""requestforquotations"" rfq ON q.""RfqId"" = rfq.""Id""
            LEFT JOIN ""purchaserequisitions"" pr ON q.""RequisitionId"" = pr.""Id""
            LEFT JOIN ""businesspartners"" bp ON q.""SupplierId"" = bp.""Id""
            WHERE q.""TenantId"" = @TenantId
              AND q.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR q.""QuotationNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR pr.""PrNumber"" ILIKE CONCAT('%', @Search, '%') OR COALESCE(rfq.""RfqCode"", '') ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(q.""Status"") = LOWER(@Status))
              AND (@SupplierId IS NULL OR q.""SupplierId"" = @SupplierId)
              AND (@RequisitionId IS NULL OR q.""RequisitionId"" = @RequisitionId)
              AND (@RfqId IS NULL OR q.""RfqId"" = @RfqId)
              AND (@FromDate::timestamp IS NULL OR COALESCE(q.""QuotationDate"", q.""CreatedAt"") >= @FromDate::timestamp)
              AND (@ToDate::timestamp IS NULL OR COALESCE(q.""QuotationDate"", q.""CreatedAt"") <= (@ToDate::timestamp + INTERVAL '1 day' - INTERVAL '1 second'))
            ORDER BY q.""CreatedAt"" DESC;";

        var list = (await conn.QueryAsync<SupplierQuotationListRowDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            SupplierId = supplierId,
            RequisitionId = requisitionId,
            RfqId = rfqId,
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        var kpi = new SupplierQuotationKpiDto
        {
            TotalQuotations = list.Count,
            TotalAmount = list.Sum(q => q.TotalAmount),
            PendingQuotations = list.Count(q => q.Status.Equals("Pending", StringComparison.OrdinalIgnoreCase) || q.Status.Equals("UnderReview", StringComparison.OrdinalIgnoreCase)),
            SelectedQuotations = list.Count(q => q.Status.Equals("Selected", StringComparison.OrdinalIgnoreCase))
        };

        return Ok(ApiResponse<SupplierQuotationListResponseDto>.Ok(new SupplierQuotationListResponseDto
        {
            Items = list,
            Kpi = kpi
        }));
    }

    [HttpGet("quotations/{id:guid}")]
    public async Task<IActionResult> GetQuotationById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                q.""Id"", q.""TenantId"", q.""CompanyId"",
                q.""QuotationNumber"" AS ""QuotationNo"",
                q.""RfqId"",
                rfq.""RfqCode"",
                q.""RequisitionId"",
                COALESCE(pr.""PrNumber"", 'PR-DIRECT') AS ""RequisitionNo"",
                q.""SupplierId"",
                COALESCE(bp.""Name"", 'Approved Supplier') AS ""SupplierName"",
                bp.""Phone"" AS ""SupplierPhone"",
                bp.""Email"" AS ""SupplierEmail"",
                bp.""Address"" AS ""SupplierAddress"",
                COALESCE(q.""QuotationDate"", q.""CreatedAt"") AS ""QuotationDate"",
                q.""ValidUntil"",
                COALESCE(q.""Currency"", 'BDT') AS ""Currency"",
                q.""PaymentTerms"",
                q.""DeliveryTerms"",
                q.""DeliveryLocation"",
                COALESCE(q.""LeadTimeDays"", 7) AS ""LeadTimeDays"",
                COALESCE(q.""SubTotal"", 0) AS ""SubTotal"",
                COALESCE(q.""ShippingCharges"", 0) AS ""ShippingCharges"",
                COALESCE(q.""FreightCharges"", 0) AS ""FreightCharges"",
                COALESCE(q.""TaxAmount"", 0) AS ""VatAmount"",
                COALESCE(q.""OtherCharges"", 0) AS ""OtherCharges"",
                COALESCE(q.""GrandTotal"", 0) AS ""TotalAmount"",
                COALESCE(q.""TotalQty"", 0) AS ""TotalQty"",
                COALESCE(q.""Status"", 'Pending') AS ""Status"",
                q.""Notes"" AS ""SupplierNotes"",
                q.""CreatedAt""
            FROM ""supplierquotations"" q
            LEFT JOIN ""requestforquotations"" rfq ON q.""RfqId"" = rfq.""Id""
            LEFT JOIN ""purchaserequisitions"" pr ON q.""RequisitionId"" = pr.""Id""
            LEFT JOIN ""businesspartners"" bp ON q.""SupplierId"" = bp.""Id""
            WHERE q.""Id"" = @Id AND q.""TenantId"" = @TenantId AND q.""IsDeleted"" = FALSE;";

        var header = await conn.QuerySingleOrDefaultAsync<SupplierQuotationDetailDto>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<SupplierQuotationDetailDto>.Fail("Quotation not found."));

        var itemsSql = @"
            SELECT 
                qi.""Id"", qi.""QuotationId"", qi.""ProductId"",
                qi.""ProductVariantId"", COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                qi.""Quantity"", qi.""UnitPrice"",
                COALESCE(qi.""TaxRate"", 0) AS ""TaxRate"",
                COALESCE(qi.""TaxAmount"", 0) AS ""TaxAmount"",
                COALESCE(qi.""DiscountRate"", 0) AS ""DiscountRate"",
                COALESCE(qi.""DiscountAmount"", 0) AS ""DiscountAmount"",
                COALESCE(qi.""TotalPrice"", qi.""Quantity"" * qi.""UnitPrice"") AS ""TotalPrice"",
                qi.""Remarks"",
                COALESCE(p.""Name"", 'Product') AS ""ProductName"",
                COALESCE(p.""Code"", '') AS ""ProductCode"",
                COALESCE(p.""SKU"", '') AS ""SKU"",
                qi.""UnitId"",
                COALESCE(u.""Name"", 'Pcs') AS ""UnitName""
            FROM ""supplierquotationitems"" qi
            LEFT JOIN ""products"" p ON qi.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON qi.""ProductVariantId"" = pv.""Id""
            LEFT JOIN ""units"" u ON qi.""UnitId"" = u.""Id""
            WHERE qi.""QuotationId"" = @Id;";

        var items = (await conn.QueryAsync<SupplierQuotationItemDetailDto>(itemsSql, new { Id = id })).ToList();
        header.Items = items;
        header.ItemsCount = items.Count;

        return Ok(ApiResponse<SupplierQuotationDetailDto>.Ok(header));
    }

    [HttpPost("quotations")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateSupplierQuotationFull([FromBody] CreateSupplierQuotationFullRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();

        var quotationNo = !string.IsNullOrWhiteSpace(req.QuotationNo)
            ? req.QuotationNo.Trim()
            : $"QT-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(100, 999)}";

        decimal subtotal = req.SubTotal > 0 ? req.SubTotal : (req.Items?.Sum(i => i.TotalPrice) ?? 0);
        decimal grandTotal = req.TotalAmount > 0
            ? req.TotalAmount
            : subtotal + req.ShippingCharges + req.FreightCharges + req.VatAmount + req.OtherCharges;
        decimal totalQty = req.Items?.Sum(i => i.Quantity) ?? 0;

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var insertSql = @"
                INSERT INTO ""supplierquotations"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""RfqId"", ""RequisitionId"",
                    ""SupplierId"", ""QuotationDate"", ""ValidUntil"", ""Currency"", ""PaymentTerms"",
                    ""DeliveryTerms"", ""DeliveryLocation"", ""LeadTimeDays"", ""SubTotal"",
                    ""ShippingCharges"", ""FreightCharges"", ""TaxAmount"", ""OtherCharges"",
                    ""GrandTotal"", ""TotalQty"", ""Status"", ""Notes"", ""CreatedBy"", ""CreatedAt""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @QuotationNumber, @RfqId, @RequisitionId,
                    @SupplierId, @QuotationDate, @ValidUntil, @Currency, @PaymentTerms,
                    @DeliveryTerms, @DeliveryLocation, @LeadTimeDays, @SubTotal,
                    @ShippingCharges, @FreightCharges, @TaxAmount, @OtherCharges,
                    @GrandTotal, @TotalQty, 'Pending', @Notes, @CreatedBy, CURRENT_TIMESTAMP
                );";

            await conn.ExecuteAsync(insertSql, new
            {
                Id = newId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                QuotationNumber = quotationNo,
                req.RfqId,
                req.RequisitionId,
                req.SupplierId,
                QuotationDate = req.QuotationDate ?? DateTime.UtcNow,
                ValidUntil = req.ValidUntil ?? DateTime.UtcNow.AddDays(30),
                Currency = !string.IsNullOrWhiteSpace(req.Currency) ? req.Currency : "BDT",
                req.PaymentTerms,
                req.DeliveryTerms,
                req.DeliveryLocation,
                LeadTimeDays = req.LeadTimeDays ?? 7,
                SubTotal = subtotal,
                req.ShippingCharges,
                req.FreightCharges,
                TaxAmount = req.VatAmount,
                req.OtherCharges,
                GrandTotal = grandTotal,
                TotalQty = totalQty,
                Notes = req.SupplierNotes,
                CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
            }, tx);

            if (req.Items != null && req.Items.Any())
            {
                var insertItemSql = @"
                    INSERT INTO ""supplierquotationitems"" (
                        ""Id"", ""QuotationId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"",
                        ""DiscountRate"", ""DiscountAmount"", ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks"", ""UnitId""
                    ) VALUES (
                        gen_random_uuid(), @QuotationId, @ProductId, @ProductVariantId, @Quantity, @UnitPrice,
                        @DiscountRate, @DiscountAmount, @TaxRate, @TaxAmount, @TotalPrice, @Remarks, @UnitId
                    );";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        QuotationId = newId,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        item.UnitPrice,
                        item.DiscountRate,
                        item.DiscountAmount,
                        item.TaxRate,
                        item.TaxAmount,
                        TotalPrice = item.TotalPrice > 0 ? item.TotalPrice : item.Quantity * item.UnitPrice,
                        item.Remarks,
                        item.UnitId
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newId, $"Supplier quotation {quotationNo} recorded successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create supplier quotation: {ex.Message}"));
        }
    }

    [HttpPut("quotations/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> UpdateSupplierQuotationFull(Guid id, [FromBody] CreateSupplierQuotationFullRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        decimal subtotal = req.SubTotal > 0 ? req.SubTotal : (req.Items?.Sum(i => i.TotalPrice) ?? 0);
        decimal grandTotal = req.TotalAmount > 0
            ? req.TotalAmount
            : subtotal + req.ShippingCharges + req.FreightCharges + req.VatAmount + req.OtherCharges;
        decimal totalQty = req.Items?.Sum(i => i.Quantity) ?? 0;

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var updateSql = @"
                UPDATE ""supplierquotations""
                SET ""RfqId"" = @RfqId,
                    ""RequisitionId"" = @RequisitionId,
                    ""SupplierId"" = @SupplierId,
                    ""ValidUntil"" = @ValidUntil,
                    ""Currency"" = @Currency,
                    ""PaymentTerms"" = @PaymentTerms,
                    ""DeliveryTerms"" = @DeliveryTerms,
                    ""DeliveryLocation"" = @DeliveryLocation,
                    ""LeadTimeDays"" = @LeadTimeDays,
                    ""SubTotal"" = @SubTotal,
                    ""ShippingCharges"" = @ShippingCharges,
                    ""FreightCharges"" = @FreightCharges,
                    ""TaxAmount"" = @TaxAmount,
                    ""OtherCharges"" = @OtherCharges,
                    ""GrandTotal"" = @GrandTotal,
                    ""TotalQty"" = @TotalQty,
                    ""Notes"" = @Notes,
                    ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;";

            await conn.ExecuteAsync(updateSql, new
            {
                Id = id,
                TenantId = targetTenantId,
                req.RfqId,
                req.RequisitionId,
                req.SupplierId,
                ValidUntil = req.ValidUntil ?? DateTime.UtcNow.AddDays(30),
                Currency = !string.IsNullOrWhiteSpace(req.Currency) ? req.Currency : "BDT",
                req.PaymentTerms,
                req.DeliveryTerms,
                req.DeliveryLocation,
                LeadTimeDays = req.LeadTimeDays ?? 7,
                SubTotal = subtotal,
                req.ShippingCharges,
                req.FreightCharges,
                TaxAmount = req.VatAmount,
                req.OtherCharges,
                GrandTotal = grandTotal,
                TotalQty = totalQty,
                Notes = req.SupplierNotes
            }, tx);

            if (req.Items != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""supplierquotationitems"" WHERE ""QuotationId"" = @Id;", new { Id = id }, tx);

                var insertItemSql = @"
                    INSERT INTO ""supplierquotationitems"" (
                        ""Id"", ""QuotationId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"",
                        ""DiscountRate"", ""DiscountAmount"", ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks"", ""UnitId""
                    ) VALUES (
                        gen_random_uuid(), @QuotationId, @ProductId, @ProductVariantId, @Quantity, @UnitPrice,
                        @DiscountRate, @DiscountAmount, @TaxRate, @TaxAmount, @TotalPrice, @Remarks, @UnitId
                    );";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        QuotationId = id,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        item.UnitPrice,
                        item.DiscountRate,
                        item.DiscountAmount,
                        item.TaxRate,
                        item.TaxAmount,
                        TotalPrice = item.TotalPrice > 0 ? item.TotalPrice : item.Quantity * item.UnitPrice,
                        item.Remarks,
                        item.UnitId
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Supplier quotation updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to update quotation: {ex.Message}"));
        }
    }

    [HttpDelete("quotations/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""supplierquotations"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Quotation not found."));

        return Ok(ApiResponse<bool>.Ok(true, "Supplier quotation deleted successfully."));
    }

    [HttpPost("quotations/{id:guid}/select")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> SelectQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""supplierquotations"" SET ""Status"" = 'Selected', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Quotation selected and awarded."));
    }

    [HttpPost("quotations/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> RejectQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""supplierquotations"" SET ""Status"" = 'Rejected', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Quotation rejected."));
    }

    // --- HARD DELETE (PERMANENT PURGE) ---
    [HttpDelete("quotations/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(@"DELETE FROM ""supplierquotationitems"" WHERE ""QuotationId"" = @Id;", new { Id = id }, tx);
            var rows = await conn.ExecuteAsync(@"DELETE FROM ""supplierquotations"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            if (rows == 0)
            {
                tx.Rollback();
                return NotFound(ApiResponse<bool>.Fail("Supplier quotation not found."));
            }
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Supplier quotation permanently deleted from database."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Hard delete failed: {ex.Message}"));
        }
    }

    // --- EXPORT (CSV / EXCEL) ---
    [HttpGet("quotations/export")]
    public async Task<IActionResult> ExportQuotations(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] Guid? supplierId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] string format = "csv")
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"
            SELECT 
                q.""QuotationNumber"" AS ""QuotationNo"",
                COALESCE(q.""QuotationDate"", q.""CreatedAt"") AS ""QuotationDate"",
                q.""ValidUntil"",
                COALESCE(bp.""Name"", 'Approved Supplier') AS ""SupplierName"",
                COALESCE(pr.""PrNumber"", 'PR-DIRECT') AS ""RequisitionNo"",
                COALESCE(q.""LeadTimeDays"", 7) AS ""LeadTimeDays"",
                COALESCE(q.""GrandTotal"", 0) AS ""TotalAmount"",
                COALESCE(q.""Status"", 'Pending') AS ""Status"",
                COALESCE(q.""Notes"", '') AS ""Notes""
            FROM ""supplierquotations"" q
            LEFT JOIN ""purchaserequisitions"" pr ON q.""RequisitionId"" = pr.""Id""
            LEFT JOIN ""businesspartners"" bp ON q.""SupplierId"" = bp.""Id""
            WHERE q.""TenantId"" = @TenantId
              AND q.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR q.""QuotationNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(q.""Status"") = LOWER(@Status))
              AND (@SupplierId IS NULL OR q.""SupplierId"" = @SupplierId)
              AND (@FromDate::timestamp IS NULL OR COALESCE(q.""QuotationDate"", q.""CreatedAt"") >= @FromDate::timestamp)
              AND (@ToDate::timestamp IS NULL OR COALESCE(q.""QuotationDate"", q.""CreatedAt"") <= (@ToDate::timestamp + INTERVAL '1 day' - INTERVAL '1 second'))
            ORDER BY q.""CreatedAt"" DESC;";

        var rows = (await conn.QueryAsync<dynamic>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            SupplierId = supplierId,
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        if (format.Equals("xlsx", StringComparison.OrdinalIgnoreCase))
        {
            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("Quotations");
            var headers = new[] { "Quotation No", "Date", "Valid Until", "Supplier", "Reference PR", "Lead Time (Days)", "Total Amount", "Status", "Notes" };
            for (int c = 0; c < headers.Length; c++)
            {
                var cell = ws.Cell(1, c + 1);
                cell.Value = headers[c];
                cell.Style.Font.Bold = true;
                cell.Style.Font.FontColor = XLColor.White;
                cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
            }
            for (int r = 0; r < rows.Count; r++)
            {
                var row = rows[r];
                ws.Cell(r + 2, 1).Value = Convert.ToString(row.QuotationNo ?? "");
                ws.Cell(r + 2, 2).Value = DateTime.TryParse(Convert.ToString(row.QuotationDate ?? ""), out DateTime qd) ? qd.ToString("yyyy-MM-dd") : "";
                ws.Cell(r + 2, 3).Value = DateTime.TryParse(Convert.ToString(row.ValidUntil ?? ""), out DateTime vu) ? vu.ToString("yyyy-MM-dd") : "";
                ws.Cell(r + 2, 4).Value = Convert.ToString(row.SupplierName ?? "");
                ws.Cell(r + 2, 5).Value = Convert.ToString(row.RequisitionNo ?? "");
                ws.Cell(r + 2, 6).Value = Convert.ToInt32(row.LeadTimeDays ?? 7);
                ws.Cell(r + 2, 7).Value = Convert.ToDecimal(row.TotalAmount ?? 0);
                ws.Cell(r + 2, 8).Value = Convert.ToString(row.Status ?? "");
                ws.Cell(r + 2, 9).Value = Convert.ToString(row.Notes ?? "");
            }
            ws.Columns().AdjustToContents();
            using var ms = new MemoryStream();
            wb.SaveAs(ms);
            return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"supplier_quotations_{DateTime.UtcNow:yyyyMMdd}.xlsx");
        }

        var sb = new StringBuilder();
        sb.AppendLine("Quotation No,Date,Valid Until,Supplier,Reference PR,Lead Time,Total Amount,Status,Notes");
        foreach (var row in rows)
        {
            string qdStr = DateTime.TryParse(Convert.ToString(row.QuotationDate ?? ""), out DateTime qd) ? qd.ToString("yyyy-MM-dd") : "";
            string vuStr = DateTime.TryParse(Convert.ToString(row.ValidUntil ?? ""), out DateTime vu) ? vu.ToString("yyyy-MM-dd") : "";
            sb.AppendLine($"\"{row.QuotationNo}\",\"{qdStr}\",\"{vuStr}\",\"{row.SupplierName}\",\"{row.RequisitionNo}\",{row.LeadTimeDays},{row.TotalAmount},\"{row.Status}\",\"{Convert.ToString(row.Notes ?? "").Replace("\"", "\"\"")}\"");
        }
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"supplier_quotations_{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    // --- EXCEL IMPORT TEMPLATE (.XLSX) ---
    [HttpGet("quotations/import-template")]
    public async Task<IActionResult> DownloadQuotationImportTemplate([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sampleSupplier = await conn.QueryFirstOrDefaultAsync<string>(
            @"SELECT ""Name"" FROM ""businesspartners"" WHERE ""TenantId"" = @TenantId AND ""Type"" IN (2, 3) AND ""IsDeleted"" = FALSE LIMIT 1;",
            new { TenantId = targetTenantId });

        var sampleProduct = await conn.QueryFirstOrDefaultAsync<dynamic>(
            @"SELECT ""Code"", ""Name"", ""PurchasePrice"" FROM ""products"" WHERE ""TenantId"" = @TenantId LIMIT 1;",
            new { TenantId = targetTenantId });

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Quotations");
        var headers = new[] { "QuotationNo", "SupplierName", "ProductCodeOrName", "Quantity", "UnitPrice", "LeadTimeDays", "Notes" };
        for (int c = 0; c < headers.Length; c++)
        {
            var cell = ws.Cell(1, c + 1);
            cell.Value = headers[c];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
        }

        ws.Cell(2, 1).Value = $"SQ-IMP-{DateTime.UtcNow:yyyyMMdd}-01";
        ws.Cell(2, 2).Value = sampleSupplier ?? "Approved Supplier";
        ws.Cell(2, 3).Value = sampleProduct != null ? (string)(sampleProduct.Code ?? sampleProduct.Name) : "ITEM-001";
        ws.Cell(2, 4).Value = 10;
        ws.Cell(2, 5).Value = sampleProduct != null ? Convert.ToDecimal(sampleProduct.PurchasePrice ?? 0) : 500;
        ws.Cell(2, 6).Value = 7;
        ws.Cell(2, 7).Value = "Excel bulk import sample quotation";
        ws.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "supplier_quotations_import_template.xlsx");
    }

    // --- EXCEL / CSV UPLOAD BULK IMPORT ---
    [HttpPost("quotations/import-excel")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> ImportQuotationsExcel(IFormFile file, [FromQuery] Guid? tenantId)
    {
        if (file == null || file.Length == 0)
            return BadRequest(ApiResponse<object>.Fail("Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) file."));

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext != ".xlsx" && ext != ".xls" && ext != ".csv")
            return BadRequest(ApiResponse<object>.Fail("Unsupported file format. Please upload .xlsx, .xls, or .csv."));

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");

        var rows = new List<(string QuoteNo, string SupplierName, string ProductTerm, decimal Qty, decimal UnitPrice, int LeadTime, string Notes)>();

        using (var stream = file.OpenReadStream())
        {
            if (ext == ".csv")
            {
                using var reader = new StreamReader(stream);
                bool isFirst = true;
                string? line;
                while ((line = await reader.ReadLineAsync()) != null)
                {
                    if (isFirst) { isFirst = false; continue; }
                    if (string.IsNullOrWhiteSpace(line)) continue;
                    var parts = line.Split(',').Select(p => p.Trim().Trim('"')).ToArray();
                    if (parts.Length < 3) continue;
                    rows.Add((
                        parts.ElementAtOrDefault(0) ?? "",
                        parts.ElementAtOrDefault(1) ?? "",
                        parts.ElementAtOrDefault(2) ?? "",
                        decimal.TryParse(parts.ElementAtOrDefault(3), out var q) && q > 0 ? q : 1,
                        decimal.TryParse(parts.ElementAtOrDefault(4), out var p) ? p : 0,
                        int.TryParse(parts.ElementAtOrDefault(5), out var lt) && lt > 0 ? lt : 7,
                        parts.ElementAtOrDefault(6) ?? "Imported via CSV"
                    ));
                }
            }
            else
            {
                using var wb = new XLWorkbook(stream);
                var ws = wb.Worksheet(1);
                foreach (var row in ws.RowsUsed().Skip(1))
                {
                    var sup = row.Cell(2).GetString().Trim();
                    var prod = row.Cell(3).GetString().Trim();
                    if (string.IsNullOrWhiteSpace(sup) && string.IsNullOrWhiteSpace(prod)) continue;
                    decimal qty = row.Cell(4).TryGetValue(out decimal qVal) && qVal > 0 ? qVal : 1;
                    decimal price = row.Cell(5).TryGetValue(out decimal pVal) ? pVal : 0;
                    int lt = row.Cell(6).TryGetValue(out int ltVal) && ltVal > 0 ? ltVal : 7;
                    rows.Add((
                        row.Cell(1).GetString().Trim(),
                        sup,
                        prod,
                        qty,
                        price,
                        lt,
                        string.IsNullOrWhiteSpace(row.Cell(7).GetString().Trim()) ? "Imported via Excel" : row.Cell(7).GetString().Trim()
                    ));
                }
            }
        }

        if (!rows.Any())
            return BadRequest(ApiResponse<object>.Fail("No valid data rows found in the uploaded file."));

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            var defaultSupplierId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                @"SELECT ""Id"" FROM ""businesspartners"" WHERE ""TenantId"" = @TenantId AND ""Type"" IN (2, 3) AND ""IsDeleted"" = FALSE LIMIT 1;",
                new { TenantId = targetTenantId }, tx);
            var defaultProductId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                @"SELECT ""Id"" FROM ""products"" WHERE ""TenantId"" = @TenantId LIMIT 1;",
                new { TenantId = targetTenantId }, tx);

            if (!defaultSupplierId.HasValue || !defaultProductId.HasValue)
                return BadRequest(ApiResponse<object>.Fail("Database must have at least one supplier and one product to import quotations."));

            int headersCount = 0;
            int linesCount = 0;

            var grouped = rows.GroupBy(x => !string.IsNullOrWhiteSpace(x.QuoteNo) ? x.QuoteNo : $"SQ-XLS-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..4].ToUpper()}");

            foreach (var grp in grouped)
            {
                var newId = Guid.NewGuid();
                var first = grp.First();
                var matchedSupId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                    @"SELECT ""Id"" FROM ""businesspartners"" WHERE ""TenantId"" = @TenantId AND ""Type"" IN (2, 3) AND ""IsDeleted"" = FALSE AND ""Name"" ILIKE @Name LIMIT 1;",
                    new { TenantId = targetTenantId, Name = first.SupplierName }, tx);

                decimal subTotal = grp.Sum(x => x.Qty * x.UnitPrice);
                decimal totalQty = grp.Sum(x => x.Qty);

                await conn.ExecuteAsync(@"
                    INSERT INTO ""supplierquotations"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""SupplierId"",
                        ""QuotationDate"", ""ValidUntil"", ""Currency"", ""LeadTimeDays"",
                        ""SubTotal"", ""GrandTotal"", ""TotalQty"", ""Status"", ""Notes"", ""CreatedAt""
                    ) VALUES (
                        @Id, @TenantId, @CompanyId, @QuotationNumber, @SupplierId,
                        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '14 days', 'BDT', @LeadTimeDays,
                        @SubTotal, @GrandTotal, @TotalQty, 'Pending', @Notes, CURRENT_TIMESTAMP
                    );", new
                {
                    Id = newId,
                    TenantId = targetTenantId,
                    CompanyId = targetCompanyId,
                    QuotationNumber = grp.Key,
                    SupplierId = matchedSupId ?? defaultSupplierId.Value,
                    LeadTimeDays = first.LeadTime,
                    SubTotal = subTotal,
                    GrandTotal = subTotal,
                    TotalQty = totalQty,
                    Notes = first.Notes
                }, tx);

                foreach (var line in grp)
                {
                    var matchedProdId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                        @"SELECT ""Id"" FROM ""products"" WHERE ""TenantId"" = @TenantId AND (""Code"" ILIKE @Term OR ""SKU"" ILIKE @Term OR ""Name"" ILIKE @Term) LIMIT 1;",
                        new { TenantId = targetTenantId, Term = line.ProductTerm }, tx);

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""supplierquotationitems"" (
                            ""Id"", ""QuotationId"", ""ProductId"", ""Quantity"", ""UnitPrice"", ""TotalPrice"", ""Remarks""
                        ) VALUES (
                            gen_random_uuid(), @QuotationId, @ProductId, @Quantity, @UnitPrice, @TotalPrice, @Remarks
                        );", new
                    {
                        QuotationId = newId,
                        ProductId = matchedProdId ?? defaultProductId.Value,
                        Quantity = line.Qty,
                        UnitPrice = line.UnitPrice,
                        TotalPrice = line.Qty * line.UnitPrice,
                        Remarks = line.Notes
                    }, tx);
                    linesCount++;
                }
                headersCount++;
            }

            tx.Commit();
            return Ok(ApiResponse<object>.Ok(new { ImportedQuotations = headersCount, ImportedLines = linesCount }, $"Successfully imported {headersCount} quotation(s) with {linesCount} line item(s)."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<object>.Fail($"Quotation Excel import failed: {ex.Message}"));
        }
    }

    // --- PRINT VOUCHER ---
    [HttpGet("quotations/{id:guid}/print")]
    public async Task<IActionResult> GetQuotationPrintVoucher(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var header = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT q.""Id"", q.""QuotationNumber"", q.""QuotationDate"", q.""ValidUntil"", q.""Currency"",
                   q.""LeadTimeDays"", q.""PaymentTerms"", q.""DeliveryTerms"", q.""SubTotal"", q.""TaxAmount"",
                   q.""GrandTotal"", q.""Status"", q.""Notes"",
                   COALESCE(bp.""Name"", 'Approved Supplier') AS ""SupplierName"",
                   bp.""Phone"" AS ""SupplierPhone"", bp.""Email"" AS ""SupplierEmail"",
                   COALESCE(pr.""PrNumber"", 'PR-DIRECT') AS ""RequisitionNo"",
                   COALESCE(c.""Name"", 'Enterprise ERP Corp.') AS ""CompanyName"",
                   COALESCE(c.""AddressLine1"", 'Corporate Tower, Dhaka') AS ""CompanyAddress""
            FROM ""supplierquotations"" q
            LEFT JOIN ""businesspartners"" bp ON q.""SupplierId"" = bp.""Id""
            LEFT JOIN ""purchaserequisitions"" pr ON q.""RequisitionId"" = pr.""Id""
            LEFT JOIN ""companies"" c ON q.""CompanyId"" = c.""Id""
            WHERE q.""Id"" = @Id AND q.""TenantId"" = @TenantId AND q.""IsDeleted"" = FALSE;", new { Id = id, TenantId = targetTenantId });

        if (header == null) return NotFound(ApiResponse<object>.Fail("Supplier quotation not found."));

        var items = (await conn.QueryAsync<dynamic>(@"
            SELECT qi.""Id"", qi.""Quantity"", qi.""UnitPrice"", qi.""TotalPrice"", qi.""Remarks"" AS ""Notes"",
                   COALESCE(p.""Name"", 'Item') AS ""ProductName"", COALESCE(p.""SKU"", '') AS ""Sku""
            FROM ""supplierquotationitems"" qi
            LEFT JOIN ""products"" p ON qi.""ProductId"" = p.""Id""
            WHERE qi.""QuotationId"" = @Id;", new { Id = id })).ToList();

        return Ok(ApiResponse<object>.Ok(new
        {
            VoucherTitle = "OFFICIAL SUPPLIER QUOTATION VOUCHER",
            Header = header,
            Items = items
        }));
    }

    // =========================================================================
    // REQUEST FOR QUOTATIONS (RFQ) & TENDERS - 100% REPLICATED
    // =========================================================================

    [HttpGet("rfqs")]
    public async Task<IActionResult> GetRfqs(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] string? itemType,
        [FromQuery] string? status,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                r.""Id"", r.""TenantId"", r.""CompanyId"", r.""BranchId"", r.""RfqCode"",
                r.""RequisitionId"", pr.""PrNumber"" AS ""RequisitionNo"",
                COALESCE(r.""RfqType"", 'Open Method') AS ""RfqType"",
                r.""RfqDate"", r.""ExpectedDate"", r.""TenderOpenDateTime"", r.""SubmissionDateTime"",
                COALESCE(r.""Urgency"", 'Medium') AS ""Urgency"",
                COALESCE(r.""Currency"", 'BDT') AS ""Currency"",
                COALESCE(r.""MinimumSupplier"", 1) AS ""MinimumSupplier"",
                r.""ShippingAddress"", r.""Purpose"", r.""TermsAndConditions"", r.""AcceptanceCriteria"",
                COALESCE(r.""Status"", 'Approved') AS ""Status"",
                r.""ApprovalWorkflowId"",
                COALESCE(r.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(r.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                r.""CurrentApproverRole"",
                r.""RejectionReason"",
                COALESCE(r.""Office"", 'MGM Head Office') AS ""Office"",
                COALESCE(r.""ItemType"", 'Inventory Item') AS ""ItemType"",
                COALESCE(
                    NULLIF((SELECT COUNT(*) FROM ""rfqitems"" ri WHERE ri.""RfqId"" = r.""Id""), 0),
                    (SELECT COUNT(*) FROM ""purchaserequisitionlines"" pri WHERE pri.""PurchaseRequisitionId"" = r.""RequisitionId""),
                    0
                ) AS ""ItemsCount"",
                (SELECT COUNT(*) FROM ""rfqsuppliers"" rs WHERE rs.""RfqId"" = r.""Id"") AS ""SuppliersCount"",
                r.""CreatedAt""
            FROM ""requestforquotations"" r
            LEFT JOIN ""purchaserequisitions"" pr ON r.""RequisitionId"" = pr.""Id""
            WHERE r.""TenantId"" = @TenantId
              AND r.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR r.""RfqCode"" ILIKE CONCAT('%', @Search, '%') OR r.""Purpose"" ILIKE CONCAT('%', @Search, '%') OR pr.""PrNumber"" ILIKE CONCAT('%', @Search, '%'))
              AND (@ItemType IS NULL OR r.""ItemType"" ILIKE CONCAT('%', @ItemType, '%'))
              AND (@Status IS NULL OR LOWER(r.""Status"") = LOWER(@Status))
              AND (CAST(@FromDate AS TIMESTAMPTZ) IS NULL OR r.""RfqDate"" >= CAST(@FromDate AS TIMESTAMPTZ))
              AND (CAST(@ToDate AS TIMESTAMPTZ) IS NULL OR r.""RfqDate"" <= CAST(@ToDate AS TIMESTAMPTZ))
            ORDER BY r.""CreatedAt"" DESC;";

        var list = (await conn.QueryAsync<RfqListRowDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            ItemType = string.IsNullOrWhiteSpace(itemType) || itemType.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : itemType.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        return Ok(ApiResponse<List<RfqListRowDto>>.Ok(list));
    }

    [HttpGet("rfqs/{id:guid}")]
    public async Task<IActionResult> GetRfqById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                r.""Id"", r.""TenantId"", r.""CompanyId"", r.""BranchId"", r.""RfqCode"",
                r.""RequisitionId"", pr.""PrNumber"" AS ""RequisitionNo"",
                COALESCE(r.""RfqType"", 'Open Method') AS ""RfqType"",
                r.""RfqDate"", r.""ExpectedDate"", r.""TenderOpenDateTime"", r.""SubmissionDateTime"",
                COALESCE(r.""Urgency"", 'Medium') AS ""Urgency"",
                COALESCE(r.""Currency"", 'BDT') AS ""Currency"",
                COALESCE(r.""MinimumSupplier"", 1) AS ""MinimumSupplier"",
                r.""ShippingAddress"", r.""Purpose"", r.""TermsAndConditions"", r.""AcceptanceCriteria"",
                COALESCE(r.""Status"", 'Approved') AS ""Status"",
                r.""ApprovalWorkflowId"",
                COALESCE(r.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(r.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                r.""CurrentApproverRole"",
                r.""RejectionReason"",
                COALESCE(r.""Office"", 'MGM Head Office') AS ""Office"",
                COALESCE(r.""ItemType"", 'Inventory Item') AS ""ItemType"",
                r.""CreatedAt""
            FROM ""requestforquotations"" r
            LEFT JOIN ""purchaserequisitions"" pr ON r.""RequisitionId"" = pr.""Id""
            WHERE r.""Id"" = @Id AND r.""TenantId"" = @TenantId AND r.""IsDeleted"" = FALSE;";

        var header = await conn.QuerySingleOrDefaultAsync<RfqDetailDto>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<RfqDetailDto>.Fail("RFQ not found."));

        var itemsSql = @"
            SELECT 
                ri.""Id"", ri.""RfqId"", ri.""ProductId"",
                ri.""ProductVariantId"", COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                COALESCE(p.""Name"", 'Item') AS ""ProductName"",
                COALESCE(p.""Code"", '') AS ""ProductCode"",
                COALESCE(p.""SKU"", '') AS ""SKU"",
                ri.""Quantity"",
                COALESCE(ri.""Uom"", 'PCS') AS ""Uom"",
                ri.""Brand"", ri.""Specification"", ri.""Description""
            FROM ""rfqitems"" ri
            LEFT JOIN ""products"" p ON ri.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON ri.""ProductVariantId"" = pv.""Id""
            WHERE ri.""RfqId"" = @Id;";

        var items = (await conn.QueryAsync<RfqItemDetailDto>(itemsSql, new { Id = id })).ToList();
        if (items.Count == 0 && header.RequisitionId.HasValue)
        {
            var prItemsSql = @"
                SELECT 
                    pri.""Id"",
                    @RfqId AS ""RfqId"",
                    pri.""ProductId"",
                    pri.""ProductVariantId"",
                    COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                    COALESCE(p.""Name"", 'Item') AS ""ProductName"",
                    COALESCE(p.""Code"", '') AS ""ProductCode"",
                    COALESCE(p.""SKU"", '') AS ""SKU"",
                    pri.""Quantity"",
                    COALESCE(u.""Symbol"", u_def.""Symbol"", 'pcs') AS ""Uom"",
                    '' AS ""Brand"",
                    COALESCE(NULLIF(pv.""VariantName"", ''), p.""Name"", '') AS ""Specification"",
                    COALESCE(pri.""Notes"", p.""Name"", '') AS ""Description""
                FROM ""purchaserequisitionlines"" pri
                LEFT JOIN ""products"" p ON pri.""ProductId"" = p.""Id""
                LEFT JOIN ""productvariants"" pv ON pri.""ProductVariantId"" = pv.""Id""
                LEFT JOIN ""units"" u ON u.""Id"" = COALESCE(pri.""UnitId"", p.""UnitId"") AND u.""IsDeleted"" = FALSE
                LEFT JOIN LATERAL (
                    SELECT u3.""Symbol""
                    FROM ""units"" u3
                    WHERE u3.""TenantId"" = @TenantId AND u3.""IsDeleted"" = FALSE AND LOWER(u3.""Symbol"") = 'pcs'
                    LIMIT 1
                ) u_def ON TRUE
                WHERE pri.""PurchaseRequisitionId"" = @RequisitionId;";
            items = (await conn.QueryAsync<RfqItemDetailDto>(prItemsSql, new { RfqId = id, RequisitionId = header.RequisitionId.Value, TenantId = targetTenantId })).ToList();
        }
        header.Items = items;
        header.ItemsCount = items.Count;

        var suppliersSql = @"
            SELECT 
                rs.""Id"", rs.""SupplierId"",
                COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName"",
                bp.""Email"", bp.""Phone"", bp.""Address"",
                CASE WHEN EXISTS (
                    SELECT 1 FROM ""supplierquotations"" q
                    WHERE q.""RfqId"" = rs.""RfqId"" AND q.""SupplierId"" = rs.""SupplierId"" AND q.""IsDeleted"" = FALSE
                ) THEN 'Quoted' ELSE 'Invited' END AS ""ResponseStatus""
            FROM ""rfqsuppliers"" rs
            LEFT JOIN ""businesspartners"" bp ON rs.""SupplierId"" = bp.""Id""
            WHERE rs.""RfqId"" = @Id;";

        var suppliers = (await conn.QueryAsync<RfqSupplierDetailDto>(suppliersSql, new { Id = id })).ToList();
        header.Suppliers = suppliers;
        header.SuppliersCount = suppliers.Count;

        return Ok(ApiResponse<RfqDetailDto>.Ok(header));
    }

    [HttpGet("rfqs/dropdown")]
    public async Task<IActionResult> GetRfqsDropdown([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                r.""Id"", r.""RfqCode"", r.""Office"", r.""ItemType"", r.""RfqType"",
                r.""RfqDate"", r.""ExpectedDate"",
                COALESCE(
                    NULLIF((SELECT COUNT(*) FROM ""rfqitems"" ri WHERE ri.""RfqId"" = r.""Id""), 0),
                    (SELECT COUNT(*) FROM ""purchaserequisitionlines"" pri WHERE pri.""PurchaseRequisitionId"" = r.""RequisitionId""),
                    0
                ) AS ""ItemsCount""
            FROM ""requestforquotations"" r
            WHERE r.""TenantId"" = @TenantId
              AND r.""IsDeleted"" = FALSE
              AND LOWER(COALESCE(r.""Status"", '')) = 'approved'
            ORDER BY r.""RfqDate"" DESC;";

        var list = (await conn.QueryAsync<RfqDropdownDto>(sql, new { TenantId = targetTenantId })).ToList();
        return Ok(ApiResponse<List<RfqDropdownDto>>.Ok(list));
    }

    [HttpPost("rfqs")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateRfq([FromBody] CreateRfqRequest req, [FromQuery] Guid? tenantId)
    {
        if (!req.RequisitionId.HasValue || req.RequisitionId.Value == Guid.Empty)
        {
            return BadRequest(ApiResponse<Guid>.Fail("An Approved Purchase Requisition is required to create an RFQ."));
        }

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();

        var rfqCode = !string.IsNullOrWhiteSpace(req.RfqCode)
            ? req.RfqCode.Trim()
            : $"RFQ-M-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(100, 999)}";

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var prRow = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
                SELECT ""Status"", COALESCE(""TotalEstimatedCost"", 0) AS ""TotalEstimatedCost""
                FROM ""purchaserequisitions""
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
                new { Id = req.RequisitionId.Value, TenantId = targetTenantId }, tx);

            if (prRow == null)
            {
                tx.Rollback();
                return BadRequest(ApiResponse<Guid>.Fail("Selected Purchase Requisition not found."));
            }

            if (!string.Equals((string?)prRow.Status, "Approved", StringComparison.OrdinalIgnoreCase))
            {
                tx.Rollback();
                return BadRequest(ApiResponse<Guid>.Fail($"Only an Approved Purchase Requisition can be used to create an RFQ (current status: {prRow.Status})."));
            }

            decimal prAmount = (decimal)prRow.TotalEstimatedCost;

            var matchedWf = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT ""Id""
                FROM ""approvalworkflows""
                WHERE ""TenantId"" = @TenantId
                  AND ""IsActive"" = TRUE
                  AND LOWER(""TransactionType"") IN ('requestforquotation', 'rfq')
                  AND @Amount >= COALESCE(""MinAmount"", 0)
                  AND @Amount <= COALESCE(""MaxAmount"", 999999999)
                ORDER BY COALESCE(""MinAmount"", 0) DESC, ""CreatedAt"" DESC
                LIMIT 1;", new { TenantId = targetTenantId, Amount = prAmount }, tx);

            Guid? workflowId = matchedWf?.Id;
            int totalSteps = 1;
            string? firstApproverRole = "PurchaseManager";

            if (workflowId.HasValue)
            {
                var wfSteps = (await conn.QueryAsync<dynamic>(@"
                    SELECT ""StepNumber"", ""ApproverRole""
                    FROM ""approvalworkflowsteps""
                    WHERE ""WorkflowId"" = @WorkflowId AND ""TenantId"" = @TenantId
                    ORDER BY ""StepNumber"" ASC;", new { WorkflowId = workflowId.Value, TenantId = targetTenantId }, tx)).ToList();

                if (wfSteps.Count > 0)
                {
                    totalSteps = wfSteps.Count;
                    firstApproverRole = (string?)wfSteps[0].ApproverRole ?? "PurchaseManager";
                }
            }

            var insertSql = @"
                INSERT INTO ""requestforquotations"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""RfqCode"", ""RequisitionId"",
                    ""RfqType"", ""RfqDate"", ""ExpectedDate"", ""TenderOpenDateTime"", ""SubmissionDateTime"",
                    ""Urgency"", ""Currency"", ""MinimumSupplier"", ""ShippingAddress"", ""Purpose"",
                    ""TermsAndConditions"", ""AcceptanceCriteria"", ""Status"", ""Office"", ""ItemType"",
                    ""ApprovalWorkflowId"", ""CurrentApprovalStep"", ""TotalApprovalSteps"", ""CurrentApproverRole"",
                    ""CreatedBy"", ""CreatedAt""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @RfqCode, @RequisitionId,
                    @RfqType, @RfqDate, @ExpectedDate, @TenderOpenDateTime, @SubmissionDateTime,
                    @Urgency, @Currency, @MinimumSupplier, @ShippingAddress, @Purpose,
                    @TermsAndConditions, @AcceptanceCriteria, 'Pending', @Office, @ItemType,
                    @ApprovalWorkflowId, 1, @TotalApprovalSteps, @CurrentApproverRole,
                    @CreatedBy, CURRENT_TIMESTAMP
                );";

            await conn.ExecuteAsync(insertSql, new
            {
                Id = newId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                req.BranchId,
                RfqCode = rfqCode,
                req.RequisitionId,
                RfqType = !string.IsNullOrWhiteSpace(req.RfqType) ? req.RfqType : "Open Method",
                RfqDate = req.RfqDate ?? DateTime.UtcNow,
                req.ExpectedDate,
                req.TenderOpenDateTime,
                req.SubmissionDateTime,
                Urgency = !string.IsNullOrWhiteSpace(req.Urgency) ? req.Urgency : "Medium",
                Currency = !string.IsNullOrWhiteSpace(req.Currency) ? req.Currency : "BDT",
                MinimumSupplier = req.MinimumSupplier ?? 1,
                req.ShippingAddress,
                req.Purpose,
                req.TermsAndConditions,
                req.AcceptanceCriteria,
                Office = !string.IsNullOrWhiteSpace(req.Office) ? req.Office : "MGM Head Office",
                ItemType = !string.IsNullOrWhiteSpace(req.ItemType) ? req.ItemType : "Inventory Item",
                ApprovalWorkflowId = workflowId,
                TotalApprovalSteps = totalSteps,
                CurrentApproverRole = firstApproverRole,
                CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
            }, tx);

            if (req.Items != null && req.Items.Any())
            {
                var insertItemSql = @"
                    INSERT INTO ""rfqitems"" (""Id"", ""RfqId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""Uom"", ""Brand"", ""Specification"", ""Description"")
                    VALUES (gen_random_uuid(), @RfqId, @ProductId, @ProductVariantId, @Quantity, @Uom, @Brand, @Specification, @Description);";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        RfqId = newId,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        Uom = !string.IsNullOrWhiteSpace(item.Uom) ? item.Uom : "PCS",
                        item.Brand,
                        item.Specification,
                        item.Description
                    }, tx);
                }
            }

            if (req.SupplierIds != null && req.SupplierIds.Any())
            {
                var insertSuppSql = @"INSERT INTO ""rfqsuppliers"" (""Id"", ""RfqId"", ""SupplierId"") VALUES (gen_random_uuid(), @RfqId, @SupplierId);";
                foreach (var suppId in req.SupplierIds)
                {
                    await conn.ExecuteAsync(insertSuppSql, new { RfqId = newId, SupplierId = suppId }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newId, $"RFQ {rfqCode} created successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create RFQ: {ex.Message}"));
        }
    }

    [HttpPut("rfqs/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> UpdateRfq(Guid id, [FromBody] CreateRfqRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            var updateSql = @"
                UPDATE ""requestforquotations""
                SET ""RequisitionId"" = @RequisitionId,
                    ""RfqType"" = @RfqType,
                    ""ExpectedDate"" = @ExpectedDate,
                    ""TenderOpenDateTime"" = @TenderOpenDateTime,
                    ""SubmissionDateTime"" = @SubmissionDateTime,
                    ""Urgency"" = @Urgency,
                    ""Currency"" = @Currency,
                    ""MinimumSupplier"" = @MinimumSupplier,
                    ""ShippingAddress"" = @ShippingAddress,
                    ""Purpose"" = @Purpose,
                    ""TermsAndConditions"" = @TermsAndConditions,
                    ""AcceptanceCriteria"" = @AcceptanceCriteria,
                    ""Office"" = @Office,
                    ""ItemType"" = @ItemType,
                    ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";

            await conn.ExecuteAsync(updateSql, new
            {
                Id = id,
                TenantId = targetTenantId,
                req.RequisitionId,
                RfqType = !string.IsNullOrWhiteSpace(req.RfqType) ? req.RfqType : "Open Method",
                req.ExpectedDate,
                req.TenderOpenDateTime,
                req.SubmissionDateTime,
                Urgency = !string.IsNullOrWhiteSpace(req.Urgency) ? req.Urgency : "Medium",
                Currency = !string.IsNullOrWhiteSpace(req.Currency) ? req.Currency : "BDT",
                MinimumSupplier = req.MinimumSupplier ?? 1,
                req.ShippingAddress,
                req.Purpose,
                req.TermsAndConditions,
                req.AcceptanceCriteria,
                Office = !string.IsNullOrWhiteSpace(req.Office) ? req.Office : "MGM Head Office",
                ItemType = !string.IsNullOrWhiteSpace(req.ItemType) ? req.ItemType : "Inventory Item"
            }, tx);

            if (req.Items != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""rfqitems"" WHERE ""RfqId"" = @RfqId;", new { RfqId = id }, tx);
                var insertItemSql = @"
                    INSERT INTO ""rfqitems"" (""Id"", ""RfqId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""Uom"", ""Brand"", ""Specification"", ""Description"")
                    VALUES (gen_random_uuid(), @RfqId, @ProductId, @ProductVariantId, @Quantity, @Uom, @Brand, @Specification, @Description);";
                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        RfqId = id,
                        item.ProductId,
                        item.ProductVariantId,
                        item.Quantity,
                        Uom = !string.IsNullOrWhiteSpace(item.Uom) ? item.Uom : "PCS",
                        item.Brand,
                        item.Specification,
                        item.Description
                    }, tx);
                }
            }

            if (req.SupplierIds != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""rfqsuppliers"" WHERE ""RfqId"" = @RfqId;", new { RfqId = id }, tx);
                var insertSuppSql = @"INSERT INTO ""rfqsuppliers"" (""Id"", ""RfqId"", ""SupplierId"") VALUES (gen_random_uuid(), @RfqId, @SupplierId);";
                foreach (var suppId in req.SupplierIds)
                {
                    await conn.ExecuteAsync(insertSuppSql, new { RfqId = id, SupplierId = suppId }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "RFQ updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to update RFQ: {ex.Message}"));
        }
    }

    [HttpDelete("rfqs/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteRfq(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""requestforquotations"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("RFQ not found."));
        return Ok(ApiResponse<bool>.Ok(true, "RFQ deleted successfully."));
    }

    [HttpPost("rfqs/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager")]
    public async Task<IActionResult> ApproveRfq(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var rfq = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT ""Id"", ""RfqCode"", ""Status"", ""ApprovalWorkflowId"",
                   COALESCE(""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                   COALESCE(""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                   ""CurrentApproverRole""
            FROM ""requestforquotations""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { Id = id, TenantId = targetTenantId });

        if (rfq == null) return NotFound(ApiResponse<bool>.Fail("RFQ not found."));

        int currentStep = (int)rfq.CurrentApprovalStep;
        int totalSteps = (int)rfq.TotalApprovalSteps;
        Guid? workflowId = rfq.ApprovalWorkflowId;
        string? requiredRole = rfq.CurrentApproverRole;
        string prevStatus = (string?)rfq.Status ?? "Pending";

        var userRoles = User.Claims
            .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .ToList();
        bool isAdmin = userRoles.Any(r => r.Equals("Admin", StringComparison.OrdinalIgnoreCase) || r.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase));
        if (!isAdmin && !string.IsNullOrWhiteSpace(requiredRole) && !userRoles.Any(r => r.Equals(requiredRole, StringComparison.OrdinalIgnoreCase)))
        {
            return BadRequest(ApiResponse<bool>.Fail($"Step {currentStep}/{totalSteps} requires approval from role: {requiredRole}."));
        }

        string newStatus;
        int nextStep = currentStep;
        string? nextRole = null;
        string message;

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
                    new { WorkflowId = workflowId.Value, TenantId = targetTenantId, StepNumber = nextStep });
            }
            nextRole ??= nextStep == totalSteps ? "PurchaseManager" : "Admin";
            newStatus = "UnderReview";
            message = $"Step {currentStep}/{totalSteps} approved. Forwarded to {nextRole}.";
        }
        else
        {
            newStatus = "Approved";
            nextRole = null;
            message = totalSteps > 1
                ? $"Final step ({currentStep}/{totalSteps}) approved. RFQ tender is now Approved & Released."
                : "RFQ approved.";
        }

        await conn.ExecuteAsync(@"
            UPDATE ""requestforquotations""
            SET ""Status"" = @NewStatus,
                ""CurrentApprovalStep"" = @NextStep,
                ""CurrentApproverRole"" = @NextRole,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new { NewStatus = newStatus, NextStep = nextStep, NextRole = nextRole, Id = id, TenantId = targetTenantId });

        var actorName = User.Identity?.Name ?? "Approver";
        await conn.ExecuteAsync(@"
            INSERT INTO ""documentapprovals"" (
                ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                ""PreviousStatus"", ""NewStatus""
            ) VALUES (
                gen_random_uuid(), @TenantId, 'RequestForQuotation', @DocumentId, @DocumentNumber,
                @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                @PreviousStatus, @NewStatus
            )",
            new
            {
                TenantId = targetTenantId,
                DocumentId = id,
                DocumentNumber = (string?)rfq.RfqCode ?? id.ToString()[..8],
                Action = newStatus == "Approved" ? "Approve" : "StepApproved",
                ActionBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                ActionByName = actorName,
                Comments = message,
                PreviousStatus = prevStatus,
                NewStatus = newStatus
            });

        return Ok(ApiResponse<bool>.Ok(true, message));
    }

    [HttpPost("rfqs/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager")]
    public async Task<IActionResult> RejectRfq(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""requestforquotations"" SET ""Status"" = 'Rejected', ""RejectionReason"" = @Reason, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "RFQ rejected."));
    }

    [HttpPost("rfqs/{id:guid}/close")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CloseRfq(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        var sql = @"UPDATE ""requestforquotations"" SET ""Status"" = 'Closed', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "RFQ closed."));
    }

    // =========================================================================
    // ADVANCE COMPARATIVE STATEMENT (ACS) & COMPARISONS - 100% REPLICATED
    // =========================================================================

    [HttpGet("advance-comparative-statement")]
    public async Task<IActionResult> GetAdvanceComparativeStatements(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] string? office,
        [FromQuery] string? rfqStatus,
        [FromQuery] string? csStatus,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                r.""Id"" AS ""RfqId"",
                r.""RfqCode"",
                COALESCE(r.""Office"", 'MGM Head Office') AS ""Office"",
                r.""RfqDate"",
                COALESCE(r.""ExpectedDate"", r.""RfqDate"" + INTERVAL '10 days') AS ""ExpectedReceiveDate"",
                COALESCE(r.""Status"", 'Pending') AS ""RfqStatus"",
                COALESCE(cs.""Status"", 'Pending Review') AS ""CsStatus"",
                COALESCE(cs.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(cs.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                cs.""CurrentApproverRole"",
                cs.""ReviewComment"",
                (SELECT COUNT(*) FROM ""supplierquotations"" sq WHERE sq.""RfqId"" = r.""Id"" AND sq.""IsDeleted"" = FALSE) AS ""QuotationsCount"",
                COALESCE(
                    NULLIF((SELECT COUNT(*) FROM ""rfqitems"" ri WHERE ri.""RfqId"" = r.""Id""), 0),
                    (SELECT COUNT(*) FROM ""purchaserequisitionlines"" pri WHERE pri.""PurchaseRequisitionId"" = r.""RequisitionId""),
                    0
                ) AS ""ItemsCount"",
                COALESCE(CONCAT(u.""FirstName"", ' ', u.""LastName""), 'Enterprise Admin') AS ""RequestedBy""
            FROM ""requestforquotations"" r
            LEFT JOIN ""comparativestatements"" cs ON cs.""RfqId"" = r.""Id""
            LEFT JOIN ""users"" u ON r.""CreatedBy"" = u.""Id""
            WHERE r.""TenantId"" = @TenantId
              AND r.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR r.""RfqCode"" ILIKE CONCAT('%', @Search, '%') OR r.""Office"" ILIKE CONCAT('%', @Search, '%') OR cs.""CsNumber"" ILIKE CONCAT('%', @Search, '%') OR cs.""ReviewComment"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Office IS NULL OR r.""Office"" ILIKE CONCAT('%', @Office, '%'))
              AND ((@RfqStatus IS NULL AND LOWER(COALESCE(r.""Status"", '')) = 'approved') OR (@RfqStatus IS NOT NULL AND LOWER(COALESCE(r.""Status"", '')) = LOWER(@RfqStatus)))
              AND (@CsStatus IS NULL OR LOWER(COALESCE(cs.""Status"", 'Pending Review')) = LOWER(@CsStatus))
              AND (CAST(@FromDate AS TIMESTAMPTZ) IS NULL OR r.""RfqDate"" >= CAST(@FromDate AS TIMESTAMPTZ))
              AND (CAST(@ToDate AS TIMESTAMPTZ) IS NULL OR r.""RfqDate"" <= CAST(@ToDate AS TIMESTAMPTZ))
            ORDER BY r.""RfqDate"" DESC;";

        var list = (await conn.QueryAsync<AdvanceCsListRowDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Office = string.IsNullOrWhiteSpace(office) || office.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : office.Trim(),
            RfqStatus = string.IsNullOrWhiteSpace(rfqStatus) || rfqStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : rfqStatus.Trim(),
            CsStatus = string.IsNullOrWhiteSpace(csStatus) || csStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : csStatus.Trim(),
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        return Ok(ApiResponse<List<AdvanceCsListRowDto>>.Ok(list));
    }

    [HttpGet("advance-comparative-statement/{rfqId:guid}")]
    public async Task<IActionResult> GetAdvanceCsMatrix(Guid rfqId, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var headerSql = @"
            SELECT 
                r.""Id"" AS ""RfqId"",
                cs.""Id"" AS ""CsId"",
                r.""RfqCode"",
                r.""RfqDate"",
                COALESCE(r.""Office"", 'MGM Head Office') AS ""Office"",
                COALESCE(CONCAT(u.""FirstName"", ' ', u.""LastName""), 'Enterprise Admin') AS ""RequestedBy"",
                COALESCE(cs.""Status"", 'Pending') AS ""CsStatus"",
                COALESCE(cs.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(cs.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                cs.""CurrentApproverRole"",
                cs.""RejectionReason"",
                cs.""ReviewComment"",
                COALESCE(r.""Currency"", 'BDT') AS ""Currency"",
                r.""Purpose""
            FROM ""requestforquotations"" r
            LEFT JOIN ""comparativestatements"" cs ON cs.""RfqId"" = r.""Id""
            LEFT JOIN ""users"" u ON r.""CreatedBy"" = u.""Id""
            WHERE r.""Id"" = @RfqId AND r.""TenantId"" = @TenantId AND r.""IsDeleted"" = FALSE;";

        var matrix = await conn.QuerySingleOrDefaultAsync<AdvanceCsMatrixDto>(headerSql, new { RfqId = rfqId, TenantId = targetTenantId });
        if (matrix == null) return NotFound(ApiResponse<AdvanceCsMatrixDto>.Fail("RFQ statement not found."));

        // Get participating suppliers who submitted quotations for this RFQ
        var suppliersSql = @"
            SELECT 
                sq.""SupplierId"",
                COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName"",
                sq.""Id"" AS ""QuotationId"",
                sq.""QuotationNumber"" AS ""QuotationNo"",
                sq.""QuotationDate"",
                sq.""DeliveryTerms"",
                COALESCE(sq.""LeadTimeDays"", 7) AS ""LeadTimeDays"",
                COALESCE(sq.""GrandTotal"", 0) AS ""TotalAmount""
            FROM ""supplierquotations"" sq
            LEFT JOIN ""businesspartners"" bp ON sq.""SupplierId"" = bp.""Id""
            WHERE sq.""RfqId"" = @RfqId AND sq.""TenantId"" = @TenantId AND sq.""IsDeleted"" = FALSE
            ORDER BY sq.""GrandTotal"" ASC;";

        var suppliers = (await conn.QueryAsync<AdvanceCsSupplierColumnDto>(suppliersSql, new { RfqId = rfqId, TenantId = targetTenantId })).ToList();
        matrix.Suppliers = suppliers;

        // Get RFQ line items (with fallback to linked PR lines)
        var itemsSql = @"
            SELECT 
                ri.""ProductId"",
                COALESCE(p.""Name"", 'Item') AS ""ProductName"",
                COALESCE(p.""Code"", '') AS ""ProductCode"",
                NULL AS ""ImageUrl"",
                COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                COALESCE(ri.""Uom"", 'PCS') AS ""Uom"",
                ri.""Quantity"",
                ri.""Description""
            FROM ""rfqitems"" ri
            LEFT JOIN ""products"" p ON ri.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON ri.""ProductVariantId"" = pv.""Id""
            WHERE ri.""RfqId"" = @RfqId;";

        var items = (await conn.QueryAsync<AdvanceCsMatrixRowDto>(itemsSql, new { RfqId = rfqId })).ToList();
        if (items.Count == 0)
        {
            var prFallbackSql = @"
                SELECT 
                    pri.""ProductId"",
                    COALESCE(p.""Name"", 'Item') AS ""ProductName"",
                    COALESCE(p.""Code"", '') AS ""ProductCode"",
                    NULL AS ""ImageUrl"",
                    COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                    COALESCE(u.""Symbol"", 'pcs') AS ""Uom"",
                    pri.""Quantity"",
                    COALESCE(pri.""Notes"", p.""Name"", '') AS ""Description""
                FROM ""requestforquotations"" r
                JOIN ""purchaserequisitionlines"" pri ON pri.""PurchaseRequisitionId"" = r.""RequisitionId""
                LEFT JOIN ""products"" p ON pri.""ProductId"" = p.""Id""
                LEFT JOIN ""productvariants"" pv ON pri.""ProductVariantId"" = pv.""Id""
                LEFT JOIN ""units"" u ON u.""Id"" = COALESCE(pri.""UnitId"", p.""UnitId"") AND u.""IsDeleted"" = FALSE
                WHERE r.""Id"" = @RfqId AND r.""RequisitionId"" IS NOT NULL;";
            items = (await conn.QueryAsync<AdvanceCsMatrixRowDto>(prFallbackSql, new { RfqId = rfqId })).ToList();
        }

        // Get all quotation line bids for this RFQ
        var bidsSql = @"
            SELECT 
                sq.""SupplierId"",
                COALESCE(bp.""Name"", 'Supplier') AS ""SupplierName"",
                sq.""Id"" AS ""QuotationId"",
                sqi.""Id"" AS ""QuotationItemId"",
                sqi.""ProductId"",
                sqi.""UnitPrice"",
                COALESCE(sqi.""DiscountRate"", 0) AS ""DiscountRate"",
                COALESCE(sqi.""DiscountAmount"", 0) AS ""DiscountAmount"",
                COALESCE(sqi.""IsDiscountFixedTk"", FALSE) AS ""IsDiscountFixedTk"",
                COALESCE(sqi.""TaxRate"", 0) AS ""TaxRate"",
                COALESCE(sqi.""TaxAmount"", 0) AS ""TaxAmount"",
                sqi.""TotalPrice"",
                COALESCE(sqi.""NegotiatedRate"", sqi.""UnitPrice"") AS ""NegotiatedRate"",
                COALESCE(sqi.""NegotiatedTotal"", sqi.""TotalPrice"") AS ""NegotiatedTotal"",
                COALESCE(sqi.""IsAwarded"", FALSE) AS ""IsAwarded"",
                sq.""DeliveryTerms"",
                COALESCE(sq.""LeadTimeDays"", 7) AS ""LeadTimeDays""
            FROM ""supplierquotationitems"" sqi
            JOIN ""supplierquotations"" sq ON sqi.""QuotationId"" = sq.""Id""
            LEFT JOIN ""businesspartners"" bp ON sq.""SupplierId"" = bp.""Id""
            WHERE sq.""RfqId"" = @RfqId AND sq.""TenantId"" = @TenantId AND sq.""IsDeleted"" = FALSE;";

        var bids = (await conn.QueryAsync<AdvanceCsBidRawDto>(bidsSql, new { RfqId = rfqId, TenantId = targetTenantId })).ToList();

        // Map bids into rows and calculate lowest price flag
        foreach (var row in items)
        {
            var rowBids = bids.Where(b => b.ProductId == row.ProductId).ToList();
            decimal minPrice = rowBids.Any() ? rowBids.Min(b => b.UnitPrice) : 0;

            row.Bids = rowBids.Select(b => new AdvanceCsBidDto
            {
                SupplierId = b.SupplierId,
                SupplierName = b.SupplierName,
                QuotationId = b.QuotationId,
                QuotationItemId = b.QuotationItemId,
                UnitPrice = b.UnitPrice,
                DiscountRate = b.DiscountRate,
                DiscountAmount = b.DiscountAmount,
                IsDiscountFixedTk = b.IsDiscountFixedTk,
                TaxRate = b.TaxRate,
                TaxAmount = b.TaxAmount,
                TotalPrice = b.TotalPrice,
                NegotiatedRate = b.NegotiatedRate,
                NegotiatedTotal = b.NegotiatedTotal,
                IsAwarded = b.IsAwarded,
                IsLowestPrice = minPrice > 0 && b.UnitPrice == minPrice,
                DeliveryTerms = b.DeliveryTerms,
                LeadTimeDays = b.LeadTimeDays
            }).ToList();
        }

        matrix.Items = items;
        return Ok(ApiResponse<AdvanceCsMatrixDto>.Ok(matrix));
    }

    [HttpPost("advance-comparative-statement/save")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> SaveAdvanceCs([FromBody] SaveAdvanceCsRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            if (req.Items != null)
            {
                var updateItemSql = @"
                    UPDATE ""supplierquotationitems""
                    SET ""NegotiatedRate"" = @NegotiatedRate,
                        ""NegotiatedTotal"" = @NegotiatedTotal,
                        ""IsAwarded"" = @IsAwarded
                    WHERE ""Id"" = @QuotationItemId;";

                foreach (var item in req.Items)
                {
                    await conn.ExecuteAsync(updateItemSql, new
                    {
                        item.QuotationItemId,
                        item.NegotiatedRate,
                        item.NegotiatedTotal,
                        item.IsAwarded
                    }, tx);
                }
            }

            decimal awardedTotal = req.Items?.Where(i => i.IsAwarded).Sum(i => i.NegotiatedTotal) ?? 0m;
            var matchedWf = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT ""Id""
                FROM ""approvalworkflows""
                WHERE ""TenantId"" = @TenantId
                  AND ""IsActive"" = TRUE
                  AND LOWER(""TransactionType"") IN ('comparativestatement', 'cs', 'acs')
                  AND @Amount >= COALESCE(""MinAmount"", 0)
                  AND @Amount <= COALESCE(""MaxAmount"", 999999999)
                ORDER BY COALESCE(""MinAmount"", 0) DESC, ""CreatedAt"" DESC
                LIMIT 1;", new { TenantId = targetTenantId, Amount = awardedTotal }, tx);

            Guid? workflowId = matchedWf?.Id;
            int totalSteps = 1;
            string? firstApproverRole = "PurchaseManager";
            if (workflowId.HasValue)
            {
                var wfSteps = (await conn.QueryAsync<dynamic>(@"
                    SELECT ""StepNumber"", ""ApproverRole""
                    FROM ""approvalworkflowsteps""
                    WHERE ""WorkflowId"" = @WorkflowId AND ""TenantId"" = @TenantId
                    ORDER BY ""StepNumber"" ASC;", new { WorkflowId = workflowId.Value, TenantId = targetTenantId }, tx)).ToList();
                if (wfSteps.Count > 0)
                {
                    totalSteps = wfSteps.Count;
                    firstApproverRole = (string?)wfSteps[0].ApproverRole ?? "PurchaseManager";
                }
            }

            await conn.ExecuteAsync(@"
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""EvaluationScore"" NUMERIC(5, 2);
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""ApprovalReference"" VARCHAR(100);", transaction: tx);

            // Check if comparative statement already exists for this RFQ
            var existingCsId = await conn.QuerySingleOrDefaultAsync<Guid?>(
                @"SELECT ""Id"" FROM ""comparativestatements"" WHERE ""RfqId"" = @RfqId;",
                new { req.RfqId }, tx);

            if (existingCsId.HasValue)
            {
                await conn.ExecuteAsync(@"
                    UPDATE ""comparativestatements""
                    SET ""Status"" = 'Pending',
                        ""ReviewComment"" = @ReviewComment,
                        ""EvaluationScore"" = @EvaluationScore,
                        ""ApprovalReference"" = @ApprovalReference,
                        ""ApprovalWorkflowId"" = @ApprovalWorkflowId,
                        ""CurrentApprovalStep"" = 1,
                        ""TotalApprovalSteps"" = @TotalApprovalSteps,
                        ""CurrentApproverRole"" = @CurrentApproverRole,
                        ""RejectionReason"" = NULL
                    WHERE ""Id"" = @Id;",
                    new
                    {
                        Id = existingCsId.Value,
                        req.ReviewComment,
                        req.EvaluationScore,
                        req.ApprovalReference,
                        ApprovalWorkflowId = workflowId,
                        TotalApprovalSteps = totalSteps,
                        CurrentApproverRole = firstApproverRole
                    }, tx);
            }
            else
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""comparativestatements"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""RfqId"", ""CsNumber"", ""Status"", ""ReviewComment"",
                        ""EvaluationScore"", ""ApprovalReference"",
                        ""ApprovalWorkflowId"", ""CurrentApprovalStep"", ""TotalApprovalSteps"", ""CurrentApproverRole"",
                        ""CreatedAt""
                    ) VALUES (
                        gen_random_uuid(), @TenantId, @CompanyId, @RfqId, @CsNumber, 'Pending', @ReviewComment,
                        @EvaluationScore, @ApprovalReference,
                        @ApprovalWorkflowId, 1, @TotalApprovalSteps, @CurrentApproverRole,
                        CURRENT_TIMESTAMP
                    );", new
                {
                    TenantId = targetTenantId,
                    CompanyId = targetCompanyId,
                    req.RfqId,
                    CsNumber = $"CS-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(100, 999)}",
                    req.ReviewComment,
                    req.EvaluationScore,
                    req.ApprovalReference,
                    ApprovalWorkflowId = workflowId,
                    TotalApprovalSteps = totalSteps,
                    CurrentApproverRole = firstApproverRole
                }, tx);
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Advance Comparative Statement updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to save CS: {ex.Message}"));
        }
    }

    [HttpPost("advance-comparative-statement/create-po")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreatePoFromCs([FromBody] CreatePoFromCsRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = Guid.Parse("22222222-2222-2222-2222-222222222222");
        var targetWarehouseId = Guid.Parse("99999999-9999-9999-9999-999999999991");

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            // Find awarded items for this supplier under this RFQ
            var awardedItemsSql = @"
                SELECT 
                    sqi.""ProductId"",
                    sqi.""ProductVariantId"",
                    sqi.""Quantity"",
                    COALESCE(NULLIF(sqi.""NegotiatedRate"", 0), sqi.""UnitPrice"") AS ""UnitCost"",
                    sqi.""DiscountRate"",
                    sqi.""DiscountAmount"",
                    sqi.""TaxRate"",
                    sqi.""TaxAmount"",
                    COALESCE(NULLIF(sqi.""NegotiatedTotal"", 0), sqi.""TotalPrice"") AS ""Total"",
                    sqi.""UnitId"",
                    sq.""QuotationNumber"",
                    sq.""Id"" AS ""QuotationId"",
                    sq.""RequisitionId""
                FROM ""supplierquotationitems"" sqi
                JOIN ""supplierquotations"" sq ON sqi.""QuotationId"" = sq.""Id""
                WHERE sq.""RfqId"" = @RfqId
                  AND sq.""SupplierId"" = @SupplierId
                  AND sqi.""IsAwarded"" = TRUE;";

            var awardedItems = (await conn.QueryAsync<dynamic>(awardedItemsSql, new { req.RfqId, req.SupplierId }, tx)).ToList();
            if (!awardedItems.Any())
            {
                return BadRequest(ApiResponse<Guid>.Fail("No awarded items selected for this supplier. Please tick at least one item row."));
            }

            var poNumber = $"PO-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var poId = Guid.NewGuid();

            decimal subTotal = awardedItems.Sum(i => (decimal)i.Total);
            decimal totalDiscount = awardedItems.Sum(i => (decimal)i.DiscountAmount);
            decimal totalTax = awardedItems.Sum(i => (decimal)i.TaxAmount);
            decimal grandTotal = subTotal;
            Guid? requisitionId = awardedItems.First().RequisitionId;

            var matchedWf = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT ""Id""
                FROM ""approvalworkflows""
                WHERE ""TenantId"" = @TenantId
                  AND ""IsActive"" = TRUE
                  AND LOWER(""TransactionType"") IN ('purchaseorder', 'purchase_order', 'po')
                  AND @Amount >= COALESCE(""MinAmount"", 0)
                  AND @Amount <= COALESCE(""MaxAmount"", 999999999)
                ORDER BY COALESCE(""MinAmount"", 0) DESC, ""CreatedAt"" DESC
                LIMIT 1;", new { TenantId = targetTenantId, Amount = grandTotal }, tx);

            Guid? workflowId = matchedWf?.Id;
            int totalSteps = 1;
            string? firstApproverRole = "PurchaseManager";
            if (workflowId.HasValue)
            {
                var wfSteps = (await conn.QueryAsync<dynamic>(@"
                    SELECT ""StepNumber"", ""ApproverRole""
                    FROM ""approvalworkflowsteps""
                    WHERE ""WorkflowId"" = @WorkflowId AND ""TenantId"" = @TenantId
                    ORDER BY ""StepNumber"" ASC;", new { WorkflowId = workflowId.Value, TenantId = targetTenantId }, tx)).ToList();
                if (wfSteps.Count > 0)
                {
                    totalSteps = wfSteps.Count;
                    firstApproverRole = (string?)wfSteps[0].ApproverRole ?? "PurchaseManager";
                }
            }

            Guid? csId = await conn.QueryFirstOrDefaultAsync<Guid?>(@"
                SELECT ""Id"" FROM ""comparativestatements""
                WHERE ""RfqId"" = @RfqId AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
                ORDER BY ""CreatedAt"" DESC LIMIT 1;",
                new { req.RfqId, TenantId = targetTenantId }, tx);

            var insertPoSql = @"
                INSERT INTO ""purchaseorders"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SupplierId"", ""PoNumber"",
                    ""OrderDate"", ""ExpectedDeliveryDate"", ""RequisitionId"", ""RfqId"", ""CsId"",
                    ""SubTotal"", ""DiscountAmount"", ""TaxAmount"", ""ShippingCost"", ""TotalAmount"",
                    ""Status"", ""ApprovalWorkflowId"", ""CurrentApprovalStep"", ""TotalApprovalSteps"", ""CurrentApproverRole"",
                    ""Notes"", ""CreatedBy"", ""CreatedAt""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @SupplierId, @PoNumber,
                    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '7 days', @RequisitionId, @RfqId, @CsId,
                    @SubTotal, @DiscountAmount, @TaxAmount, 0, @TotalAmount,
                    'pending', @ApprovalWorkflowId, 1, @TotalApprovalSteps, @CurrentApproverRole,
                    @Notes, @CreatedBy, CURRENT_TIMESTAMP
                );";

            await conn.ExecuteAsync(insertPoSql, new
            {
                Id = poId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                BranchId = targetBranchId,
                req.SupplierId,
                PoNumber = poNumber,
                RequisitionId = requisitionId,
                req.RfqId,
                CsId = csId,
                SubTotal = subTotal,
                DiscountAmount = totalDiscount,
                TaxAmount = totalTax,
                TotalAmount = grandTotal,
                ApprovalWorkflowId = workflowId,
                TotalApprovalSteps = totalSteps,
                CurrentApproverRole = firstApproverRole,
                Notes = $"Purchase Order generated from Advance Comparative Statement. Ref Quotation: {awardedItems.First().QuotationNumber}",
                CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
            }, tx);

            var insertLineSql = @"
                INSERT INTO ""purchaseorderlines"" (
                    ""Id"", ""PurchaseOrderId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"",
                    ""TotalLineAmount"", ""ReceivedQuantity"", ""UnitId"", ""DiscountAmount"", ""TaxAmount"", ""TaxPercent""
                ) VALUES (
                    gen_random_uuid(), @PurchaseOrderId, @ProductId, @ProductVariantId, @Quantity, @UnitCost,
                    @Total, 0, @UnitId, @DiscountAmount, @TaxAmount, @TaxRate
                );";

            foreach (var item in awardedItems)
            {
                await conn.ExecuteAsync(insertLineSql, new
                {
                    PurchaseOrderId = poId,
                    item.ProductId,
                    item.ProductVariantId,
                    item.Quantity,
                    item.UnitCost,
                    item.Total,
                    item.UnitId,
                    DiscountAmount = (decimal)item.DiscountAmount,
                    TaxAmount = (decimal)item.TaxAmount,
                    TaxRate = (decimal)item.TaxRate
                }, tx);
            }

            // Mark quotation as Awarded
            Guid qId = awardedItems.First().QuotationId;
            await conn.ExecuteAsync(@"UPDATE ""supplierquotations"" SET ""Status"" = 'Awarded', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @QuotationId;", new { QuotationId = qId }, tx);

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(poId, $"Purchase Order {poNumber} successfully generated for selected items!"));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create Purchase Order: {ex.Message}"));
        }
    }

    [HttpDelete("advance-comparative-statement/{rfqId:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteComparativeStatement(Guid rfqId, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"
            DELETE FROM ""comparativestatements""
            WHERE ""RfqId"" = @RfqId AND ""TenantId"" = @TenantId;",
            new { RfqId = rfqId, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Comparative statement not found for this RFQ."));
        return Ok(ApiResponse<bool>.Ok(true, "Comparative statement deleted successfully."));
    }

    [HttpGet("comparative-statements")]
    public async Task<IActionResult> GetComparativeStatements(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                cs.""Id"", cs.""TenantId"", cs.""CompanyId"", cs.""RfqId"", cs.""CsNumber"",
                r.""RfqCode"",
                COALESCE(r.""Office"", 'MGM Head Office') AS ""Office"",
                cs.""Status"", cs.""ReviewComment"",
                COALESCE(cs.""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                COALESCE(cs.""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                cs.""CurrentApproverRole"",
                cs.""RejectionReason"",
                COALESCE(CONCAT(u.""FirstName"", ' ', u.""LastName""), 'System Admin') AS ""ApprovedByName"",
                cs.""ApprovedAt"", cs.""CreatedAt"",
                (SELECT COUNT(*) FROM ""supplierquotations"" sq WHERE sq.""RfqId"" = cs.""RfqId"") AS ""SuppliersCount"",
                COALESCE(
                    NULLIF((SELECT COUNT(*) FROM ""rfqitems"" ri WHERE ri.""RfqId"" = cs.""RfqId""), 0),
                    (SELECT COUNT(*) FROM ""purchaserequisitionlines"" pri WHERE pri.""PurchaseRequisitionId"" = r.""RequisitionId""),
                    0
                ) AS ""ItemsCount""
            FROM ""comparativestatements"" cs
            JOIN ""requestforquotations"" r ON cs.""RfqId"" = r.""Id""
            LEFT JOIN ""users"" u ON cs.""ApprovedBy"" = u.""Id""
            WHERE cs.""TenantId"" = @TenantId
              AND (@Search IS NULL OR cs.""CsNumber"" ILIKE CONCAT('%', @Search, '%') OR r.""RfqCode"" ILIKE CONCAT('%', @Search, '%'))
              AND (CAST(@FromDate AS TIMESTAMPTZ) IS NULL OR cs.""CreatedAt"" >= CAST(@FromDate AS TIMESTAMPTZ))
              AND (CAST(@ToDate AS TIMESTAMPTZ) IS NULL OR cs.""CreatedAt"" <= CAST(@ToDate AS TIMESTAMPTZ))
            ORDER BY cs.""CreatedAt"" DESC;";

        var list = (await conn.QueryAsync<ComparativeStatementListDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();

        return Ok(ApiResponse<List<ComparativeStatementListDto>>.Ok(list));
    }

    [HttpPost("comparative-statements/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager,FinanceDirector")]
    public async Task<IActionResult> ApproveComparativeStatement(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var cs = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT ""Id"", ""CsNumber"", ""Status"", ""ApprovalWorkflowId"",
                   COALESCE(""CurrentApprovalStep"", 1) AS ""CurrentApprovalStep"",
                   COALESCE(""TotalApprovalSteps"", 1) AS ""TotalApprovalSteps"",
                   ""CurrentApproverRole""
            FROM ""comparativestatements""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new { Id = id, TenantId = targetTenantId });

        if (cs == null) return NotFound(ApiResponse<bool>.Fail("Comparative statement not found."));

        int currentStep = (int)cs.CurrentApprovalStep;
        int totalSteps = (int)cs.TotalApprovalSteps;
        Guid? workflowId = cs.ApprovalWorkflowId;
        string? requiredRole = cs.CurrentApproverRole;
        string prevStatus = (string?)cs.Status ?? "Pending";

        var userRoles = User.Claims
            .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .ToList();
        bool isAdmin = userRoles.Any(r => r.Equals("Admin", StringComparison.OrdinalIgnoreCase) || r.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase));
        if (!isAdmin && !string.IsNullOrWhiteSpace(requiredRole) && !userRoles.Any(r => r.Equals(requiredRole, StringComparison.OrdinalIgnoreCase)))
        {
            return BadRequest(ApiResponse<bool>.Fail($"Step {currentStep}/{totalSteps} requires approval from role: {requiredRole}."));
        }

        string newStatus;
        int nextStep = currentStep;
        string? nextRole = null;
        string message;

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
                    new { WorkflowId = workflowId.Value, TenantId = targetTenantId, StepNumber = nextStep });
            }
            nextRole ??= nextStep == totalSteps ? "Admin" : "PurchaseManager";
            newStatus = "UnderReview";
            message = $"Step {currentStep}/{totalSteps} approved. Forwarded to {nextRole}.";
        }
        else
        {
            newStatus = "Approved";
            nextRole = null;
            message = totalSteps > 1
                ? $"Final step ({currentStep}/{totalSteps}) approved. Comparative Statement is now Approved."
                : "Comparative Statement approved.";
        }

        await conn.ExecuteAsync(@"
            UPDATE ""comparativestatements""
            SET ""Status"" = @NewStatus,
                ""CurrentApprovalStep"" = @NextStep,
                ""CurrentApproverRole"" = @NextRole,
                ""ApprovedBy"" = CASE WHEN @NewStatus = 'Approved' THEN @ActorId ELSE ""ApprovedBy"" END,
                ""ApprovedAt"" = CASE WHEN @NewStatus = 'Approved' THEN CURRENT_TIMESTAMP ELSE ""ApprovedAt"" END
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new
            {
                NewStatus = newStatus,
                NextStep = nextStep,
                NextRole = nextRole,
                ActorId = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                Id = id,
                TenantId = targetTenantId
            });

        var actorName = User.Identity?.Name ?? "Approver";
        await conn.ExecuteAsync(@"
            INSERT INTO ""documentapprovals"" (
                ""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"",
                ""Action"", ""ActionBy"", ""ActionByName"", ""ActionAt"", ""Comments"",
                ""PreviousStatus"", ""NewStatus""
            ) VALUES (
                gen_random_uuid(), @TenantId, 'ComparativeStatement', @DocumentId, @DocumentNumber,
                @Action, @ActionBy, @ActionByName, CURRENT_TIMESTAMP, @Comments,
                @PreviousStatus, @NewStatus
            )",
            new
            {
                TenantId = targetTenantId,
                DocumentId = id,
                DocumentNumber = (string?)cs.CsNumber ?? id.ToString()[..8],
                Action = newStatus == "Approved" ? "Approve" : "StepApproved",
                ActionBy = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                ActionByName = actorName,
                Comments = message,
                PreviousStatus = prevStatus,
                NewStatus = newStatus
            });

        return Ok(ApiResponse<bool>.Ok(true, message));
    }

    [HttpPost("comparative-statements/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,DepartmentManager,ProcurementOfficer,FinanceManager,FinanceDirector")]
    public async Task<IActionResult> RejectComparativeStatement(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"
            UPDATE ""comparativestatements""
            SET ""Status"" = 'Rejected', ""RejectionReason"" = @Reason
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId",
            new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Comparative statement rejected."));
    }

    // =========================================================================
    // GOODS RECEIVED NOTES (GRN) & RECEIVING MANAGEMENT (PHASE 8)
    // =========================================================================

    [HttpGet("grn")]
    public async Task<IActionResult> GetGrn(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? inspectionStatus,
        [FromQuery] Guid? supplierId,
        [FromQuery] Guid? warehouseId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                grn.""Id"",
                grn.""TenantId"",
                grn.""CompanyId"",
                grn.""BranchId"",
                grn.""WarehouseId"",
                COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                grn.""SupplierId"",
                COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                grn.""PurchaseOrderId"",
                COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                grn.""GrnNumber"",
                grn.""ChallanNumber"",
                grn.""SupplierInvoiceNo"",
                grn.""ReceivedDate"",
                grn.""ReceivedBy"",
                grn.""ReceivedByName"",
                grn.""TotalReceivedQty"",
                grn.""TotalAcceptedQty"",
                grn.""TotalRejectedQty"",
                grn.""InspectionStatus"",
                grn.""Status"",
                COALESCE(grn.""SubTotal"", 0) AS ""SubTotal"",
                COALESCE(grn.""DiscountType"", 'percentage') AS ""DiscountType"",
                COALESCE(grn.""DiscountValue"", 0) AS ""DiscountValue"",
                COALESCE(grn.""TotalDiscount"", 0) AS ""TotalDiscount"",
                COALESCE(grn.""TotalTax"", 0) AS ""TotalTax"",
                COALESCE(grn.""ShippingCost"", 0) AS ""ShippingCost"",
                COALESCE(grn.""GrandTotal"", 0) AS ""GrandTotal"",
                COALESCE(grn.""PaidAmount"", 0) AS ""PaidAmount"",
                COALESCE(grn.""DueAmount"", 0) AS ""DueAmount"",
                COALESCE(grn.""PaymentStatus"", 'due') AS ""PaymentStatus"",
                grn.""Notes"",
                grn.""ReceivedDate"" AS ""CreatedAt""
            FROM ""goodsreceivednotes"" grn
            LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON grn.""WarehouseId"" = w.""Id""
            LEFT JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
            WHERE grn.""TenantId"" = @TenantId
              AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE
              AND (@Search IS NULL OR grn.""GrnNumber"" ILIKE CONCAT('%', @Search, '%') OR COALESCE(po.""PoNumber"", '') ILIKE CONCAT('%', @Search, '%') OR COALESCE(bp.""Name"", '') ILIKE CONCAT('%', @Search, '%') OR COALESCE(grn.""ChallanNumber"", '') ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(COALESCE(grn.""Status"", '')) = LOWER(@Status))
              AND (@InspectionStatus IS NULL OR LOWER(COALESCE(grn.""InspectionStatus"", '')) = LOWER(@InspectionStatus))
              AND (@SupplierId::uuid IS NULL OR grn.""SupplierId"" = @SupplierId::uuid)
              AND (@WarehouseId::uuid IS NULL OR grn.""WarehouseId"" = @WarehouseId::uuid)
              AND (@FromDate::date IS NULL OR grn.""ReceivedDate""::date >= @FromDate::date)
              AND (@ToDate::date IS NULL OR grn.""ReceivedDate""::date <= @ToDate::date)
            ORDER BY grn.""ReceivedDate"" DESC";

        var list = (await conn.QueryAsync<GrnListDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            InspectionStatus = string.IsNullOrWhiteSpace(inspectionStatus) || inspectionStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : inspectionStatus.Trim(),
            SupplierId = supplierId,
            WarehouseId = warehouseId,
            FromDate = fromDate,
            ToDate = toDate
        })).ToList();
        return Ok(ApiResponse<List<GrnListDto>>.Ok(list));
    }

    [HttpPut("grn/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager,PurchaseManager")]
    public async Task<IActionResult> UpdateGrn(Guid id, [FromBody] CreateGrnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;", transaction: tx);
            var totalDelivered = req.Lines?.Sum(l => l.DeliveredQuantity) ?? 0;
            var totalAccepted = req.Lines?.Sum(l => l.AcceptedQuantity) ?? 0;
            var totalRejected = req.Lines?.Sum(l => l.RejectedQuantity) ?? 0;
            decimal subTotal = req.SubTotal ?? (req.Lines?.Sum(l => l.LineTotal ?? (l.AcceptedQuantity * l.UnitCost)) ?? 0);
            decimal totalDiscount = req.TotalDiscount ?? 0;
            decimal totalTax = req.TotalTax ?? 0;
            decimal shippingCost = req.ShippingCost ?? 0;
            decimal grandTotal = req.GrandTotal ?? Math.Max(0, subTotal - totalDiscount + totalTax + shippingCost);
            decimal paidAmount = req.PaidAmount ?? 0;
            decimal dueAmount = Math.Max(0, grandTotal - paidAmount);
            string paymentStatus = paidAmount >= grandTotal && grandTotal > 0 ? "paid" : (paidAmount > 0 ? "partial" : "due");

            var affected = await conn.ExecuteAsync(@"
                UPDATE ""goodsreceivednotes""
                SET ""WarehouseId"" = COALESCE(@WarehouseId, ""WarehouseId""),
                    ""SupplierId"" = COALESCE(@SupplierId, ""SupplierId""),
                    ""ChallanNumber"" = @ChallanNumber,
                    ""SupplierInvoiceNo"" = @SupplierInvoiceNo,
                    ""ReceivedDate"" = COALESCE(@ReceivedDate, ""ReceivedDate""),
                    ""TotalReceivedQty"" = @TotalReceivedQty,
                    ""TotalAcceptedQty"" = @TotalAcceptedQty,
                    ""TotalRejectedQty"" = @TotalRejectedQty,
                    ""InspectionStatus"" = COALESCE(@InspectionStatus, ""InspectionStatus""),
                    ""Status"" = COALESCE(@Status, ""Status""),
                    ""SubTotal"" = @SubTotal,
                    ""DiscountType"" = @DiscountType,
                    ""DiscountValue"" = @DiscountValue,
                    ""TotalDiscount"" = @TotalDiscount,
                    ""TotalTax"" = @TotalTax,
                    ""ShippingCost"" = @ShippingCost,
                    ""GrandTotal"" = @GrandTotal,
                    ""PaidAmount"" = @PaidAmount,
                    ""DueAmount"" = @DueAmount,
                    ""PaymentStatus"" = @PaymentStatus,
                    ""Notes"" = @Notes
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;", new
            {
                Id = id,
                TenantId = targetTenantId,
                req.WarehouseId,
                req.SupplierId,
                req.ChallanNumber,
                req.SupplierInvoiceNo,
                req.ReceivedDate,
                TotalReceivedQty = totalDelivered,
                TotalAcceptedQty = totalAccepted,
                TotalRejectedQty = totalRejected,
                req.InspectionStatus,
                req.Status,
                SubTotal = subTotal,
                DiscountType = req.DiscountType ?? "percentage",
                DiscountValue = req.DiscountValue ?? 0,
                TotalDiscount = totalDiscount,
                TotalTax = totalTax,
                ShippingCost = shippingCost,
                GrandTotal = grandTotal,
                PaidAmount = paidAmount,
                DueAmount = dueAmount,
                PaymentStatus = paymentStatus,
                req.Notes
            }, tx);

            if (affected == 0)
            {
                tx.Rollback();
                return NotFound(ApiResponse<bool>.Fail("Goods Received Note not found."));
            }

            if (req.Lines != null)
            {
                await conn.ExecuteAsync(@"DELETE FROM ""goodsreceivednotelines"" WHERE ""GoodsReceivedNoteId"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
                var receivedDate = req.ReceivedDate ?? DateTime.UtcNow;
                foreach (var line in req.Lines)
                {
                    var serials = (line.SerialNumbers ?? new List<string>()).Select(s => s?.Trim()).Where(s => !string.IsNullOrWhiteSpace(s)).Cast<string>().ToList();
                    DateTime? warrantyStart = line.IsWarranty ? (line.WarrantyStartDate ?? receivedDate.Date) : null;
                    DateTime? warrantyEnd = line.IsWarranty ? (line.WarrantyEndDate ?? (line.WarrantyPeriodMonths > 0 ? warrantyStart!.Value.AddMonths(line.WarrantyPeriodMonths) : null)) : null;
                    string? serialsJson = serials.Count > 0 ? System.Text.Json.JsonSerializer.Serialize(serials) : null;

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""goodsreceivednotelines"" (
                            ""Id"", ""TenantId"", ""GoodsReceivedNoteId"", ""PurchaseOrderItemId"", ""ProductId"",
                            ""ProductVariantId"", ""UnitId"", ""UnitName"",
                            ""OrderedQuantity"", ""DeliveredQuantity"", ""AcceptedQuantity"", ""RejectedQuantity"",
                            ""DamagedQuantity"", ""UnitCost"", ""DiscountType"", ""DiscountValue"", ""TaxType"", ""TaxValue"", ""IsTaxInclusive"", ""LineTotal"",
                            ""BatchNumber"", ""LotNumber"", ""ManufacturingDate"", ""ExpiryDate"",
                            ""IsWarranty"", ""WarrantyPeriodMonths"", ""WarrantyStartDate"", ""WarrantyEndDate"", ""SerialNumbersJson"",
                            ""StorageLocationId"", ""StorageLocation"", ""Remarks""
                        ) VALUES (
                            gen_random_uuid(), @TenantId, @GoodsReceivedNoteId, @PurchaseOrderItemId, @ProductId,
                            @ProductVariantId, @UnitId, @UnitName,
                            @OrderedQuantity, @DeliveredQuantity, @AcceptedQuantity, @RejectedQuantity,
                            @DamagedQuantity, @UnitCost, @DiscountType, @DiscountValue, @TaxType, @TaxValue, @IsTaxInclusive, @LineTotal,
                            @BatchNumber, @LotNumber, @ManufacturingDate, @ExpiryDate,
                            @IsWarranty, @WarrantyPeriodMonths, @WarrantyStartDate, @WarrantyEndDate, @SerialNumbersJson,
                            @StorageLocationId, @StorageLocation, @Remarks
                        );", new
                    {
                        TenantId = targetTenantId,
                        GoodsReceivedNoteId = id,
                        line.PurchaseOrderItemId,
                        line.ProductId,
                        line.ProductVariantId,
                        line.UnitId,
                        line.UnitName,
                        line.OrderedQuantity,
                        line.DeliveredQuantity,
                        line.AcceptedQuantity,
                        line.RejectedQuantity,
                        line.DamagedQuantity,
                        line.UnitCost,
                        DiscountType = line.DiscountType ?? "percentage",
                        DiscountValue = line.DiscountValue ?? 0,
                        TaxType = line.TaxType ?? "percentage",
                        TaxValue = line.TaxValue ?? 0,
                        line.IsTaxInclusive,
                        LineTotal = line.LineTotal ?? (line.AcceptedQuantity * line.UnitCost),
                        line.BatchNumber,
                        line.LotNumber,
                        line.ManufacturingDate,
                        line.ExpiryDate,
                        line.IsWarranty,
                        line.WarrantyPeriodMonths,
                        WarrantyStartDate = warrantyStart,
                        WarrantyEndDate = warrantyEnd,
                        SerialNumbersJson = serialsJson,
                        line.StorageLocationId,
                        line.StorageLocation,
                        line.Remarks
                    }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Goods Received Note updated successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return StatusCode(500, ApiResponse<bool>.Fail($"Failed to update GRN: {ex.Message}"));
        }
    }

    [HttpDelete("grn/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> DeleteGrn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var rows = await conn.ExecuteAsync(@"UPDATE ""goodsreceivednotes"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("GRN not found."));
        return Ok(ApiResponse<bool>.Ok(true, "GRN deleted successfully (soft delete)."));
    }

    [HttpDelete("grn/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteGrn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(@"DELETE FROM ""productserialnumbers"" WHERE ""GoodsReceivedNoteId"" = @Id;", new { Id = id }, tx);
            await conn.ExecuteAsync(@"UPDATE ""purchases"" SET ""GoodsReceivedNoteId"" = NULL WHERE ""GoodsReceivedNoteId"" = @Id;", new { Id = id }, tx);
            await conn.ExecuteAsync(@"UPDATE ""purchasereturns"" SET ""GoodsReceivedNoteId"" = NULL WHERE ""GoodsReceivedNoteId"" = @Id;", new { Id = id }, tx);
            await conn.ExecuteAsync(@"DELETE FROM ""goodsreceivednotelines"" WHERE ""GoodsReceivedNoteId"" = @Id;", new { Id = id }, tx);
            var rows = await conn.ExecuteAsync(@"DELETE FROM ""goodsreceivednotes"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            if (rows == 0) { tx.Rollback(); return NotFound(ApiResponse<bool>.Fail("GRN not found.")); }
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "GRN permanently deleted."));
        }
        catch (Exception ex) { tx.Rollback(); return BadRequest(ApiResponse<bool>.Fail($"Hard delete failed: {ex.Message}")); }
    }

    [HttpPost("grn/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> ApproveGrn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            var rows = await conn.ExecuteAsync(@"UPDATE ""goodsreceivednotes"" SET ""Status"" = 'Approved', ""InspectionStatus"" = 'Passed' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;", new { Id = id, TenantId = targetTenantId }, tx);
            if (rows == 0)
            {
                tx.Rollback();
                return NotFound(ApiResponse<bool>.Fail("GRN not found."));
            }

            var autoBillId = await EnsureAutoPurchaseBillFromGrnAsync(conn, tx, targetTenantId, id);
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, autoBillId.HasValue
                ? "GRN approved and draft/unpaid Purchase Bill auto-generated."
                : "GRN approved successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to approve GRN: {ex.Message}"));
        }
    }

    [HttpGet("grn/export")]
    public async Task<IActionResult> ExportGrn([FromQuery] Guid? tenantId, [FromQuery] string format = "xlsx")
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT grn.""GrnNumber"", grn.""ReceivedDate"", COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                   COALESCE(po.""PoNumber"", '-') AS ""PoNumber"", grn.""TotalReceivedQty"", grn.""TotalAcceptedQty"", grn.""Status""
            FROM ""goodsreceivednotes"" grn
            LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
            LEFT JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
            WHERE grn.""TenantId"" = @TenantId AND grn.""IsDeleted"" = FALSE
            ORDER BY grn.""ReceivedDate"" DESC;", new { TenantId = targetTenantId })).ToList();

        if (format.Equals("xlsx", StringComparison.OrdinalIgnoreCase))
        {
            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("GRN");
            var headers = new[] { "GRN Number", "Received Date", "Supplier", "PO Number", "Received Qty", "Accepted Qty", "Status" };
            for (int c = 0; c < headers.Length; c++)
            {
                var cell = ws.Cell(1, c + 1); cell.Value = headers[c]; cell.Style.Font.Bold = true; cell.Style.Font.FontColor = XLColor.White; cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#4a37b3");
            }
            for (int r = 0; r < rows.Count; r++)
            {
                var row = rows[r];
                ws.Cell(r + 2, 1).Value = Convert.ToString(row.GrnNumber ?? "");
                ws.Cell(r + 2, 2).Value = DateTime.TryParse(Convert.ToString(row.ReceivedDate ?? ""), out DateTime rd) ? rd.ToString("yyyy-MM-dd") : "";
                ws.Cell(r + 2, 3).Value = Convert.ToString(row.SupplierName ?? "");
                ws.Cell(r + 2, 4).Value = Convert.ToString(row.PoNumber ?? "");
                ws.Cell(r + 2, 5).Value = Convert.ToDecimal(row.TotalReceivedQty ?? 0);
                ws.Cell(r + 2, 6).Value = Convert.ToDecimal(row.TotalAcceptedQty ?? 0);
                ws.Cell(r + 2, 7).Value = Convert.ToString(row.Status ?? "");
            }
            ws.Columns().AdjustToContents();
            using var ms = new MemoryStream(); wb.SaveAs(ms);
            return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"grn_{DateTime.UtcNow:yyyyMMdd}.xlsx");
        }
        var sb = new StringBuilder("GRN Number,Received Date,Supplier,PO Number,Received Qty,Accepted Qty,Status\n");
        foreach (var row in rows) sb.AppendLine($"\"{row.GrnNumber}\",\"{row.ReceivedDate}\",\"{row.SupplierName}\",\"{row.PoNumber}\",{row.TotalReceivedQty},{row.TotalAcceptedQty},\"{row.Status}\"");
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"grn_{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("grn/{id:guid}")]
    public async Task<IActionResult> GetGrnById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;");
        const string headerSql = @"
            SELECT 
                grn.""Id"", grn.""TenantId"", grn.""CompanyId"", grn.""BranchId"", grn.""WarehouseId"",
                COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                grn.""SupplierId"", COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                grn.""PurchaseOrderId"", COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                grn.""GrnNumber"", grn.""ChallanNumber"", grn.""SupplierInvoiceNo"", grn.""ReceivedDate"",
                grn.""ReceivedBy"", grn.""ReceivedByName"", grn.""TotalReceivedQty"", grn.""TotalAcceptedQty"",
                grn.""TotalRejectedQty"", grn.""InspectionStatus"", grn.""Status"",
                COALESCE(grn.""SubTotal"", 0) AS ""SubTotal"",
                COALESCE(grn.""DiscountType"", 'percentage') AS ""DiscountType"",
                COALESCE(grn.""DiscountValue"", 0) AS ""DiscountValue"",
                COALESCE(grn.""TotalDiscount"", 0) AS ""TotalDiscount"",
                COALESCE(grn.""TotalTax"", 0) AS ""TotalTax"",
                COALESCE(grn.""ShippingCost"", 0) AS ""ShippingCost"",
                COALESCE(grn.""GrandTotal"", 0) AS ""GrandTotal"",
                COALESCE(grn.""PaidAmount"", 0) AS ""PaidAmount"",
                COALESCE(grn.""DueAmount"", 0) AS ""DueAmount"",
                COALESCE(grn.""PaymentStatus"", 'due') AS ""PaymentStatus"",
                grn.""Notes"", grn.""ReceivedDate"" AS ""CreatedAt""
            FROM ""goodsreceivednotes"" grn
            LEFT JOIN ""businesspartners"" bp ON grn.""SupplierId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON grn.""WarehouseId"" = w.""Id""
            LEFT JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
            WHERE grn.""Id"" = @Id AND grn.""TenantId"" = @TenantId AND COALESCE(grn.""IsDeleted"", FALSE) = FALSE";

        var header = await conn.QueryFirstOrDefaultAsync<GrnDetailsDto>(headerSql, new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<GrnDetailsDto>.Fail("Goods Received Note not found."));

        const string linesSql = @"
            SELECT 
                l.""Id"", l.""TenantId"", l.""GoodsReceivedNoteId"", l.""PurchaseOrderItemId"", l.""ProductId"",
                l.""ProductVariantId"", COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                COALESCE(p.""Name"", '-') AS ""ProductName"",
                COALESCE(p.""SKU"", '-') AS ""Sku"",
                COALESCE(p.""IsSerialProduct"", FALSE) AS ""IsSerialProduct"",
                l.""UnitId"", COALESCE(l.""UnitName"", u.""Name"", 'Pcs') AS ""UnitName"",
                l.""OrderedQuantity"", l.""DeliveredQuantity"", l.""AcceptedQuantity"",
                l.""RejectedQuantity"", l.""DamagedQuantity"", l.""UnitCost"",
                COALESCE(l.""DiscountType"", 'percentage') AS ""DiscountType"",
                COALESCE(l.""DiscountValue"", 0) AS ""DiscountValue"",
                COALESCE(l.""TaxType"", 'percentage') AS ""TaxType"",
                COALESCE(l.""TaxValue"", 0) AS ""TaxValue"",
                COALESCE(l.""IsTaxInclusive"", FALSE) AS ""IsTaxInclusive"",
                COALESCE(l.""LineTotal"", l.""AcceptedQuantity"" * l.""UnitCost"") AS ""LineTotal"",
                l.""BatchNumber"", l.""LotNumber"", l.""ManufacturingDate"", l.""ExpiryDate"",
                COALESCE(l.""IsWarranty"", FALSE) AS ""IsWarranty"",
                COALESCE(l.""WarrantyPeriodMonths"", 0) AS ""WarrantyPeriodMonths"",
                l.""WarrantyStartDate"", l.""WarrantyEndDate"",
                l.""SerialNumbersJson"",
                l.""StorageLocationId"", l.""StorageLocation"", l.""Remarks"", l.""CreatedAt""
            FROM ""goodsreceivednotelines"" l
            LEFT JOIN ""products"" p ON l.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON l.""ProductVariantId"" = pv.""Id""
            LEFT JOIN ""units"" u ON l.""UnitId"" = u.""Id""
            WHERE l.""GoodsReceivedNoteId"" = @Id AND l.""TenantId"" = @TenantId";

        var linesList = (await conn.QueryAsync<GrnLineItemDto>(linesSql, new { Id = id, TenantId = targetTenantId })).ToList();
        foreach (var l in linesList)
        {
            if (!string.IsNullOrWhiteSpace(l.SerialNumbersJson))
            {
                try { l.SerialNumbers = System.Text.Json.JsonSerializer.Deserialize<List<string>>(l.SerialNumbersJson) ?? new(); }
                catch { l.SerialNumbers = new(); }
            }
        }
        header.Lines = linesList;
        return Ok(ApiResponse<GrnDetailsDto>.Ok(header));
    }

    [HttpPost("grn")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager,PurchaseManager")]
    public async Task<IActionResult> CreateGrn([FromBody] CreateGrnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");
        var targetWarehouseId = req.WarehouseId ?? Guid.Parse("99999999-9999-9999-9999-999999999991");
        var userId = Guid.Parse("33333333-3333-3333-3333-333333333333");
        var newGrnId = Guid.NewGuid();

        using var conn = _dbConnectionFactory.CreateConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            await conn.ExecuteAsync(@"ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;", transaction: tx);
            if (req.PurchaseOrderId.HasValue && req.PurchaseOrderId.Value != Guid.Empty)
            {
                var poStatus = await conn.QuerySingleOrDefaultAsync<string?>(@"
                    SELECT ""Status"" FROM ""purchaseorders""
                    WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
                    new { Id = req.PurchaseOrderId.Value, TenantId = targetTenantId }, tx);
                var normPo = (poStatus ?? "").Trim().ToLowerInvariant();
                if (poStatus == null || (normPo != "approved" && normPo != "sent" && normPo != "partial"))
                {
                    tx.Rollback();
                    return BadRequest(ApiResponse<Guid>.Fail($"Only an Approved/Sent/Partial Purchase Order can be received in GRN (current status: {poStatus ?? "Not Found"})."));
                }
            }

            var grnNumber = string.IsNullOrWhiteSpace(req.GrnNumber)
                ? $"GRN-{DateTime.UtcNow:yyyyMM}-{new Random().Next(100, 999)}"
                : req.GrnNumber.Trim();

            var totalDelivered = req.Lines?.Sum(l => l.DeliveredQuantity) ?? 0;
            var totalAccepted = req.Lines?.Sum(l => l.AcceptedQuantity) ?? 0;
            var totalRejected = req.Lines?.Sum(l => l.RejectedQuantity) ?? 0;
            var receivedDate = req.ReceivedDate ?? DateTime.UtcNow;

            decimal subTotal = req.SubTotal ?? (req.Lines?.Sum(l => l.LineTotal ?? (l.AcceptedQuantity * l.UnitCost)) ?? 0);
            decimal totalDiscount = req.TotalDiscount ?? 0;
            decimal totalTax = req.TotalTax ?? 0;
            decimal shippingCost = req.ShippingCost ?? 0;
            decimal grandTotal = req.GrandTotal ?? Math.Max(0, subTotal - totalDiscount + totalTax + shippingCost);
            decimal paidAmount = req.PaidAmount ?? 0;
            decimal dueAmount = Math.Max(0, grandTotal - paidAmount);
            string paymentStatus = paidAmount >= grandTotal && grandTotal > 0 ? "paid" : (paidAmount > 0 ? "partial" : "due");

            string headerStatus = string.IsNullOrWhiteSpace(req.Status) ? "Completed" : req.Status.Trim();

            const string insertHeaderSql = @"
                INSERT INTO ""goodsreceivednotes"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                    ""PurchaseOrderId"", ""GrnNumber"", ""ChallanNumber"", ""SupplierInvoiceNo"",
                    ""ReceivedDate"", ""ReceivedBy"", ""ReceivedByName"", ""TotalReceivedQty"",
                    ""TotalAcceptedQty"", ""TotalRejectedQty"", ""InspectionStatus"", ""Status"",
                    ""SubTotal"", ""DiscountType"", ""DiscountValue"", ""TotalDiscount"", ""TotalTax"",
                    ""ShippingCost"", ""GrandTotal"", ""PaidAmount"", ""DueAmount"", ""PaymentStatus"", ""Notes"", ""IsDeleted""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @WarehouseId, @SupplierId,
                    @PurchaseOrderId, @GrnNumber, @ChallanNumber, @SupplierInvoiceNo,
                    @ReceivedDate, @ReceivedBy, @ReceivedByName, @TotalReceivedQty,
                    @TotalAcceptedQty, @TotalRejectedQty, @InspectionStatus, @Status,
                    @SubTotal, @DiscountType, @DiscountValue, @TotalDiscount, @TotalTax,
                    @ShippingCost, @GrandTotal, @PaidAmount, @DueAmount, @PaymentStatus, @Notes, FALSE
                )";

            await conn.ExecuteAsync(insertHeaderSql, new
            {
                Id = newGrnId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                BranchId = targetBranchId,
                WarehouseId = targetWarehouseId,
                req.SupplierId,
                req.PurchaseOrderId,
                GrnNumber = grnNumber,
                req.ChallanNumber,
                req.SupplierInvoiceNo,
                ReceivedDate = receivedDate,
                ReceivedBy = userId,
                ReceivedByName = "Super Admin",
                TotalReceivedQty = totalDelivered,
                TotalAcceptedQty = totalAccepted,
                TotalRejectedQty = totalRejected,
                InspectionStatus = req.InspectionStatus ?? (totalRejected > 0 ? "PartialPass" : "Passed"),
                Status = headerStatus,
                SubTotal = subTotal,
                DiscountType = req.DiscountType ?? "percentage",
                DiscountValue = req.DiscountValue ?? 0,
                TotalDiscount = totalDiscount,
                TotalTax = totalTax,
                ShippingCost = shippingCost,
                GrandTotal = grandTotal,
                PaidAmount = paidAmount,
                DueAmount = dueAmount,
                PaymentStatus = paymentStatus,
                req.Notes
            }, tx);

            if (req.Lines != null)
            {
                foreach (var line in req.Lines)
                {
                    var lineId = Guid.NewGuid();
                    var lineWarehouseId = line.WarehouseId ?? targetWarehouseId;
                    var serials = (line.SerialNumbers ?? new List<string>())
                        .Select(s => s?.Trim())
                        .Where(s => !string.IsNullOrWhiteSpace(s))
                        .Cast<string>()
                        .ToList();

                    if (serials.Count != serials.Distinct(StringComparer.OrdinalIgnoreCase).Count())
                    {
                        tx.Rollback();
                        return BadRequest(ApiResponse<Guid>.Fail("Duplicate serial numbers found within the same GRN line."));
                    }

                    var prodSerialMeta = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
                        SELECT ""Name"", COALESCE(""IsSerialProduct"", FALSE) AS ""IsSerialProduct""
                        FROM ""products"" WHERE ""Id"" = @ProductId;", new { line.ProductId }, tx);
                    bool requiresSerial = (bool)(prodSerialMeta?.IsSerialProduct ?? false);
                    int expectedSerialCount = (int)Math.Round(line.AcceptedQuantity);
                    if (requiresSerial && expectedSerialCount > 0 && serials.Count != expectedSerialCount)
                    {
                        tx.Rollback();
                        string pName = (string?)prodSerialMeta?.Name ?? "Product";
                        return BadRequest(ApiResponse<Guid>.Fail($"Product '{pName}' is serial-tracked and requires {expectedSerialCount} unique serial number(s), but received {serials.Count}."));
                    }

                    if (serials.Count > 0)
                    {
                        var existingSerial = await conn.QueryFirstOrDefaultAsync<string?>(@"
                            SELECT ""SerialNumber"" FROM ""productserialnumbers""
                            WHERE ""TenantId"" = @TenantId AND LOWER(""SerialNumber"") = ANY(@Serials)
                            LIMIT 1;",
                            new { TenantId = targetTenantId, Serials = serials.Select(s => s.ToLowerInvariant()).ToArray() }, tx);
                        if (existingSerial != null)
                        {
                            tx.Rollback();
                            return BadRequest(ApiResponse<Guid>.Fail($"Serial number '{existingSerial}' already exists in inventory."));
                        }
                    }

                    DateTime? warrantyStart = line.IsWarranty ? (line.WarrantyStartDate ?? receivedDate.Date) : null;
                    DateTime? warrantyEnd = line.IsWarranty
                        ? (line.WarrantyEndDate ?? (line.WarrantyPeriodMonths > 0 ? warrantyStart!.Value.AddMonths(line.WarrantyPeriodMonths) : null))
                        : null;
                    string? serialsJson = serials.Count > 0 ? System.Text.Json.JsonSerializer.Serialize(serials) : null;

                    const string insertLineSql = @"
                        INSERT INTO ""goodsreceivednotelines"" (
                            ""Id"", ""TenantId"", ""GoodsReceivedNoteId"", ""PurchaseOrderItemId"", ""ProductId"",
                            ""ProductVariantId"", ""UnitId"", ""UnitName"",
                            ""OrderedQuantity"", ""DeliveredQuantity"", ""AcceptedQuantity"", ""RejectedQuantity"",
                            ""DamagedQuantity"", ""UnitCost"",
                            ""DiscountType"", ""DiscountValue"", ""TaxType"", ""TaxValue"", ""IsTaxInclusive"", ""LineTotal"",
                            ""BatchNumber"", ""LotNumber"", ""ManufacturingDate"", ""ExpiryDate"",
                            ""IsWarranty"", ""WarrantyPeriodMonths"", ""WarrantyStartDate"", ""WarrantyEndDate"", ""SerialNumbersJson"",
                            ""StorageLocationId"", ""StorageLocation"", ""Remarks""
                        ) VALUES (
                            @Id, @TenantId, @GoodsReceivedNoteId, @PurchaseOrderItemId, @ProductId,
                            @ProductVariantId, @UnitId, @UnitName,
                            @OrderedQuantity, @DeliveredQuantity, @AcceptedQuantity, @RejectedQuantity,
                            @DamagedQuantity, @UnitCost,
                            @DiscountType, @DiscountValue, @TaxType, @TaxValue, @IsTaxInclusive, @LineTotal,
                            @BatchNumber, @LotNumber, @ManufacturingDate, @ExpiryDate,
                            @IsWarranty, @WarrantyPeriodMonths, @WarrantyStartDate, @WarrantyEndDate, @SerialNumbersJson,
                            @StorageLocationId, @StorageLocation, @Remarks
                        )";

                    await conn.ExecuteAsync(insertLineSql, new
                    {
                        Id = lineId,
                        TenantId = targetTenantId,
                        GoodsReceivedNoteId = newGrnId,
                        line.PurchaseOrderItemId,
                        line.ProductId,
                        line.ProductVariantId,
                        line.UnitId,
                        line.UnitName,
                        line.OrderedQuantity,
                        line.DeliveredQuantity,
                        line.AcceptedQuantity,
                        line.RejectedQuantity,
                        line.DamagedQuantity,
                        line.UnitCost,
                        DiscountType = line.DiscountType ?? "percentage",
                        DiscountValue = line.DiscountValue ?? 0,
                        TaxType = line.TaxType ?? "percentage",
                        TaxValue = line.TaxValue ?? 0,
                        line.IsTaxInclusive,
                        LineTotal = line.LineTotal ?? (line.AcceptedQuantity * line.UnitCost),
                        line.BatchNumber,
                        line.LotNumber,
                        line.ManufacturingDate,
                        line.ExpiryDate,
                        line.IsWarranty,
                        line.WarrantyPeriodMonths,
                        WarrantyStartDate = warrantyStart,
                        WarrantyEndDate = warrantyEnd,
                        SerialNumbersJson = serialsJson,
                        line.StorageLocationId,
                        line.StorageLocation,
                        line.Remarks
                    }, tx);

                    foreach (var sn in serials)
                    {
                        await conn.ExecuteAsync(@"
                            INSERT INTO ""productserialnumbers"" (
                                ""Id"", ""TenantId"", ""ProductId"", ""ProductVariantId"", ""WarehouseId"",
                                ""GoodsReceivedNoteId"", ""GoodsReceivedNoteLineId"", ""SerialNumber"",
                                ""BatchNumber"", ""ExpiryDate"", ""IsWarranty"", ""WarrantyPeriodMonths"",
                                ""WarrantyStartDate"", ""WarrantyEndDate"", ""Status""
                            ) VALUES (
                                gen_random_uuid(), @TenantId, @ProductId, @ProductVariantId, @WarehouseId,
                                @GoodsReceivedNoteId, @GoodsReceivedNoteLineId, @SerialNumber,
                                @BatchNumber, @ExpiryDate, @IsWarranty, @WarrantyPeriodMonths,
                                @WarrantyStartDate, @WarrantyEndDate, 'InStock'
                            );", new
                        {
                            TenantId = targetTenantId,
                            line.ProductId,
                            line.ProductVariantId,
                            WarehouseId = lineWarehouseId,
                            GoodsReceivedNoteId = newGrnId,
                            GoodsReceivedNoteLineId = lineId,
                            SerialNumber = sn,
                            line.BatchNumber,
                            line.ExpiryDate,
                            line.IsWarranty,
                            line.WarrantyPeriodMonths,
                            WarrantyStartDate = warrantyStart,
                            WarrantyEndDate = warrantyEnd
                        }, tx);
                    }

                    // Update Purchase Order Lines received quantity
                    if (req.PurchaseOrderId.HasValue && line.AcceptedQuantity > 0)
                    {
                        var updateLineSql = @"
                            UPDATE ""purchaseorderlines""
                            SET ""ReceivedQuantity"" = ""ReceivedQuantity"" + @AcceptedQty
                            WHERE ""PurchaseOrderId"" = @PoId
                              AND (@LineId IS NULL OR ""Id"" = @LineId)
                              AND (""ProductId"" = @ProductId OR @LineId IS NOT NULL);";

                        try
                        {
                            await conn.ExecuteAsync(updateLineSql, new
                            {
                                AcceptedQty = (int)line.AcceptedQuantity,
                                PoId = req.PurchaseOrderId.Value,
                                LineId = line.PurchaseOrderItemId,
                                line.ProductId
                            }, tx);
                        }
                        catch { }
                    }

                    // Inventory Stock Integration: Increment stock for accepted quantities
                    if (line.AcceptedQuantity > 0 && string.Equals(headerStatus, "Completed", StringComparison.OrdinalIgnoreCase))
                    {
                        const string updateExistingStockSql = @"
                            UPDATE ""stockitems""
                            SET ""CurrentStock"" = COALESCE(""CurrentStock"", 0) + @AcceptedQuantity,
                                ""AvailableStock"" = COALESCE(""AvailableStock"", 0) + @AcceptedQuantity
                            WHERE ""TenantId"" = @TenantId AND ""WarehouseId"" = @WarehouseId AND ""ProductId"" = @ProductId;";

                        var stockUpdated = await conn.ExecuteAsync(updateExistingStockSql, new
                        {
                            TenantId = targetTenantId,
                            WarehouseId = lineWarehouseId,
                            line.ProductId,
                            line.AcceptedQuantity
                        }, tx);

                        if (stockUpdated == 0)
                        {
                            const string insertStockSql = @"
                                INSERT INTO ""stockitems"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""ProductId"", ""CurrentStock"", ""AllocatedStock"", ""AvailableStock"")
                                VALUES (gen_random_uuid(), @TenantId, @CompanyId, @BranchId, @WarehouseId, @ProductId, @AcceptedQuantity, 0, @AcceptedQuantity);";
                            await conn.ExecuteAsync(insertStockSql, new
                            {
                                TenantId = targetTenantId,
                                CompanyId = targetCompanyId,
                                BranchId = targetBranchId,
                                WarehouseId = lineWarehouseId,
                                line.ProductId,
                                line.AcceptedQuantity
                            }, tx);
                        }
                    }
                }
            }

            // Update parent Purchase Order status to partial or completed
            if (req.PurchaseOrderId.HasValue)
            {
                var poStatusCheckSql = @"
                    SELECT 
                        COALESCE(SUM(""Quantity""), 0) AS ""TotalOrdered"",
                        COALESCE(SUM(""ReceivedQuantity""), 0) AS ""TotalReceived""
                    FROM ""purchaseorderlines""
                    WHERE ""PurchaseOrderId"" = @PoId;";

                var stats = await conn.QueryFirstOrDefaultAsync<dynamic>(poStatusCheckSql, new { PoId = req.PurchaseOrderId.Value }, tx);
                decimal totalOrdered = stats != null ? (decimal)(stats.TotalOrdered ?? 0) : 0;
                decimal totalReceived = stats != null ? (decimal)(stats.TotalReceived ?? 0) : 0;

                string newStatus = (totalReceived >= totalOrdered && totalOrdered > 0) ? "completed" : "partial";

                const string updatePoSql = @"
                    UPDATE ""purchaseorders"" 
                    SET ""Status"" = @Status, ""UpdatedAt"" = CURRENT_TIMESTAMP 
                    WHERE ""Id"" = @PoId AND ""TenantId"" = @TenantId";
                await conn.ExecuteAsync(updatePoSql, new { Status = newStatus, PoId = req.PurchaseOrderId.Value, TenantId = targetTenantId }, tx);
            }

            Guid? autoBillId = null;
            if (string.Equals(headerStatus, "Completed", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(headerStatus, "Approved", StringComparison.OrdinalIgnoreCase))
            {
                autoBillId = await EnsureAutoPurchaseBillFromGrnAsync(conn, tx, targetTenantId, newGrnId);
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newGrnId, autoBillId.HasValue
                ? $"Goods Received Note {grnNumber} processed, inventory updated, and unpaid Purchase Bill auto-created."
                : $"Goods Received Note {grnNumber} processed successfully and inventory updated."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return StatusCode(500, ApiResponse<Guid>.Fail($"Failed to process GRN: {ex.Message}"));
        }
    }

    private static async Task<Guid?> EnsureAutoPurchaseBillFromGrnAsync(IDbConnection conn, IDbTransaction tx, Guid tenantId, Guid grnId)
    {
        var existingBillId = await conn.QueryFirstOrDefaultAsync<Guid?>(@"
            SELECT ""Id"" FROM ""purchases""
            WHERE ""TenantId"" = @TenantId AND ""GoodsReceivedNoteId"" = @GrnId AND COALESCE(""IsDeleted"", FALSE) = FALSE
            LIMIT 1;", new { TenantId = tenantId, GrnId = grnId }, tx);
        if (existingBillId.HasValue) return null;

        var grn = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                   ""PurchaseOrderId"", ""GrnNumber"", ""SupplierInvoiceNo"", ""ReceivedDate"",
                   COALESCE(""SubTotal"", 0) AS ""SubTotal"",
                   COALESCE(""TotalDiscount"", 0) AS ""TotalDiscount"",
                   COALESCE(""TotalTax"", 0) AS ""TotalTax"",
                   COALESCE(""ShippingCost"", 0) AS ""ShippingCost"",
                   COALESCE(""GrandTotal"", 0) AS ""GrandTotal"",
                   COALESCE(""TotalAcceptedQty"", 0) AS ""TotalAcceptedQty"",
                   ""Status""
            FROM ""goodsreceivednotes""
            WHERE ""Id"" = @GrnId AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { GrnId = grnId, TenantId = tenantId }, tx);
        if (grn == null) return null;

        string status = Convert.ToString(grn.Status ?? "");
        if (!status.Equals("Completed", StringComparison.OrdinalIgnoreCase) &&
            !status.Equals("Approved", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var lines = (await conn.QueryAsync<dynamic>(@"
            SELECT ""ProductId"", ""ProductVariantId"", ""UnitId"", ""AcceptedQuantity"", ""UnitCost"",
                   COALESCE(""DiscountType"", 'percentage') AS ""DiscountType"",
                   COALESCE(""DiscountValue"", 0) AS ""DiscountValue"",
                   COALESCE(""TaxType"", 'percentage') AS ""TaxType"",
                   COALESCE(""TaxValue"", 0) AS ""TaxValue"",
                   COALESCE(""LineTotal"", ""AcceptedQuantity"" * ""UnitCost"") AS ""LineTotal"",
                   ""BatchNumber"", ""ExpiryDate"",
                   COALESCE(""IsWarranty"", FALSE) AS ""IsWarranty"",
                   COALESCE(""WarrantyPeriodMonths"", 0) AS ""WarrantyPeriodMonths""
            FROM ""goodsreceivednotelines""
            WHERE ""GoodsReceivedNoteId"" = @GrnId AND ""TenantId"" = @TenantId AND ""AcceptedQuantity"" > 0;",
            new { GrnId = grnId, TenantId = tenantId }, tx)).ToList();
        if (lines.Count == 0) return null;

        var newBillId = Guid.NewGuid();
        string grnNumber = Convert.ToString(grn.GrnNumber ?? $"GRN-{grnId.ToString()[..6]}");
        string? supplierInv = grn.SupplierInvoiceNo as string;
        string invoiceNo = !string.IsNullOrWhiteSpace(supplierInv)
            ? supplierInv.Trim()
            : $"BILL-{grnNumber}";

        decimal subTotal = grn.SubTotal != null ? Convert.ToDecimal((object)grn.SubTotal) : 0m;
        decimal totalDiscount = grn.TotalDiscount != null ? Convert.ToDecimal((object)grn.TotalDiscount) : 0m;
        decimal totalTax = grn.TotalTax != null ? Convert.ToDecimal((object)grn.TotalTax) : 0m;
        decimal shippingCost = grn.ShippingCost != null ? Convert.ToDecimal((object)grn.ShippingCost) : 0m;
        decimal grandTotal = grn.GrandTotal != null ? Convert.ToDecimal((object)grn.GrandTotal) : 0m;
        decimal totalQty = grn.TotalAcceptedQty != null ? Convert.ToDecimal((object)grn.TotalAcceptedQty) : 0m;
        if (grandTotal <= 0m)
        {
            decimal calcTotal = 0m;
            foreach (var l in lines)
            {
                calcTotal += l.LineTotal != null ? Convert.ToDecimal((object)l.LineTotal) : 0m;
            }
            grandTotal = calcTotal;
            if (subTotal <= 0m) subTotal = grandTotal;
        }
        if (totalQty <= 0m)
        {
            decimal calcQty = 0m;
            foreach (var l in lines)
            {
                calcQty += l.AcceptedQuantity != null ? Convert.ToDecimal((object)l.AcceptedQuantity) : 0m;
            }
            totalQty = calcQty;
        }

        await conn.ExecuteAsync(@"
            INSERT INTO ""purchases"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                ""PurchaseOrderId"", ""GoodsReceivedNoteId"",
                ""InvoiceNo"", ""PurchaseDate"", ""SubTotal"", ""TotalDiscount"", ""TotalTax"",
                ""ShippingCost"", ""GrandTotal"", ""TotalQty"", ""PurchaseStatus"", ""PaymentStatus"",
                ""PaidAmount"", ""DueAmount"", ""Notes"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @WarehouseId, @SupplierId,
                @PurchaseOrderId, @GoodsReceivedNoteId,
                @InvoiceNo, @PurchaseDate, @SubTotal, @TotalDiscount, @TotalTax,
                @ShippingCost, @GrandTotal, @TotalQty, 'received', 'unpaid',
                0, @GrandTotal, @Notes, @CreatedBy
            );", new
        {
            Id = newBillId,
            TenantId = tenantId,
            CompanyId = (Guid)grn.CompanyId,
            BranchId = (Guid?)grn.BranchId,
            WarehouseId = (Guid?)grn.WarehouseId,
            SupplierId = (Guid)grn.SupplierId,
            PurchaseOrderId = (Guid?)grn.PurchaseOrderId,
            GoodsReceivedNoteId = grnId,
            InvoiceNo = invoiceNo,
            PurchaseDate = (DateTime?)grn.ReceivedDate ?? DateTime.UtcNow,
            SubTotal = subTotal,
            TotalDiscount = totalDiscount,
            TotalTax = totalTax,
            ShippingCost = shippingCost,
            GrandTotal = grandTotal,
            TotalQty = totalQty,
            Notes = $"Auto-generated from GRN {grnNumber}. Verify Supplier Invoice No, Shipping Cost & Tax before payment.",
            CreatedBy = Guid.Parse("33333333-3333-3333-3333-333333333333")
        }, tx);

        foreach (var l in lines)
        {
            decimal qty = Convert.ToDecimal(l.AcceptedQuantity ?? 0m);
            decimal unitCost = Convert.ToDecimal(l.UnitCost ?? 0m);
            decimal lineTotal = Convert.ToDecimal(l.LineTotal ?? (qty * unitCost));
            await conn.ExecuteAsync(@"
                INSERT INTO ""purchaseitems"" (
                    ""Id"", ""TenantId"", ""PurchaseId"", ""WarehouseId"", ""ProductId"", ""ProductVariantId"",
                    ""Quantity"", ""UnitCost"", ""UnitId"", ""DiscountType"", ""DiscountValue"", ""TotalDiscount"",
                    ""TaxType"", ""TaxValue"", ""TotalTax"", ""Total"", ""BatchNumber"", ""ExpiryDate"",
                    ""IsWarranty"", ""WarrantyMonths""
                ) VALUES (
                    gen_random_uuid(), @TenantId, @PurchaseId, @WarehouseId, @ProductId, @ProductVariantId,
                    @Quantity, @UnitCost, @UnitId, @DiscountType, @DiscountValue, 0,
                    @TaxType, @TaxValue, 0, @Total, @BatchNumber, @ExpiryDate,
                    @IsWarranty, @WarrantyMonths
                );", new
            {
                TenantId = tenantId,
                PurchaseId = newBillId,
                WarehouseId = (Guid?)grn.WarehouseId,
                ProductId = (Guid)l.ProductId,
                ProductVariantId = (Guid?)l.ProductVariantId,
                Quantity = qty,
                UnitCost = unitCost,
                UnitId = (Guid?)l.UnitId,
                DiscountType = Convert.ToString(l.DiscountType ?? "percentage"),
                DiscountValue = Convert.ToDecimal(l.DiscountValue ?? 0m),
                TaxType = Convert.ToString(l.TaxType ?? "percentage"),
                TaxValue = Convert.ToDecimal(l.TaxValue ?? 0m),
                Total = lineTotal,
                BatchNumber = l.BatchNumber as string,
                ExpiryDate = (DateTime?)l.ExpiryDate,
                IsWarranty = Convert.ToBoolean(l.IsWarranty ?? false),
                WarrantyMonths = Convert.ToInt32(l.WarrantyPeriodMonths ?? 0)
            }, tx);
        }

        Guid? poId = (Guid?)grn.PurchaseOrderId;
        if (poId.HasValue)
        {
            decimal poQty = 0m, poTotal = 0m;
            var poStats = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT COALESCE(SUM(pol.""Quantity""), 0) AS ""Qty"", COALESCE(po.""TotalAmount"", 0) AS ""Total""
                FROM ""purchaseorders"" po
                LEFT JOIN ""purchaseorderlines"" pol ON pol.""PurchaseOrderId"" = po.""Id""
                WHERE po.""Id"" = @PoId
                GROUP BY po.""TotalAmount"";", new { PoId = poId.Value }, tx);
            if (poStats != null)
            {
                poQty = Convert.ToDecimal(poStats.Qty ?? 0m);
                poTotal = Convert.ToDecimal(poStats.Total ?? 0m);
            }

            decimal varianceAmount = Math.Abs(grandTotal - poTotal);
            string matchStatus = (varianceAmount <= 0.01m && (poQty == 0 || Math.Abs(totalQty - poQty) <= 0.01m))
                ? "Matched"
                : "VarianceDetected";

            await conn.ExecuteAsync(@"
                INSERT INTO ""purchasebillmatches"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""PurchaseOrderId"", ""GoodsReceivedNoteId"", ""PurchaseBillId"",
                    ""MatchStatus"", ""PoQuantity"", ""GrnQuantity"", ""InvoicedQuantity"",
                    ""PoUnitCost"", ""InvoicedUnitCost"", ""PoTotalAmount"", ""InvoicedTotalAmount"",
                    ""VarianceAmount"", ""ToleranceAllowed"", ""IsVarianceApproved"", ""AuditNotes"", ""CreatedAt""
                ) VALUES (
                    gen_random_uuid(), @TenantId, @CompanyId, @PoId, @GrnId, @BillId,
                    @MatchStatus, @PoQty, @GrnQty, @InvQty,
                    @PoUnitCost, @InvUnitCost, @PoTotal, @InvTotal,
                    @VarianceAmount, 0, @IsApproved, @AuditNotes, CURRENT_TIMESTAMP
                );", new
            {
                TenantId = tenantId,
                CompanyId = (Guid)grn.CompanyId,
                PoId = poId,
                GrnId = grnId,
                BillId = newBillId,
                MatchStatus = matchStatus,
                PoQty = poQty,
                GrnQty = totalQty,
                InvQty = totalQty,
                PoUnitCost = poQty > 0 ? Math.Round(poTotal / poQty, 2) : 0m,
                InvUnitCost = totalQty > 0 ? Math.Round(grandTotal / totalQty, 2) : 0m,
                PoTotal = poTotal,
                InvTotal = grandTotal,
                VarianceAmount = varianceAmount,
                IsApproved = matchStatus == "Matched",
                AuditNotes = $"Auto 3-Way Match on {invoiceNo} from GRN {grnNumber}"
            }, tx);
        }

        return newBillId;
    }

    // =========================================================================
    // THREE-WAY MATCHING (PO vs GRN vs BILL) (PHASE 9)
    // =========================================================================

    [HttpGet("bills/3-way-match")]
    public async Task<IActionResult> GetThreeWayMatches([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                m.""Id"",
                m.""TenantId"",
                m.""CompanyId"",
                m.""PurchaseOrderId"",
                COALESCE(po.""PoNumber"", '-') AS ""PoNumber"",
                m.""GoodsReceivedNoteId"",
                COALESCE(grn.""GrnNumber"", '-') AS ""GrnNumber"",
                m.""PurchaseBillId"",
                COALESCE(p.""InvoiceNo"", '-') AS ""BillNumber"",
                COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                m.""MatchStatus"",
                m.""PoQuantity"",
                m.""GrnQuantity"",
                m.""InvoicedQuantity"",
                m.""PoUnitCost"",
                m.""InvoicedUnitCost"",
                m.""PoTotalAmount"",
                m.""InvoicedTotalAmount"",
                m.""VarianceAmount"",
                m.""ToleranceAllowed"",
                m.""IsVarianceApproved"",
                m.""AuditNotes"",
                m.""CreatedAt""
            FROM ""purchasebillmatches"" m
            LEFT JOIN ""purchaseorders"" po ON m.""PurchaseOrderId"" = po.""Id""
            LEFT JOIN ""goodsreceivednotes"" grn ON m.""GoodsReceivedNoteId"" = grn.""Id""
            LEFT JOIN ""purchases"" p ON m.""PurchaseBillId"" = p.""Id""
            LEFT JOIN ""businesspartners"" bp ON p.""SupplierId"" = bp.""Id""
            WHERE m.""TenantId"" = @TenantId
            ORDER BY m.""CreatedAt"" DESC";

        var list = (await conn.QueryAsync<ThreeWayMatchDto>(sql, new { TenantId = targetTenantId })).ToList();
        return Ok(ApiResponse<List<ThreeWayMatchDto>>.Ok(list));
    }

    [HttpPost("bills/match-approve")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant,PurchaseManager")]
    public async Task<IActionResult> ApproveThreeWayMatchVariance([FromBody] ApproveMatchVarianceRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            UPDATE ""purchasebillmatches""
            SET ""IsVarianceApproved"" = TRUE,
                ""MatchStatus"" = 'VarianceApproved',
                ""ApprovedBy"" = '33333333-3333-3333-3333-333333333333',
                ""ApprovedAt"" = CURRENT_TIMESTAMP,
                ""AuditNotes"" = COALESCE(""AuditNotes"", '') || ' [Variance approved by Finance]'
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        await conn.ExecuteAsync(sql, new { req.Id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "3-Way Match discrepancy authorized by Finance."));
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

    // =========================================================================
    // SUPPLIER PERFORMANCE & EVALUATION (PHASE 13)
    // =========================================================================

    [HttpGet("suppliers/evaluations")]
    public async Task<IActionResult> GetSupplierEvaluations([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                e.""Id"",
                e.""TenantId"",
                e.""CompanyId"",
                e.""SupplierId"",
                COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                COALESCE(bp.""Code"", '-') AS ""SupplierCode"",
                e.""EvaluationPeriod"",
                e.""QualityScore"",
                e.""DeliveryScore"",
                e.""PricingScore"",
                e.""ComplianceScore"",
                e.""OverallRating"",
                e.""Status"",
                e.""EvaluatorName"",
                e.""Remarks"",
                e.""CreatedAt""
            FROM ""supplierevaluations"" e
            LEFT JOIN ""businesspartners"" bp ON e.""SupplierId"" = bp.""Id""
            WHERE e.""TenantId"" = @TenantId
            ORDER BY e.""CreatedAt"" DESC";

        var list = (await conn.QueryAsync<SupplierEvaluationDto>(sql, new { TenantId = targetTenantId })).ToList();
        return Ok(ApiResponse<List<SupplierEvaluationDto>>.Ok(list));
    }

    [HttpPost("suppliers/evaluations")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateSupplierEvaluation([FromBody] CreateSupplierEvaluationRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        var overall = (req.QualityScore + req.DeliveryScore + req.PricingScore + req.ComplianceScore) / 4.0m;

        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            INSERT INTO ""supplierevaluations"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""SupplierId"", ""EvaluationPeriod"",
                ""QualityScore"", ""DeliveryScore"", ""PricingScore"", ""ComplianceScore"",
                ""OverallRating"", ""Status"", ""EvaluatorId"", ""EvaluatorName"", ""Remarks""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @SupplierId, @EvaluationPeriod,
                @QualityScore, @DeliveryScore, @PricingScore, @ComplianceScore,
                @OverallRating, 'Active', '33333333-3333-3333-3333-333333333333', 'Super Admin', @Remarks
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.SupplierId,
            EvaluationPeriod = req.EvaluationPeriod ?? "2026-Q3",
            req.QualityScore,
            req.DeliveryScore,
            req.PricingScore,
            req.ComplianceScore,
            OverallRating = Math.Round(overall, 1),
            req.Remarks
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Supplier performance scorecard saved."));
    }

    // =========================================================================
    // IMPORT PROCUREMENT & LETTER OF CREDIT (LC) (PHASE 8 / 14)
    // =========================================================================

    [HttpGet("imports/lcs")]
    public async Task<IActionResult> GetImportLcs([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT 
                lc.""Id"",
                lc.""TenantId"",
                lc.""CompanyId"",
                lc.""LcNumber"",
                lc.""BankName"",
                lc.""SupplierId"",
                COALESCE(bp.""Name"", '-') AS ""SupplierName"",
                lc.""IssueDate"",
                lc.""ExpiryDate"",
                lc.""Amount"",
                lc.""Currency"",
                lc.""Status"",
                lc.""Notes"",
                lc.""CreatedAt""
            FROM ""importlcs"" lc
            LEFT JOIN ""businesspartners"" bp ON lc.""SupplierId"" = bp.""Id""
            WHERE lc.""TenantId"" = @TenantId
            ORDER BY lc.""CreatedAt"" DESC";

        var list = (await conn.QueryAsync<ImportLcDto>(sql, new { TenantId = targetTenantId })).ToList();
        return Ok(ApiResponse<List<ImportLcDto>>.Ok(list));
    }

    [HttpPost("imports/lcs")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateImportLc([FromBody] CreateImportLcRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();

        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            INSERT INTO ""importlcs"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""LcNumber"", ""BankName"",
                ""SupplierId"", ""IssueDate"", ""ExpiryDate"", ""Amount"", ""Currency"", ""Status"", ""Notes""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @LcNumber, @BankName,
                @SupplierId, @IssueDate, @ExpiryDate, @Amount, @Currency, @Status, @Notes
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.LcNumber,
            req.BankName,
            req.SupplierId,
            IssueDate = req.IssueDate ?? DateTime.UtcNow,
            ExpiryDate = req.ExpiryDate ?? DateTime.UtcNow.AddDays(60),
            req.Amount,
            Currency = req.Currency ?? "USD",
            Status = req.Status ?? "Open",
            req.Notes
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Letter of Credit registered successfully."));
    }

    // =========================================================================
    // PROCUREMENT DASHBOARD & ANALYTICS (PHASE 14)
    // =========================================================================

    [HttpGet("dashboard/summary")]
    public async Task<IActionResult> GetProcurementDashboardSummary([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        // 1. KPI Spend & Pending Counts
        var totalSpendThisMonth = await conn.ExecuteScalarAsync<decimal>(@"
            SELECT COALESCE(SUM(""GrandTotal""), 0) 
            FROM ""purchases"" 
            WHERE ""TenantId"" = @TenantId AND ""PurchaseDate"" >= DATE_TRUNC('month', CURRENT_DATE)",
            new { TenantId = targetTenantId });

        var totalSpendThisYear = await conn.ExecuteScalarAsync<decimal>(@"
            SELECT COALESCE(SUM(""GrandTotal""), 0) 
            FROM ""purchases"" 
            WHERE ""TenantId"" = @TenantId AND ""PurchaseDate"" >= DATE_TRUNC('year', CURRENT_DATE)",
            new { TenantId = targetTenantId });

        var pendingRequisitions = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*) FROM ""purchaserequisitions"" 
            WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND (""Status"" = 'Pending' OR ""Status"" = 'PendingApproval')",
            new { TenantId = targetTenantId });

        var pendingPurchaseOrders = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*) FROM ""purchaseorders"" 
            WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Status"" NOT IN ('Approved', 'Closed', 'Cancelled')",
            new { TenantId = targetTenantId });

        var pendingApprovals = pendingRequisitions + pendingPurchaseOrders;

        var totalSupplierOutstanding = await conn.ExecuteScalarAsync<decimal>(@"
            SELECT COALESCE(SUM(""DueAmount""), 0) FROM ""purchases"" 
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { TenantId = targetTenantId });

        var totalGoodsReceivedQty = await conn.ExecuteScalarAsync<decimal>(@"
            SELECT COALESCE(SUM(""TotalAcceptedQty""), 0) FROM ""goodsreceivednotes"" 
            WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE",
            new { TenantId = targetTenantId });

        var totalReturnAmount = await conn.ExecuteScalarAsync<decimal>(@"
            SELECT COALESCE(SUM(""TotalAmount""), 0) FROM ""purchasereturns"" 
            WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE",
            new { TenantId = targetTenantId });

        // 2. Real Monthly Spend Trend from Database (last 6 months)
        var monthlySpendQuery = @"
            SELECT 
                TO_CHAR(DATE_TRUNC('month', ""PurchaseDate""), 'Mon') AS ""Month"",
                COALESCE(SUM(""GrandTotal""), 0) AS ""Amount""
            FROM ""purchases""
            WHERE ""TenantId"" = @TenantId 
              AND ""IsDeleted"" = FALSE 
              AND ""PurchaseDate"" >= CURRENT_DATE - INTERVAL '6 months'
            GROUP BY DATE_TRUNC('month', ""PurchaseDate"")
            ORDER BY DATE_TRUNC('month', ""PurchaseDate"") ASC;";

        var monthlySpend = (await conn.QueryAsync<MonthlySpendItemDto>(monthlySpendQuery, new { TenantId = targetTenantId })).ToList();

        // 3. Real Category Distribution from Database
        var categorySpendQuery = @"
            SELECT 
                COALESCE(c.""Name"", 'General Purchases') AS ""Category"",
                COALESCE(SUM(pi.""Total""), 0) AS ""Total"",
                CASE 
                    WHEN (SELECT SUM(""Total"") FROM ""purchaseitems"" pi2 JOIN ""purchases"" p2 ON pi2.""PurchaseId"" = p2.""Id"" WHERE p2.""TenantId"" = @TenantId) > 0 
                    THEN ROUND((SUM(pi.""Total"") / (SELECT SUM(""Total"") FROM ""purchaseitems"" pi2 JOIN ""purchases"" p2 ON pi2.""PurchaseId"" = p2.""Id"" WHERE p2.""TenantId"" = @TenantId)) * 100, 1)
                    ELSE 0 
                END AS ""Percentage""
            FROM ""purchaseitems"" pi
            JOIN ""purchases"" p ON pi.""PurchaseId"" = p.""Id""
            LEFT JOIN ""products"" pr ON pi.""ProductId"" = pr.""Id""
            LEFT JOIN ""productcategories"" c ON pr.""CategoryId"" = c.""Id""
            WHERE p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE
            GROUP BY c.""Name""
            ORDER BY ""Total"" DESC
            LIMIT 5;";

        var categorySpend = (await conn.QueryAsync<CategorySpendItemDto>(categorySpendQuery, new { TenantId = targetTenantId })).ToList();

        var dto = new ProcurementDashboardSummaryDto
        {
            TotalPurchaseThisMonth = totalSpendThisMonth,
            TotalPurchaseThisYear = totalSpendThisYear,
            PendingRequisitions = pendingRequisitions,
            PendingPurchaseOrders = pendingPurchaseOrders,
            PendingApprovals = pendingApprovals,
            TotalSupplierOutstanding = totalSupplierOutstanding,
            TotalGoodsReceivedQty = totalGoodsReceivedQty,
            PurchaseReturnValue = totalReturnAmount,
            MonthlySpendTrend = monthlySpend,
            CategoryDistribution = categorySpend
        };

        return Ok(ApiResponse<ProcurementDashboardSummaryDto>.Ok(dto));
    }

    [HttpGet("workflow/metrics")]
    public async Task<IActionResult> GetWorkflowMetrics([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var pr = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchaserequisitions"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;", new { TenantId = targetTenantId });
        var rfq = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""requestforquotations"" WHERE ""TenantId"" = @TenantId;", new { TenantId = targetTenantId });
        var quotation = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""supplierquotations"" WHERE ""TenantId"" = @TenantId;", new { TenantId = targetTenantId });
        var cs = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""comparativestatements"" WHERE ""TenantId"" = @TenantId;", new { TenantId = targetTenantId });
        var pendingPr = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchaserequisitions"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Status"" IN ('Pending', 'PendingApproval');", new { TenantId = targetTenantId });
        var pendingPo = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchaseorders"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Status"" IN ('Draft', 'Pending');", new { TenantId = targetTenantId });
        var po = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchaseorders"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;", new { TenantId = targetTenantId });
        var grn = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""goodsreceivednotes"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;", new { TenantId = targetTenantId });
        var invoice = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchases"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { TenantId = targetTenantId });
        var payment = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchasepayments"" WHERE ""TenantId"" = @TenantId;", new { TenantId = targetTenantId });
        var ret = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""purchasereturns"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;", new { TenantId = targetTenantId });

        int imports = 0;
        var hasImports = await conn.ExecuteScalarAsync<string?>(@"SELECT to_regclass('public.importlcs')::text;");
        if (hasImports != null)
        {
            imports = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""importlcs"" WHERE ""TenantId"" = @TenantId;", new { TenantId = targetTenantId });
        }

        return Ok(ApiResponse<object>.Ok(new
        {
            pr,
            rfq,
            quotation,
            cs,
            approvals = pendingPr + pendingPo,
            po,
            imports,
            grn,
            threeWayMatch = invoice,
            invoice,
            payment,
            @return = ret
        }));
    }

    // --- PURCHASE RETURNS ---
    private static async Task EnsurePurchaseReturnsSchemaAsync(IDbConnection conn, IDbTransaction? tx = null)
    {
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS ""purchasereturns"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""CompanyId"" UUID NOT NULL,
                ""ReturnNumber"" VARCHAR(100) NOT NULL,
                ""PurchaseOrderId"" UUID,
                ""SupplierId"" UUID NOT NULL,
                ""ReturnDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""ReturnType"" VARCHAR(20) NOT NULL DEFAULT 'credit_note',
                ""TotalAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                ""Status"" VARCHAR(30) NOT NULL DEFAULT 'PendingApproval',
                ""ApprovalStatus"" VARCHAR(30) NOT NULL DEFAULT 'PendingApproval',
                ""ApprovedBy"" UUID,
                ""ApprovedAt"" TIMESTAMPTZ,
                ""RejectionReason"" TEXT,
                ""Notes"" TEXT,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS ""purchasereturnitems"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""ReturnId"" UUID NOT NULL REFERENCES ""purchasereturns""(""Id"") ON DELETE CASCADE,
                ""ProductId"" UUID NOT NULL,
                ""Quantity"" NUMERIC(18, 2) NOT NULL,
                ""UnitCost"" NUMERIC(18, 2) NOT NULL,
                ""TotalAmount"" NUMERIC(18, 2) NOT NULL,
                ""Reason"" TEXT
            );
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""WarehouseId"" UUID;
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""PurchaseId"" UUID;
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""GoodsReceivedNoteId"" UUID;
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""ApprovedAt"" TIMESTAMPTZ;
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""RejectionReason"" TEXT;
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
            ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" TIMESTAMPTZ;
            ALTER TABLE ""purchasereturnitems"" ADD COLUMN IF NOT EXISTS ""ProductVariantId"" UUID;
            ALTER TABLE ""purchasereturnitems"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
            ALTER TABLE ""purchasereturnitems"" ADD COLUMN IF NOT EXISTS ""BatchNumber"" VARCHAR(100);
            ALTER TABLE ""purchasereturnitems"" ADD COLUMN IF NOT EXISTS ""LotNumber"" VARCHAR(100);
            ALTER TABLE ""purchasereturnitems"" ADD COLUMN IF NOT EXISTS ""ExpiryDate"" TIMESTAMPTZ;
            ALTER TABLE ""purchasereturnitems"" ADD COLUMN IF NOT EXISTS ""SerialNumbersJson"" TEXT;", transaction: tx);
    }

    [HttpGet("returns")]
    public async Task<IActionResult> GetPurchaseReturns(
        [FromQuery] Guid? tenantId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? returnType,
        [FromQuery] Guid? supplierId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsurePurchaseReturnsSchemaAsync(conn);
        var sql = @"
            SELECT r.""Id"", r.""TenantId"", r.""CompanyId"", r.""ReturnNumber"", r.""PurchaseOrderId"",
                   r.""PurchaseId"", r.""GoodsReceivedNoteId"", r.""WarehouseId"",
                   COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                   COALESCE(po.""PoNumber"", '') AS ""PoNumber"",
                   COALESCE(p.""InvoiceNo"", '') AS ""PurchaseInvoiceNo"",
                   COALESCE(grn.""GrnNumber"", '') AS ""GrnNumber"",
                   r.""SupplierId"", COALESCE(bp.""Name"", '-') AS ""SupplierName"", r.""ReturnDate"", r.""ReturnType"",
                   r.""TotalAmount"", r.""Status"", r.""ApprovalStatus"", r.""RejectionReason"", r.""Notes"", r.""CreatedAt"",
                   (SELECT COUNT(*) FROM ""purchasereturnitems"" ri WHERE ri.""ReturnId"" = r.""Id"") AS ""ItemsCount""
            FROM ""purchasereturns"" r
            LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
            LEFT JOIN ""purchaseorders"" po ON r.""PurchaseOrderId"" = po.""Id""
            LEFT JOIN ""purchases"" p ON r.""PurchaseId"" = p.""Id""
            LEFT JOIN ""goodsreceivednotes"" grn ON r.""GoodsReceivedNoteId"" = grn.""Id""
            WHERE r.""TenantId"" = @TenantId
              AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
              AND (@Search IS NULL OR r.""ReturnNumber"" ILIKE CONCAT('%', @Search, '%') OR COALESCE(bp.""Name"", '') ILIKE CONCAT('%', @Search, '%') OR COALESCE(p.""InvoiceNo"", '') ILIKE CONCAT('%', @Search, '%') OR COALESCE(grn.""GrnNumber"", '') ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(COALESCE(r.""Status"", '')) = LOWER(@Status))
              AND (@ReturnType IS NULL OR LOWER(COALESCE(r.""ReturnType"", '')) = LOWER(@ReturnType))
              AND (@SupplierId::uuid IS NULL OR r.""SupplierId"" = @SupplierId::uuid)
              AND (@FromDate::date IS NULL OR r.""ReturnDate""::date >= @FromDate::date)
              AND (@ToDate::date IS NULL OR r.""ReturnDate""::date <= @ToDate::date)
            ORDER BY r.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<PurchaseReturnHeaderDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            ReturnType = string.IsNullOrWhiteSpace(returnType) || returnType.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : returnType.Trim(),
            SupplierId = supplierId,
            FromDate = fromDate,
            ToDate = toDate
        });
        return Ok(ApiResponse<IEnumerable<PurchaseReturnHeaderDto>>.Ok(list));
    }

    [HttpGet("returns/{id:guid}")]
    public async Task<IActionResult> GetPurchaseReturnById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsurePurchaseReturnsSchemaAsync(conn);

        var header = await conn.QueryFirstOrDefaultAsync<PurchaseReturnDetailsDto>(@"
            SELECT r.""Id"", r.""TenantId"", r.""CompanyId"", r.""ReturnNumber"", r.""PurchaseOrderId"",
                   r.""PurchaseId"", r.""GoodsReceivedNoteId"", r.""WarehouseId"",
                   COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                   COALESCE(po.""PoNumber"", '') AS ""PoNumber"",
                   COALESCE(p.""InvoiceNo"", '') AS ""PurchaseInvoiceNo"",
                   COALESCE(grn.""GrnNumber"", '') AS ""GrnNumber"",
                   r.""SupplierId"", COALESCE(bp.""Name"", '-') AS ""SupplierName"", r.""ReturnDate"", r.""ReturnType"",
                   r.""TotalAmount"", r.""Status"", r.""ApprovalStatus"", r.""RejectionReason"", r.""Notes"", r.""CreatedAt""
            FROM ""purchasereturns"" r
            LEFT JOIN ""businesspartners"" bp ON r.""SupplierId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON r.""WarehouseId"" = w.""Id""
            LEFT JOIN ""purchaseorders"" po ON r.""PurchaseOrderId"" = po.""Id""
            LEFT JOIN ""purchases"" p ON r.""PurchaseId"" = p.""Id""
            LEFT JOIN ""goodsreceivednotes"" grn ON r.""GoodsReceivedNoteId"" = grn.""Id""
            WHERE r.""Id"" = @Id AND r.""TenantId"" = @TenantId AND COALESCE(r.""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<PurchaseReturnDetailsDto>.Fail("Purchase return not found."));

        var items = (await conn.QueryAsync<PurchaseReturnItemDto>(@"
            SELECT ri.""Id"", ri.""ReturnId"", ri.""ProductId"", ri.""ProductVariantId"",
                   COALESCE(p.""Name"", '-') AS ""ProductName"",
                   COALESCE(p.""SKU"", '') AS ""Sku"",
                   COALESCE(pv.""VariantName"", '') AS ""VariantName"",
                   ri.""UnitId"", COALESCE(u.""Name"", 'Pcs') AS ""UnitName"",
                   ri.""Quantity"", ri.""UnitCost"", ri.""TotalAmount"", ri.""Reason"",
                   ri.""BatchNumber"", ri.""LotNumber"", ri.""ExpiryDate"", ri.""SerialNumbersJson""
            FROM ""purchasereturnitems"" ri
            LEFT JOIN ""products"" p ON ri.""ProductId"" = p.""Id""
            LEFT JOIN ""productvariants"" pv ON ri.""ProductVariantId"" = pv.""Id""
            LEFT JOIN ""units"" u ON ri.""UnitId"" = u.""Id""
            WHERE ri.""ReturnId"" = @ReturnId;", new { ReturnId = id })).ToList();

        foreach (var it in items)
        {
            if (!string.IsNullOrWhiteSpace(it.SerialNumbersJson))
            {
                try { it.SerialNumbers = System.Text.Json.JsonSerializer.Deserialize<List<string>>(it.SerialNumbersJson) ?? new(); }
                catch { it.SerialNumbers = new(); }
            }
        }
        header.Items = items;
        return Ok(ApiResponse<PurchaseReturnDetailsDto>.Ok(header));
    }

    [HttpPost("returns")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> CreatePurchaseReturn([FromBody] CreatePurchaseReturnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetWarehouseId = req.WarehouseId ?? Guid.Parse("99999999-9999-9999-9999-999999999991");
        var newId = Guid.NewGuid();

        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await EnsurePurchaseReturnsSchemaAsync(conn, tx);
            string returnNumber = string.IsNullOrWhiteSpace(req.ReturnNumber)
                ? $"RET-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(100, 999)}"
                : req.ReturnNumber.Trim();
            string status = string.IsNullOrWhiteSpace(req.Status) ? "PendingApproval" : req.Status.Trim();
            string approvalStatus = status.Equals("Approved", StringComparison.OrdinalIgnoreCase) ? "Approved" : "PendingApproval";
            decimal totalAmount = req.TotalAmount > 0
                ? req.TotalAmount
                : (req.Items?.Sum(i => i.TotalAmount > 0 ? i.TotalAmount : i.Quantity * i.UnitCost) ?? 0);

            await conn.ExecuteAsync(@"
                INSERT INTO ""purchasereturns"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""ReturnNumber"", ""PurchaseOrderId"",
                    ""PurchaseId"", ""GoodsReceivedNoteId"", ""WarehouseId"",
                    ""SupplierId"", ""ReturnDate"", ""ReturnType"", ""TotalAmount"", ""Status"",
                    ""ApprovalStatus"", ""Notes"", ""IsDeleted""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @ReturnNumber, @PurchaseOrderId,
                    @PurchaseId, @GoodsReceivedNoteId, @WarehouseId,
                    @SupplierId, @ReturnDate, @ReturnType, @TotalAmount, @Status,
                    @ApprovalStatus, @Notes, FALSE
                );", new
            {
                Id = newId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                ReturnNumber = returnNumber,
                req.PurchaseOrderId,
                req.PurchaseId,
                req.GoodsReceivedNoteId,
                WarehouseId = targetWarehouseId,
                req.SupplierId,
                ReturnDate = req.ReturnDate ?? DateTime.UtcNow,
                ReturnType = string.IsNullOrWhiteSpace(req.ReturnType) ? "credit_note" : req.ReturnType.Trim(),
                TotalAmount = totalAmount,
                Status = status,
                ApprovalStatus = approvalStatus,
                req.Notes
            }, tx);

            if (req.Items != null)
            {
                foreach (var item in req.Items)
                {
                    if (item.Quantity <= 0) continue;
                    if (req.PurchaseId.HasValue)
                    {
                        var purchasedQty = await conn.ExecuteScalarAsync<decimal?>(@"
                            SELECT COALESCE(SUM(""Quantity""), 0) FROM ""purchaseitems""
                            WHERE ""PurchaseId"" = @PurchaseId AND ""ProductId"" = @ProductId;",
                            new { PurchaseId = req.PurchaseId.Value, item.ProductId }, tx) ?? 0m;
                        if (purchasedQty <= 0)
                        {
                            tx.Rollback();
                            return BadRequest(ApiResponse<Guid>.Fail("Cannot return an item that was not part of the linked Purchase Invoice."));
                        }
                        var alreadyReturned = await conn.ExecuteScalarAsync<decimal?>(@"
                            SELECT COALESCE(SUM(ri.""Quantity""), 0)
                            FROM ""purchasereturnitems"" ri
                            JOIN ""purchasereturns"" r ON ri.""ReturnId"" = r.""Id""
                            WHERE r.""PurchaseId"" = @PurchaseId AND ri.""ProductId"" = @ProductId
                              AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                              AND LOWER(COALESCE(r.""Status"", '')) NOT IN ('rejected', 'cancelled');",
                            new { PurchaseId = req.PurchaseId.Value, item.ProductId }, tx) ?? 0m;
                        var remainingAllowed = Math.Max(0m, purchasedQty - alreadyReturned);
                        if (item.Quantity > remainingAllowed)
                        {
                            tx.Rollback();
                            return BadRequest(ApiResponse<Guid>.Fail($"Return quantity ({item.Quantity}) exceeds remaining returnable quantity ({remainingAllowed}) for this Purchase Invoice."));
                        }
                    }
                    else if (req.GoodsReceivedNoteId.HasValue)
                    {
                        var grnQty = await conn.ExecuteScalarAsync<decimal?>(@"
                            SELECT COALESCE(SUM(""AcceptedQuantity"" + ""RejectedQuantity""), 0) FROM ""goodsreceivednotelines""
                            WHERE ""GoodsReceivedNoteId"" = @GrnId AND ""ProductId"" = @ProductId;",
                            new { GrnId = req.GoodsReceivedNoteId.Value, item.ProductId }, tx) ?? 0m;
                        if (grnQty <= 0)
                        {
                            tx.Rollback();
                            return BadRequest(ApiResponse<Guid>.Fail("Cannot return an item that was not part of the linked GRN."));
                        }
                        var alreadyReturned = await conn.ExecuteScalarAsync<decimal?>(@"
                            SELECT COALESCE(SUM(ri.""Quantity""), 0)
                            FROM ""purchasereturnitems"" ri
                            JOIN ""purchasereturns"" r ON ri.""ReturnId"" = r.""Id""
                            WHERE r.""GoodsReceivedNoteId"" = @GrnId AND ri.""ProductId"" = @ProductId
                              AND COALESCE(r.""IsDeleted"", FALSE) = FALSE
                              AND LOWER(COALESCE(r.""Status"", '')) NOT IN ('rejected', 'cancelled');",
                            new { GrnId = req.GoodsReceivedNoteId.Value, item.ProductId }, tx) ?? 0m;
                        var remainingAllowed = Math.Max(0m, grnQty - alreadyReturned);
                        if (item.Quantity > remainingAllowed)
                        {
                            tx.Rollback();
                            return BadRequest(ApiResponse<Guid>.Fail($"Return quantity ({item.Quantity}) exceeds remaining returnable quantity ({remainingAllowed}) for this GRN."));
                        }
                    }
                    string? serialsJson = item.SerialNumbers != null && item.SerialNumbers.Count > 0
                        ? System.Text.Json.JsonSerializer.Serialize(item.SerialNumbers.Where(s => !string.IsNullOrWhiteSpace(s)).Select(s => s.Trim()).ToList())
                        : null;
                    decimal lineTotal = item.TotalAmount > 0 ? item.TotalAmount : item.Quantity * item.UnitCost;
                    await conn.ExecuteAsync(@"
                        INSERT INTO ""purchasereturnitems"" (
                            ""Id"", ""ReturnId"", ""ProductId"", ""ProductVariantId"", ""UnitId"",
                            ""Quantity"", ""UnitCost"", ""TotalAmount"", ""Reason"",
                            ""BatchNumber"", ""LotNumber"", ""ExpiryDate"", ""SerialNumbersJson""
                        ) VALUES (
                            gen_random_uuid(), @ReturnId, @ProductId, @ProductVariantId, @UnitId,
                            @Quantity, @UnitCost, @TotalAmount, @Reason,
                            @BatchNumber, @LotNumber, @ExpiryDate, @SerialNumbersJson
                        );", new
                    {
                        ReturnId = newId,
                        item.ProductId,
                        item.ProductVariantId,
                        item.UnitId,
                        item.Quantity,
                        item.UnitCost,
                        TotalAmount = lineTotal,
                        item.Reason,
                        item.BatchNumber,
                        item.LotNumber,
                        item.ExpiryDate,
                        SerialNumbersJson = serialsJson
                    }, tx);
                }
            }

            if (status.Equals("Approved", StringComparison.OrdinalIgnoreCase) ||
                status.Equals("Completed", StringComparison.OrdinalIgnoreCase))
            {
                await ApplyPurchaseReturnStockDeductionAsync(conn, tx, targetTenantId, newId, targetWarehouseId);
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newId, status.Equals("Approved", StringComparison.OrdinalIgnoreCase)
                ? $"Purchase return {returnNumber} approved and inventory deducted."
                : $"Purchase return {returnNumber} submitted for approval."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create purchase return: {ex.Message}"));
        }
    }

    private static async Task ApplyPurchaseReturnStockDeductionAsync(IDbConnection conn, IDbTransaction tx, Guid tenantId, Guid returnId, Guid warehouseId)
    {
        var items = (await conn.QueryAsync<dynamic>(@"
            SELECT ""ProductId"", ""Quantity"", ""SerialNumbersJson""
            FROM ""purchasereturnitems""
            WHERE ""ReturnId"" = @ReturnId;", new { ReturnId = returnId }, tx)).ToList();

        foreach (var it in items)
        {
            Guid productId = (Guid)it.ProductId;
            decimal qty = Convert.ToDecimal((object)it.Quantity);
            if (qty > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE ""stockitems""
                    SET ""CurrentStock"" = GREATEST(0, COALESCE(""CurrentStock"", 0) - @Qty),
                        ""AvailableStock"" = GREATEST(0, COALESCE(""AvailableStock"", 0) - @Qty)
                    WHERE ""TenantId"" = @TenantId AND ""WarehouseId"" = @WarehouseId AND ""ProductId"" = @ProductId;",
                    new { TenantId = tenantId, WarehouseId = warehouseId, ProductId = productId, Qty = qty }, tx);
            }

            string? serialsJson = it.SerialNumbersJson as string;
            if (!string.IsNullOrWhiteSpace(serialsJson))
            {
                try
                {
                    var serials = System.Text.Json.JsonSerializer.Deserialize<List<string>>(serialsJson) ?? new();
                    if (serials.Count > 0)
                    {
                        await conn.ExecuteAsync(@"
                            UPDATE ""productserialnumbers""
                            SET ""Status"" = 'ReturnedToSupplier'
                            WHERE ""TenantId"" = @TenantId AND LOWER(""SerialNumber"") = ANY(@Serials);",
                            new { TenantId = tenantId, Serials = serials.Select(s => s.Trim().ToLowerInvariant()).ToArray() }, tx);
                    }
                }
                catch { }
            }
        }
    }

    [HttpPost("returns/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> ApproveReturn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await EnsurePurchaseReturnsSchemaAsync(conn, tx);
            var existing = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT ""Status"", ""WarehouseId""
                FROM ""purchasereturns""
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
                new { Id = id, TenantId = targetTenantId }, tx);
            if (existing == null)
            {
                tx.Rollback();
                return NotFound(ApiResponse<bool>.Fail("Purchase return not found."));
            }

            string currentStatus = Convert.ToString(existing.Status ?? "");
            if (!currentStatus.Equals("Approved", StringComparison.OrdinalIgnoreCase) &&
                !currentStatus.Equals("Completed", StringComparison.OrdinalIgnoreCase))
            {
                Guid whId = existing.WarehouseId != null
                    ? (Guid)existing.WarehouseId
                    : Guid.Parse("99999999-9999-9999-9999-999999999991");
                await ApplyPurchaseReturnStockDeductionAsync(conn, tx, targetTenantId, id, whId);
            }

            await conn.ExecuteAsync(@"
                UPDATE ""purchasereturns""
                SET ""Status"" = 'Approved', ""ApprovalStatus"" = 'Approved', ""ApprovedAt"" = CURRENT_TIMESTAMP, ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId }, tx);
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Purchase return approved and stock deducted."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to approve return: {ex.Message}"));
        }
    }

    [HttpPost("returns/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> RejectReturn(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsurePurchaseReturnsSchemaAsync(conn);
        var sql = @"UPDATE ""purchasereturns"" SET ""Status"" = 'Rejected', ""ApprovalStatus"" = 'Rejected', ""RejectionReason"" = @Reason, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Purchase return rejected."));
    }

    [HttpDelete("returns/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteReturn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsurePurchaseReturnsSchemaAsync(conn);
        var rows = await conn.ExecuteAsync(@"
            UPDATE ""purchasereturns""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase return not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Purchase return deleted."));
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
    public Guid? PurchaseId { get; set; }
    public Guid? GoodsReceivedNoteId { get; set; }
    public Guid? WarehouseId { get; set; }
    public string? WarehouseName { get; set; }
    public string? PoNumber { get; set; }
    public string? PurchaseInvoiceNo { get; set; }
    public string? GrnNumber { get; set; }
    public Guid SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public DateTime ReturnDate { get; set; }
    public string ReturnType { get; set; } = "credit_note";
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Draft";
    public string ApprovalStatus { get; set; } = "Draft";
    public string? RejectionReason { get; set; }
    public string? Notes { get; set; }
    public int ItemsCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PurchaseReturnDetailsDto : PurchaseReturnHeaderDto
{
    public List<PurchaseReturnItemDto> Items { get; set; } = new();
}

public class PurchaseReturnItemDto
{
    public Guid Id { get; set; }
    public Guid ReturnId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public string? VariantName { get; set; }
    public Guid? UnitId { get; set; }
    public string UnitName { get; set; } = "Pcs";
    public decimal Quantity { get; set; }
    public decimal UnitCost { get; set; }
    public decimal TotalAmount { get; set; }
    public string? Reason { get; set; }
    public string? BatchNumber { get; set; }
    public string? LotNumber { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public string? SerialNumbersJson { get; set; }
    public List<string> SerialNumbers { get; set; } = new();
}

public record Audit3WayMatchRequest(Guid PurchaseOrderId);
public record CreateSupplierQuotationRequest(Guid? CompanyId, string QuotationNumber, Guid? RequisitionId, Guid SupplierId, DateTime? ValidUntil, decimal SubTotal, decimal TaxAmount, decimal GrandTotal, string? Notes);
public record CreatePurchaseReturnItemRequest(
    Guid ProductId,
    Guid? ProductVariantId,
    Guid? UnitId,
    decimal Quantity,
    decimal UnitCost,
    decimal TotalAmount,
    string? Reason,
    string? BatchNumber = null,
    string? LotNumber = null,
    DateTime? ExpiryDate = null,
    List<string>? SerialNumbers = null
);
public record CreatePurchaseReturnRequest(
    Guid? CompanyId,
    string? ReturnNumber,
    Guid? PurchaseOrderId,
    Guid SupplierId,
    string ReturnType,
    decimal TotalAmount,
    string? Notes,
    Guid? PurchaseId = null,
    Guid? GoodsReceivedNoteId = null,
    Guid? WarehouseId = null,
    DateTime? ReturnDate = null,
    string? Status = null,
    List<CreatePurchaseReturnItemRequest>? Items = null
);

public class PurchaseListRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public Guid? WarehouseId { get; set; }
    public Guid SupplierId { get; set; }
    public Guid? PurchaseOrderId { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public Guid? GoodsReceivedNoteId { get; set; }
    public string GrnNumber { get; set; } = string.Empty;
    public string InvoiceNo { get; set; } = string.Empty;
    public DateTime PurchaseDate { get; set; }
    public decimal SubTotal { get; set; }
    public decimal TotalDiscount { get; set; }
    public decimal TotalTax { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal GrandTotal { get; set; }
    public decimal TotalQty { get; set; }
    public string PurchaseStatus { get; set; } = "pending";
    public string PaymentStatus { get; set; } = "unpaid";
    public decimal PaidAmount { get; set; }
    public decimal DueAmount { get; set; }
    public string? Notes { get; set; }
    public string? DocumentUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierPhone { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public string BranchName { get; set; } = string.Empty;
    public int ItemCount { get; set; }
}

public class PurchaseKpiDto
{
    public int TotalPurchases { get; set; }
    public decimal TotalGrandTotal { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal TotalDue { get; set; }
    public int CompletedCount { get; set; }
    public int PendingCount { get; set; }
    public int InProgressCount { get; set; }
}

public class PurchaseListResponseDto
{
    public List<PurchaseListRowDto> Items { get; set; } = new();
    public PurchaseKpiDto Kpi { get; set; } = new();
}

public class PurchaseDetailHeaderDto : PurchaseListRowDto
{
    public string? SupplierEmail { get; set; }
    public string? SupplierAddress { get; set; }
    public List<PurchaseItemDetailDto> Items { get; set; } = new();
    public List<PurchasePaymentRecordDto> Payments { get; set; } = new();
}

public class PurchaseItemDetailDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid PurchaseId { get; set; }
    public Guid? WarehouseId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitCost { get; set; }
    public Guid? UnitId { get; set; }
    public string DiscountType { get; set; } = "percentage";
    public decimal DiscountValue { get; set; }
    public decimal TotalDiscount { get; set; }
    public string TaxType { get; set; } = "percentage";
    public decimal TaxValue { get; set; }
    public decimal TotalTax { get; set; }
    public decimal Total { get; set; }
    public string? BatchNumber { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsWarranty { get; set; }
    public int WarrantyMonths { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public string UnitName { get; set; } = string.Empty;
    public string WarehouseName { get; set; } = string.Empty;
}

public class PurchasePaymentRecordDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid PurchaseId { get; set; }
    public Guid SupplierId { get; set; }
    public string PaymentMethod { get; set; } = "Cash";
    public DateTime PaymentDate { get; set; }
    public decimal Amount { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class SupplierRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? TaxNumber { get; set; }
    public decimal CreditLimit { get; set; }
    public int CreditDays { get; set; }
    public decimal Balance { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record PurchaseHeaderRowDto(Guid Id, Guid SupplierId, decimal GrandTotal, decimal PaidAmount);

public record CreatePurchaseRequest(
    Guid? CompanyId,
    Guid? BranchId,
    Guid? WarehouseId,
    Guid SupplierId,
    Guid? PurchaseOrderId,
    Guid? GoodsReceivedNoteId,
    string? InvoiceNo,
    DateTime? PurchaseDate,
    decimal SubTotal,
    decimal TotalDiscount,
    decimal TotalTax,
    decimal ShippingCost,
    decimal GrandTotal,
    decimal TotalQty,
    string? PurchaseStatus,
    string? Notes,
    string? DocumentUrl,
    List<CreatePurchaseItemDto>? Items,
    CreatePurchasePaymentDto? Payment,
    List<CreatePurchasePaymentDto>? Payments = null
);

public record CreatePurchaseItemDto(
    Guid ProductId,
    Guid? ProductVariantId,
    Guid? WarehouseId,
    decimal Quantity,
    decimal UnitCost,
    Guid? UnitId,
    string? DiscountType,
    decimal DiscountValue,
    decimal TotalDiscount,
    string? TaxType,
    decimal TaxValue,
    decimal TotalTax,
    decimal Total,
    string? BatchNumber,
    DateTime? ExpiryDate,
    bool IsWarranty,
    int WarrantyMonths,
    string? LotNumber = null,
    DateTime? ManufacturingDate = null,
    DateTime? WarrantyStartDate = null,
    DateTime? WarrantyEndDate = null,
    List<string>? SerialNumbers = null,
    Guid? StorageLocationId = null,
    string? StorageLocation = null
);

public record CreatePurchasePaymentDto(
    string? PaymentMethod,
    DateTime? PaymentDate,
    decimal Amount,
    string? ReferenceNo,
    string? Note
);

public record UpdatePurchaseRequest(
    Guid SupplierId,
    Guid? WarehouseId,
    Guid? PurchaseOrderId,
    Guid? GoodsReceivedNoteId,
    DateTime? PurchaseDate,
    decimal SubTotal,
    decimal TotalDiscount,
    decimal TotalTax,
    decimal ShippingCost,
    decimal GrandTotal,
    decimal TotalQty,
    string? Notes,
    List<CreatePurchaseItemDto>? Items
);

public record RecordPaymentRequest(
    Guid? SupplierId,
    string? PaymentMethod,
    DateTime? PaymentDate,
    decimal Amount,
    string? ReferenceNo,
    string? Note
);

public record UpdatePurchaseStatusRequest(string Status);

// PURCHASE REQUISITION DTOs
public class PurchaseRequisitionListRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public string BranchName { get; set; } = string.Empty;
    public Guid? DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public Guid? WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public string RequisitionNo { get; set; } = string.Empty;
    public Guid? RequestedBy { get; set; }
    public string RequesterName { get; set; } = string.Empty;
    public DateTime RequisitionDate { get; set; }
    public DateTime? RequiredDate { get; set; }
    public string Priority { get; set; } = "Medium";
    public string? ReferenceNumber { get; set; }
    public string Status { get; set; } = "Pending";
    public decimal TotalEstimated { get; set; }
    public decimal TotalQty { get; set; }
    public string? Note { get; set; }
    public string? RejectionReason { get; set; }
    public Guid? ApprovalWorkflowId { get; set; }
    public int CurrentApprovalStep { get; set; } = 1;
    public int TotalApprovalSteps { get; set; } = 1;
    public string? CurrentApproverRole { get; set; }
    public int ItemsCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PurchaseRequisitionKpiDto
{
    public int TotalRequisitions { get; set; }
    public decimal TotalEstimated { get; set; }
    public int UrgentCount { get; set; }
    public int HighCount { get; set; }
    public int PendingCount { get; set; }
    public int ApprovedCount { get; set; }
}

public class PurchaseRequisitionListResponseDto
{
    public List<PurchaseRequisitionListRowDto> Items { get; set; } = new();
    public PurchaseRequisitionKpiDto Kpi { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 50;
    public int TotalPages { get; set; } = 1;
}

public class PurchaseRequisitionDetailDto : PurchaseRequisitionListRowDto
{
    public List<PurchaseRequisitionLineDetailDto> Items { get; set; } = new();
}

public class PurchaseRequisitionLineDetailDto
{
    public Guid Id { get; set; }
    public Guid RequisitionId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string? VariantName { get; set; }
    public decimal Quantity { get; set; }
    public decimal EstimatedPrice { get; set; }
    public decimal TotalEstimated { get; set; }
    public string? Note { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public Guid? UnitId { get; set; }
    public string UnitName { get; set; } = string.Empty;
}

public record CreatePurchaseRequisitionRequest(
    Guid? CompanyId,
    Guid? BranchId,
    Guid? DepartmentId,
    string? Department,
    Guid? WarehouseId,
    string? RequisitionNo,
    DateTime? RequisitionDate,
    DateTime? RequiredDate,
    string? Priority,
    string? ReferenceNumber,
    string? Status,
    string? Note,
    List<CreatePurchaseRequisitionLineDto>? Items
);

public record CreatePurchaseRequisitionLineDto(
    Guid ProductId,
    decimal Quantity,
    decimal EstimatedPrice,
    Guid? UnitId,
    string? Note,
    Guid? ProductVariantId = null
);

public class PurchaseRequisitionDropdownDto
{
    public Guid Id { get; set; }
    public string RequisitionNo { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public DateTime? RequiredDate { get; set; }
    public decimal TotalEstimated { get; set; }
}

public class BulkImportRequisitionItemDto
{
    public string? RequisitionNo { get; set; }
    public string? Department { get; set; }
    public string? Priority { get; set; }
    public string? RequiredDate { get; set; }
    public string? Note { get; set; }
    public string? ProductName { get; set; }
    public string? ProductCode { get; set; }
    public decimal Quantity { get; set; } = 1;
    public decimal EstimatedPrice { get; set; } = 0;
    public string? Unit { get; set; }
}

public class BulkImportRequisitionRequest
{
    public List<CreatePurchaseRequisitionRequest>? Requisitions { get; set; }
    public List<BulkImportRequisitionItemDto>? FlatItems { get; set; }
}

public class PurchaseRequisitionPrintVoucherDto
{
    public Guid Id { get; set; }
    public string VoucherNo { get; set; } = string.Empty;
    public string VoucherTitle { get; set; } = "OFFICIAL PURCHASE REQUISITION VOUCHER";
    public DateTime PrintedAt { get; set; } = DateTime.UtcNow;
    public string PrintedBy { get; set; } = "Enterprise System";
    public string CompanyName { get; set; } = "Enterprise ERP Corp.";
    public string CompanyAddress { get; set; } = "Corporate Tower, Level 8, Dhaka, Bangladesh";
    public string CompanyPhone { get; set; } = "+880 1700-000000";
    public string CompanyEmail { get; set; } = "info@enterpriseerp.com";
    public string RequisitionNo { get; set; } = string.Empty;
    public DateTime RequisitionDate { get; set; }
    public DateTime? RequiredDate { get; set; }
    public string Priority { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string WarehouseName { get; set; } = string.Empty;
    public string BranchName { get; set; } = string.Empty;
    public string RequesterName { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
    public string? Note { get; set; }
    public decimal TotalEstimatedCost { get; set; }
    public decimal TotalQty { get; set; }
    public List<PurchaseRequisitionPrintLineDto> Items { get; set; } = new();
    public string PreparedBy { get; set; } = string.Empty;
    public string VerifiedBy { get; set; } = "Purchase Auditor";
    public string ApprovedBy { get; set; } = string.Empty;
    public string ApprovalStatusText { get; set; } = string.Empty;
}

public class PurchaseRequisitionPrintLineDto
{
    public int SlNo { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string UnitName { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal EstimatedUnitPrice { get; set; }
    public decimal EstimatedTotalAmount { get; set; }
    public string? Notes { get; set; }
}

// SUPPLIER QUOTATION DTOs
public class SupplierQuotationListRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string QuotationNo { get; set; } = string.Empty;
    public Guid? RfqId { get; set; }
    public string? RfqCode { get; set; }
    public Guid? CsId { get; set; }
    public string? CsNumber { get; set; }
    public Guid? RequisitionId { get; set; }
    public string? RequisitionNo { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierPhone { get; set; }
    public string? SupplierEmail { get; set; }
    public string? SupplierAddress { get; set; }
    public DateTime QuotationDate { get; set; }
    public DateTime? ValidUntil { get; set; }
    public string Currency { get; set; } = "BDT";
    public string? PaymentTerms { get; set; }
    public string? DeliveryTerms { get; set; }
    public string? DeliveryLocation { get; set; }
    public int LeadTimeDays { get; set; }
    public decimal SubTotal { get; set; }
    public decimal ShippingCharges { get; set; }
    public decimal FreightCharges { get; set; }
    public decimal VatAmount { get; set; }
    public decimal OtherCharges { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TotalQty { get; set; }
    public string Status { get; set; } = "Pending";
    public string? SupplierNotes { get; set; }
    public int ItemsCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class SupplierQuotationKpiDto
{
    public int TotalQuotations { get; set; }
    public decimal TotalAmount { get; set; }
    public int PendingQuotations { get; set; }
    public int SelectedQuotations { get; set; }
}

public class SupplierQuotationListResponseDto
{
    public List<SupplierQuotationListRowDto> Items { get; set; } = new();
    public SupplierQuotationKpiDto Kpi { get; set; } = new();
}

public class SupplierQuotationDetailDto : SupplierQuotationListRowDto
{
    public List<SupplierQuotationItemDetailDto> Items { get; set; } = new();
}

public class SupplierQuotationItemDetailDto
{
    public Guid Id { get; set; }
    public Guid QuotationId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string? VariantName { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TaxRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal DiscountRate { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalPrice { get; set; }
    public string? Remarks { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public Guid? UnitId { get; set; }
    public string UnitName { get; set; } = string.Empty;
}

public record CreateSupplierQuotationFullRequest(
    Guid? CompanyId,
    string? QuotationNo,
    Guid? RequisitionId,
    Guid SupplierId,
    DateTime? QuotationDate,
    DateTime? ValidUntil,
    string? Currency,
    string? PaymentTerms,
    string? DeliveryTerms,
    string? DeliveryLocation,
    int? LeadTimeDays,
    decimal SubTotal,
    decimal ShippingCharges,
    decimal FreightCharges,
    decimal VatAmount,
    decimal OtherCharges,
    decimal TotalAmount,
    string? SupplierNotes,
    List<CreateSupplierQuotationItemDto>? Items,
    Guid? RfqId = null
);

public record CreateSupplierQuotationItemDto(
    Guid ProductId,
    decimal Quantity,
    decimal UnitPrice,
    decimal TaxRate,
    decimal TaxAmount,
    decimal DiscountRate,
    decimal DiscountAmount,
    decimal TotalPrice,
    string? Remarks,
    Guid? UnitId,
    Guid? ProductVariantId = null
);

// RFQ DTOs
public class RfqListRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string RfqCode { get; set; } = string.Empty;
    public Guid? RequisitionId { get; set; }
    public string? RequisitionNo { get; set; }
    public string RfqType { get; set; } = "Open Method";
    public DateTime RfqDate { get; set; }
    public DateTime? ExpectedDate { get; set; }
    public DateTime? TenderOpenDateTime { get; set; }
    public DateTime? SubmissionDateTime { get; set; }
    public string Urgency { get; set; } = "Medium";
    public string Currency { get; set; } = "BDT";
    public int MinimumSupplier { get; set; } = 1;
    public string? ShippingAddress { get; set; }
    public string? Purpose { get; set; }
    public string? TermsAndConditions { get; set; }
    public string? AcceptanceCriteria { get; set; }
    public string Status { get; set; } = "Approved";
    public Guid? ApprovalWorkflowId { get; set; }
    public int CurrentApprovalStep { get; set; } = 1;
    public int TotalApprovalSteps { get; set; } = 1;
    public string? CurrentApproverRole { get; set; }
    public string? RejectionReason { get; set; }
    public string Office { get; set; } = "MGM Head Office";
    public string ItemType { get; set; } = "Inventory Item";
    public int ItemsCount { get; set; }
    public int SuppliersCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class RfqDetailDto : RfqListRowDto
{
    public List<RfqItemDetailDto> Items { get; set; } = new();
    public List<RfqSupplierDetailDto> Suppliers { get; set; } = new();
}

public class RfqItemDetailDto
{
    public Guid Id { get; set; }
    public Guid RfqId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string? VariantName { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public string Uom { get; set; } = "PCS";
    public string? Brand { get; set; }
    public string? Specification { get; set; }
    public string? Description { get; set; }
}

public class RfqSupplierDetailDto
{
    public Guid Id { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string ResponseStatus { get; set; } = "Invited";
}

public class RfqDropdownDto
{
    public Guid Id { get; set; }
    public string RfqCode { get; set; } = string.Empty;
    public string Office { get; set; } = string.Empty;
    public string ItemType { get; set; } = string.Empty;
    public string RfqType { get; set; } = string.Empty;
    public DateTime RfqDate { get; set; }
    public DateTime? ExpectedDate { get; set; }
    public int ItemsCount { get; set; }
}

public record CreateRfqRequest(
    Guid? CompanyId,
    Guid? BranchId,
    Guid? RequisitionId,
    string? RfqCode,
    string? RfqType,
    DateTime? RfqDate,
    DateTime? ExpectedDate,
    DateTime? TenderOpenDateTime,
    DateTime? SubmissionDateTime,
    string? Urgency,
    string? Currency,
    int? MinimumSupplier,
    string? ShippingAddress,
    string? Purpose,
    string? TermsAndConditions,
    string? AcceptanceCriteria,
    string? Office,
    string? ItemType,
    List<Guid>? SupplierIds,
    List<CreateRfqItemDto>? Items
);

public record CreateRfqItemDto(
    Guid ProductId,
    decimal Quantity,
    string? Uom,
    string? Brand,
    string? Specification,
    string? Description,
    Guid? ProductVariantId = null
);

// Advance Comparative Statement DTOs
public class AdvanceCsListRowDto
{
    public Guid RfqId { get; set; }
    public string RfqCode { get; set; } = string.Empty;
    public string Office { get; set; } = "MGM Head Office";
    public DateTime RfqDate { get; set; }
    public DateTime? ExpectedReceiveDate { get; set; }
    public string RfqStatus { get; set; } = "Approved";
    public string CsStatus { get; set; } = "Pending Review";
    public string? ReviewComment { get; set; }
    public int QuotationsCount { get; set; }
    public int ItemsCount { get; set; }
    public string RequestedBy { get; set; } = "Enterprise Admin";
}

public class AdvanceCsMatrixDto
{
    public Guid RfqId { get; set; }
    public Guid? CsId { get; set; }
    public string RfqCode { get; set; } = string.Empty;
    public DateTime RfqDate { get; set; }
    public string Office { get; set; } = string.Empty;
    public string RequestedBy { get; set; } = string.Empty;
    public string CsStatus { get; set; } = "Pending";
    public int CurrentApprovalStep { get; set; } = 1;
    public int TotalApprovalSteps { get; set; } = 1;
    public string? CurrentApproverRole { get; set; }
    public string? RejectionReason { get; set; }
    public string? ReviewComment { get; set; }
    public string Currency { get; set; } = "BDT";
    public string? Purpose { get; set; }
    public List<AdvanceCsSupplierColumnDto> Suppliers { get; set; } = new();
    public List<AdvanceCsMatrixRowDto> Items { get; set; } = new();
}

public class AdvanceCsSupplierColumnDto
{
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public Guid QuotationId { get; set; }
    public string QuotationNo { get; set; } = string.Empty;
    public DateTime QuotationDate { get; set; }
    public string? DeliveryTerms { get; set; }
    public int LeadTimeDays { get; set; }
    public decimal TotalAmount { get; set; }
}

public class AdvanceCsMatrixRowDto
{
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string? VariantName { get; set; }
    public string Uom { get; set; } = "PCS";
    public decimal Quantity { get; set; }
    public string? Description { get; set; }
    public List<AdvanceCsBidDto> Bids { get; set; } = new();
}

public class AdvanceCsBidDto
{
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public Guid QuotationId { get; set; }
    public Guid QuotationItemId { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal DiscountRate { get; set; }
    public decimal DiscountAmount { get; set; }
    public bool IsDiscountFixedTk { get; set; }
    public decimal TaxRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalPrice { get; set; }
    public decimal NegotiatedRate { get; set; }
    public decimal NegotiatedTotal { get; set; }
    public bool IsAwarded { get; set; }
    public bool IsLowestPrice { get; set; }
    public string? DeliveryTerms { get; set; }
    public int LeadTimeDays { get; set; }
}

public class AdvanceCsBidRawDto
{
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public Guid QuotationId { get; set; }
    public Guid QuotationItemId { get; set; }
    public Guid ProductId { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal DiscountRate { get; set; }
    public decimal DiscountAmount { get; set; }
    public bool IsDiscountFixedTk { get; set; }
    public decimal TaxRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalPrice { get; set; }
    public decimal NegotiatedRate { get; set; }
    public decimal NegotiatedTotal { get; set; }
    public bool IsAwarded { get; set; }
    public string? DeliveryTerms { get; set; }
    public int LeadTimeDays { get; set; }
}

public record SaveAdvanceCsRequest(
    Guid RfqId,
    string? CsStatus,
    string? ReviewComment,
    List<SaveAdvanceCsItemDto>? Items,
    decimal? EvaluationScore = null,
    string? ApprovalReference = null
);

public record SaveAdvanceCsItemDto(
    Guid QuotationItemId,
    decimal NegotiatedRate,
    decimal NegotiatedTotal,
    bool IsAwarded
);

public record CreatePoFromCsRequest(
    Guid RfqId,
    Guid SupplierId
);

public class ComparativeStatementListDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid RfqId { get; set; }
    public string CsNumber { get; set; } = string.Empty;
    public string RfqCode { get; set; } = string.Empty;
    public string Office { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int CurrentApprovalStep { get; set; } = 1;
    public int TotalApprovalSteps { get; set; } = 1;
    public string? CurrentApproverRole { get; set; }
    public string? RejectionReason { get; set; }
    public string? ReviewComment { get; set; }
    public string ApprovedByName { get; set; } = string.Empty;
    public DateTime? ApprovedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public int SuppliersCount { get; set; }
    public int ItemsCount { get; set; }
}

public class GrnListDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public Guid WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public Guid? SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public Guid? PurchaseOrderId { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public string GrnNumber { get; set; } = string.Empty;
    public string? ChallanNumber { get; set; }
    public string? SupplierInvoiceNo { get; set; }
    public DateTime ReceivedDate { get; set; }
    public Guid ReceivedBy { get; set; }
    public string? ReceivedByName { get; set; }
    public decimal TotalReceivedQty { get; set; }
    public decimal TotalAcceptedQty { get; set; }
    public decimal TotalRejectedQty { get; set; }
    public string InspectionStatus { get; set; } = "Passed";
    public string Status { get; set; } = "Completed";
    public decimal SubTotal { get; set; }
    public string DiscountType { get; set; } = "percentage";
    public decimal DiscountValue { get; set; }
    public decimal TotalDiscount { get; set; }
    public decimal TotalTax { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal GrandTotal { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal DueAmount { get; set; }
    public string PaymentStatus { get; set; } = "due";
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class GrnDetailsDto : GrnListDto
{
    public List<GrnLineItemDto> Lines { get; set; } = new();
}

public class GrnLineItemDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid GoodsReceivedNoteId { get; set; }
    public Guid? PurchaseOrderItemId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string? VariantName { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public bool IsSerialProduct { get; set; }
    public Guid? UnitId { get; set; }
    public string? UnitName { get; set; }
    public decimal OrderedQuantity { get; set; }
    public decimal DeliveredQuantity { get; set; }
    public decimal AcceptedQuantity { get; set; }
    public decimal RejectedQuantity { get; set; }
    public decimal DamagedQuantity { get; set; }
    public decimal UnitCost { get; set; }
    public string? DiscountType { get; set; }
    public decimal DiscountValue { get; set; }
    public string? TaxType { get; set; }
    public decimal TaxValue { get; set; }
    public bool IsTaxInclusive { get; set; }
    public decimal LineTotal { get; set; }
    public string? BatchNumber { get; set; }
    public string? LotNumber { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsWarranty { get; set; }
    public int WarrantyPeriodMonths { get; set; }
    public DateTime? WarrantyStartDate { get; set; }
    public DateTime? WarrantyEndDate { get; set; }
    public string? SerialNumbersJson { get; set; }
    public List<string> SerialNumbers { get; set; } = new();
    public Guid? StorageLocationId { get; set; }
    public string? StorageLocation { get; set; }
    public string? Remarks { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreateGrnRequest(
    Guid? CompanyId,
    Guid? BranchId,
    Guid? WarehouseId,
    Guid? SupplierId,
    Guid? PurchaseOrderId,
    string? GrnNumber,
    string? ChallanNumber,
    string? SupplierInvoiceNo,
    DateTime? ReceivedDate,
    string? InspectionStatus,
    string? Status,
    decimal? SubTotal,
    string? DiscountType,
    decimal? DiscountValue,
    decimal? TotalDiscount,
    decimal? TotalTax,
    decimal? GrandTotal,
    decimal? PaidAmount,
    string? Notes,
    List<CreateGrnLineRequest>? Lines,
    decimal? ShippingCost = null
);

public record CreateGrnLineRequest(
    Guid? PurchaseOrderItemId,
    Guid ProductId,
    Guid? ProductVariantId,
    Guid? WarehouseId,
    Guid? UnitId,
    string? UnitName,
    decimal OrderedQuantity,
    decimal DeliveredQuantity,
    decimal AcceptedQuantity,
    decimal RejectedQuantity,
    decimal DamagedQuantity,
    decimal UnitCost,
    string? DiscountType,
    decimal? DiscountValue,
    string? TaxType,
    decimal? TaxValue,
    bool IsTaxInclusive,
    decimal? LineTotal,
    string? BatchNumber,
    string? LotNumber,
    DateTime? ManufacturingDate,
    DateTime? ExpiryDate,
    bool IsWarranty,
    int WarrantyPeriodMonths,
    DateTime? WarrantyStartDate,
    DateTime? WarrantyEndDate,
    List<string>? SerialNumbers,
    Guid? StorageLocationId,
    string? StorageLocation,
    string? Remarks
);

public class ThreeWayMatchDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid PurchaseOrderId { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public Guid? GoodsReceivedNoteId { get; set; }
    public string GrnNumber { get; set; } = string.Empty;
    public Guid PurchaseBillId { get; set; }
    public string BillNumber { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string MatchStatus { get; set; } = "Matched";
    public decimal PoQuantity { get; set; }
    public decimal GrnQuantity { get; set; }
    public decimal InvoicedQuantity { get; set; }
    public decimal PoUnitCost { get; set; }
    public decimal InvoicedUnitCost { get; set; }
    public decimal PoTotalAmount { get; set; }
    public decimal InvoicedTotalAmount { get; set; }
    public decimal VarianceAmount { get; set; }
    public decimal ToleranceAllowed { get; set; } = 5.0m;
    public bool IsVarianceApproved { get; set; }
    public string? AuditNotes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record ApproveMatchVarianceRequest(Guid Id);

public class SupplierEvaluationDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string SupplierCode { get; set; } = string.Empty;
    public string EvaluationPeriod { get; set; } = string.Empty;
    public decimal QualityScore { get; set; }
    public decimal DeliveryScore { get; set; }
    public decimal PricingScore { get; set; }
    public decimal ComplianceScore { get; set; }
    public decimal OverallRating { get; set; }
    public string Status { get; set; } = "Active";
    public string EvaluatorName { get; set; } = string.Empty;
    public string? Remarks { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreateSupplierEvaluationRequest(
    Guid? CompanyId,
    Guid SupplierId,
    string? EvaluationPeriod,
    decimal QualityScore,
    decimal DeliveryScore,
    decimal PricingScore,
    decimal ComplianceScore,
    string? Remarks
);

public class ImportLcDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string LcNumber { get; set; } = string.Empty;
    public string BankName { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public DateTime IssueDate { get; set; }
    public DateTime ExpiryDate { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public string Status { get; set; } = "Open";
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreateImportLcRequest(
    Guid? CompanyId,
    string LcNumber,
    string BankName,
    Guid SupplierId,
    DateTime? IssueDate,
    DateTime? ExpiryDate,
    decimal Amount,
    string? Currency,
    string? Status,
    string? Notes
);

public class ProcurementDashboardSummaryDto
{
    public decimal TotalPurchaseThisMonth { get; set; }
    public decimal TotalPurchaseThisYear { get; set; }
    public int PendingRequisitions { get; set; }
    public int PendingPurchaseOrders { get; set; }
    public int PendingApprovals { get; set; }
    public decimal TotalSupplierOutstanding { get; set; }
    public decimal TotalGoodsReceivedQty { get; set; }
    public decimal PurchaseReturnValue { get; set; }
    public List<MonthlySpendItemDto> MonthlySpendTrend { get; set; } = new();
    public List<CategorySpendItemDto> CategoryDistribution { get; set; } = new();
}

public class MonthlySpendItemDto
{
    public string Month { get; set; } = string.Empty;
    public decimal Amount { get; set; }
}

public class CategorySpendItemDto
{
    public string Category { get; set; } = string.Empty;
    public int Percentage { get; set; }
    public decimal Total { get; set; }
}

public class PurchaseOrderRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string? BranchName { get; set; }
    public Guid? CreatedBy { get; set; }
    public string? CreatedByName { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierPhone { get; set; }
    public string? SupplierEmail { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public DateTime? ExpectedDeliveryDate { get; set; }
    public Guid? RequisitionId { get; set; }
    public string? RequisitionNo { get; set; }
    public Guid? RfqId { get; set; }
    public string? RfqCode { get; set; }
    public Guid? CsId { get; set; }
    public string? CsNumber { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "draft";
    public int CurrentApprovalStep { get; set; } = 1;
    public int TotalApprovalSteps { get; set; } = 1;
    public string? CurrentApproverRole { get; set; }
    public string? RejectionReason { get; set; }
    public int ItemsCount { get; set; }
    public decimal TotalOrderedQty { get; set; }
    public decimal TotalReceivedQty { get; set; }
    public string? Notes { get; set; }
    public string? TermsAndConditions { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PurchaseOrderKpiDto
{
    public int TotalOrders { get; set; }
    public int DraftCount { get; set; }
    public int SentCount { get; set; }
    public int PartialCount { get; set; }
    public int CompletedCount { get; set; }
    public int CancelledCount { get; set; }
    public decimal TotalValue { get; set; }
}

public class PurchaseOrderListResponseDto
{
    public List<PurchaseOrderRowDto> Items { get; set; } = new();
    public PurchaseOrderKpiDto Kpi { get; set; } = new();
}

public class PurchaseOrderDetailsDto : PurchaseOrderRowDto
{
    public string? SupplierAddress { get; set; }
    public List<PurchaseOrderLineItemDto> Lines { get; set; } = new();
}

public class PurchaseOrderLineItemDto
{
    public Guid Id { get; set; }
    public Guid PurchaseOrderId { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string? VariantName { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public Guid? UnitId { get; set; }
    public string? UnitName { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TaxPercent { get; set; }
    public decimal TotalLineAmount { get; set; }
    public decimal ReceivedQuantity { get; set; }
    public decimal RemainingQuantity { get; set; }
    public string? Notes { get; set; }
}

public class CreatePurchaseOrderFullRequest
{
    public Guid? CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public Guid SupplierId { get; set; }
    public string? PoNumber { get; set; }
    public DateTime? OrderDate { get; set; }
    public DateTime? ExpectedDeliveryDate { get; set; }
    public Guid? RequisitionId { get; set; }
    public Guid? RfqId { get; set; }
    public Guid? CsId { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "draft";
    public string? Notes { get; set; }
    public string? TermsAndConditions { get; set; }
    public List<CreatePurchaseOrderLineRequest> Lines { get; set; } = new();
}

public class CreatePurchaseOrderLineRequest
{
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public Guid? UnitId { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TaxPercent { get; set; }
    public decimal TotalLineAmount { get; set; }
    public string? Notes { get; set; }
}

public class PurchasePaymentVoucherDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid PurchaseId { get; set; }
    public string InvoiceNo { get; set; } = string.Empty;
    public DateTime PurchaseDate { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string PaymentMethod { get; set; } = "Cash";
    public DateTime PaymentDate { get; set; }
    public decimal Amount { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Note { get; set; }
    public decimal InvoiceGrandTotal { get; set; }
    public decimal InvoicePaidAmount { get; set; }
    public decimal InvoiceDueAmount { get; set; }
    public string InvoicePaymentStatus { get; set; } = "unpaid";
    public DateTime CreatedAt { get; set; }
}

public class PurchasePaymentsListResponseDto
{
    public List<PurchasePaymentVoucherDto> Items { get; set; } = new();
    public PurchasePaymentKpiDto Kpi { get; set; } = new();
}

public class PurchasePaymentKpiDto
{
    public decimal TotalInvoiced { get; set; }
    public decimal TotalPaid { get; set; }
    public decimal TotalDue { get; set; }
    public int TotalVouchers { get; set; }
}

public class DueInvoiceDto
{
    public Guid Id { get; set; }
    public string InvoiceNo { get; set; } = string.Empty;
    public DateTime PurchaseDate { get; set; }
    public Guid SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public decimal GrandTotal { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal DueAmount { get; set; }
    public string PaymentStatus { get; set; } = "unpaid";
}

public class SupplierDueSummaryDto
{
    public Guid SupplierId { get; set; }
    public string SupplierCode { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string MobileNo { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public decimal ReturnAmount { get; set; }
    public decimal PaymentAmount { get; set; }
    public decimal DueAmount { get; set; }
    public int BillsCount { get; set; }
}

public class CreateStandalonePaymentRequest
{
    public Guid PurchaseId { get; set; }
    public Guid? SupplierId { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = "Cash";
    public DateTime? PaymentDate { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Note { get; set; }
}




