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
        [FromQuery] Guid? warehouseId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                p.""Id"", p.""TenantId"", p.""CompanyId"", p.""BranchId"", p.""WarehouseId"", p.""SupplierId"",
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
            WHERE p.""TenantId"" = @TenantId
              AND p.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR p.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
              AND (@Status IS NULL OR LOWER(p.""PurchaseStatus"") = LOWER(@Status))
              AND (@PaymentStatus IS NULL OR LOWER(p.""PaymentStatus"") = LOWER(@PaymentStatus))
              AND (@SupplierId IS NULL OR p.""SupplierId"" = @SupplierId)
              AND (@WarehouseId IS NULL OR p.""WarehouseId"" = @WarehouseId)
            ORDER BY p.""PurchaseDate"" DESC, p.""CreatedAt"" DESC;";

        var list = (await conn.QueryAsync<PurchaseListRowDto>(sql, new
        {
            TenantId = targetTenantId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : status.Trim(),
            PaymentStatus = string.IsNullOrWhiteSpace(paymentStatus) || paymentStatus.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : paymentStatus.Trim(),
            SupplierId = supplierId,
            WarehouseId = warehouseId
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

        decimal paidAmount = req.Payment != null && req.Payment.Amount > 0 ? req.Payment.Amount : 0;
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
            var insertPurchaseSql = @"
                INSERT INTO ""purchases"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                    ""InvoiceNo"", ""PurchaseDate"", ""SubTotal"", ""TotalDiscount"", ""TotalTax"",
                    ""ShippingCost"", ""GrandTotal"", ""TotalQty"", ""PurchaseStatus"", ""PaymentStatus"",
                    ""PaidAmount"", ""DueAmount"", ""Notes"", ""DocumentUrl"", ""CreatedBy""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @BranchId, @WarehouseId, @SupplierId,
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

                foreach (var item in req.Items)
                {
                    var lineWarehouseId = item.WarehouseId ?? req.WarehouseId;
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
                }
            }

            if (req.Payment != null && req.Payment.Amount > 0)
            {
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
                    PurchaseId = newPurchaseId,
                    SupplierId = req.SupplierId,
                    PaymentMethod = req.Payment.PaymentMethod ?? "Cash",
                    PaymentDate = req.Payment.PaymentDate ?? DateTime.UtcNow,
                    req.Payment.Amount,
                    req.Payment.ReferenceNo,
                    req.Payment.Note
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
        var sql = @"UPDATE ""purchases"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;";
        var rows = await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        if (rows == 0) return NotFound(ApiResponse<bool>.Fail("Purchase not found."));

        return Ok(ApiResponse<bool>.Ok(true, "Purchase invoice deleted successfully."));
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

    [HttpPost("purchases/{id:guid}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,WarehouseManager")]
    public async Task<IActionResult> UpdatePurchaseStatus(Guid id, [FromBody] UpdatePurchaseStatusRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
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
    public async Task<IActionResult> GetSuppliersDropdown([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", ""Email"", ""Phone"", ""Address"", ""TaxNumber"",
                   ""CreditLimit"", ""CreditDays"", ""Balance"", ""IsActive"", ""CreatedAt""
            FROM ""businesspartners""
            WHERE ""TenantId"" = @TenantId AND ""Type"" IN (2, 3) AND ""IsDeleted"" = FALSE
            ORDER BY ""Name"" ASC;";
        var list = await conn.QueryAsync<SupplierRowDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<SupplierRowDto>>.Ok(list));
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

public class PurchaseListRowDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public Guid? WarehouseId { get; set; }
    public Guid SupplierId { get; set; }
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
    CreatePurchasePaymentDto? Payment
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
    int WarrantyMonths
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



