using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/ecommerce")]
public class EcommerceSalesController : ControllerBase
{
    private readonly IDbConnectionFactory _dbConnectionFactory;
    private static readonly Guid DefaultTenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");
    private static readonly Guid DefaultCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    public EcommerceSalesController(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    private static async Task EnsureSchemaAsync(IDbConnection conn, IDbTransaction? tx = null)
    {
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS ""ecomsales"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""CompanyId"" UUID NOT NULL,
                ""InvoiceNo"" VARCHAR(100) NOT NULL,
                ""CustomerId"" UUID,
                ""WarehouseId"" UUID,
                ""SaleDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""SaleTo"" VARCHAR(50) NOT NULL DEFAULT 'customer',
                ""SubTotal"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""DiscountType"" VARCHAR(20) NOT NULL DEFAULT 'fixed',
                ""DiscountValue"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalDiscount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TaxType"" VARCHAR(20) NOT NULL DEFAULT 'percentage',
                ""TaxValue"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalTax"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""GrandTotal"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""PaidAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""DueAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""PaymentStatus"" VARCHAR(30) NOT NULL DEFAULT 'unpaid',
                ""SalesStatus"" VARCHAR(30) NOT NULL DEFAULT 'pending',
                ""Notes"" TEXT,
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""UpdatedAt"" TIMESTAMPTZ
            );

            CREATE TABLE IF NOT EXISTS ""ecomsaleitems"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""SaleId"" UUID NOT NULL REFERENCES ""ecomsales""(""Id"") ON DELETE CASCADE,
                ""ProductId"" UUID NOT NULL,
                ""ProductVariantId"" UUID,
                ""UnitId"" UUID,
                ""Quantity"" NUMERIC(18,2) NOT NULL DEFAULT 1,
                ""UnitPrice"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Discount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Tax"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Total"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""BatchNumber"" VARCHAR(100),
                ""SerialNumbersJson"" TEXT
            );

            CREATE TABLE IF NOT EXISTS ""ecomsalepayments"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""SaleId"" UUID NOT NULL REFERENCES ""ecomsales""(""Id"") ON DELETE CASCADE,
                ""PaymentMethod"" VARCHAR(50) NOT NULL DEFAULT 'cash',
                ""Amount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""ReferenceNo"" VARCHAR(100),
                ""PaymentDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ""ecomsalescarts"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""CartNumber"" VARCHAR(100) NOT NULL,
                ""CustomerId"" UUID,
                ""WarehouseId"" UUID,
                ""Status"" VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
                ""SubTotal"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""DiscountAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TaxAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""GrandTotal"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Notes"" TEXT,
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""UpdatedAt"" TIMESTAMPTZ
            );

            CREATE TABLE IF NOT EXISTS ""ecomsalescartitems"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""CartId"" UUID NOT NULL REFERENCES ""ecomsalescarts""(""Id"") ON DELETE CASCADE,
                ""ProductId"" UUID NOT NULL,
                ""ProductVariantId"" UUID,
                ""Quantity"" NUMERIC(18,2) NOT NULL DEFAULT 1,
                ""UnitPrice"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Total"" NUMERIC(18,2) NOT NULL DEFAULT 0
            );", transaction: tx);
    }

    // =========================================================================
    // 1. SALES (INVOICES & POS)
    // =========================================================================
    [HttpGet("sales")]
    public async Task<IActionResult> GetSales(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 10,
        [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        page = Math.Max(1, page);
        limit = Math.Clamp(limit, 1, 100);
        int offset = (page - 1) * limit;

        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);

        var p = new
        {
            TenantId = tid,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status == "all" ? null : status.Trim().ToLowerInvariant(),
            Limit = limit,
            Offset = offset
        };

        var total = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*)
            FROM ""ecomsales"" s
            LEFT JOIN ""businesspartners"" bp ON s.""CustomerId"" = bp.""Id""
            WHERE s.""TenantId"" = @TenantId AND s.""IsDeleted"" = FALSE
              AND (@Status IS NULL OR LOWER(s.""SalesStatus"") = @Status)
              AND (@Search IS NULL OR s.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'));", p);

        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT
                s.""Id"" AS ""id"",
                s.""InvoiceNo"" AS ""invoice_no"",
                s.""CustomerId"" AS ""customer_id"",
                COALESCE(bp.""Name"", 'Walk-in Customer') AS ""customer_name"",
                s.""WarehouseId"" AS ""warehouse_id"",
                COALESCE(w.""Name"", 'Main Warehouse') AS ""warehouse_name"",
                s.""SaleDate"" AS ""sale_date"",
                s.""SaleTo"" AS ""sale_to"",
                s.""SubTotal"" AS ""sub_total"",
                s.""TotalDiscount"" AS ""total_discount"",
                s.""TotalTax"" AS ""total_tax"",
                s.""ShippingCost"" AS ""shipping_cost"",
                s.""GrandTotal"" AS ""grand_total"",
                s.""PaidAmount"" AS ""paid_amount"",
                s.""DueAmount"" AS ""due_amount"",
                s.""PaymentStatus"" AS ""payment_status"",
                s.""SalesStatus"" AS ""sales_status"",
                s.""Notes"" AS ""notes"",
                s.""CreatedAt"" AS ""created_at""
            FROM ""ecomsales"" s
            LEFT JOIN ""businesspartners"" bp ON s.""CustomerId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON s.""WarehouseId"" = w.""Id""
            WHERE s.""TenantId"" = @TenantId AND s.""IsDeleted"" = FALSE
              AND (@Status IS NULL OR LOWER(s.""SalesStatus"") = @Status)
              AND (@Search IS NULL OR s.""InvoiceNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY s.""SaleDate"" DESC, s.""CreatedAt"" DESC
            LIMIT @Limit OFFSET @Offset;", p)).ToList();

        int totalPage = Math.Max(1, (int)Math.Ceiling(total / (double)limit));
        return Ok(new
        {
            success = true,
            data = rows,
            total,
            page,
            totalPage,
            isNextPage = page < totalPage,
            isPrevPage = page > 1
        });
    }

    [HttpGet("sales/{id:guid}")]
    public async Task<IActionResult> GetSaleById(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);

        var header = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT
                s.""Id"" AS ""id"",
                s.""InvoiceNo"" AS ""invoice_no"",
                s.""CustomerId"" AS ""customer_id"",
                COALESCE(bp.""Name"", 'Walk-in Customer') AS ""customer_name"",
                bp.""Phone"" AS ""customer_phone"",
                bp.""Email"" AS ""customer_email"",
                s.""WarehouseId"" AS ""warehouse_id"",
                COALESCE(w.""Name"", 'Main Warehouse') AS ""warehouse_name"",
                s.""SaleDate"" AS ""sale_date"",
                s.""SaleTo"" AS ""sale_to"",
                s.""SubTotal"" AS ""sub_total"",
                s.""DiscountType"" AS ""discount_type"",
                s.""DiscountValue"" AS ""discount_value"",
                s.""TotalDiscount"" AS ""total_discount"",
                s.""TaxType"" AS ""tax_type"",
                s.""TaxValue"" AS ""tax_value"",
                s.""TotalTax"" AS ""total_tax"",
                s.""ShippingCost"" AS ""shipping_cost"",
                s.""GrandTotal"" AS ""grand_total"",
                s.""PaidAmount"" AS ""paid_amount"",
                s.""DueAmount"" AS ""due_amount"",
                s.""PaymentStatus"" AS ""payment_status"",
                s.""SalesStatus"" AS ""sales_status"",
                s.""Notes"" AS ""notes""
            FROM ""ecomsales"" s
            LEFT JOIN ""businesspartners"" bp ON s.""CustomerId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON s.""WarehouseId"" = w.""Id""
            WHERE s.""Id"" = @Id AND s.""TenantId"" = @TenantId AND s.""IsDeleted"" = FALSE;", new { Id = id, TenantId = tid });

        if (header == null) return NotFound(ApiResponse<object>.Fail("Sale not found."));

        var items = (await conn.QueryAsync<dynamic>(@"
            SELECT
                si.""Id"" AS ""id"",
                si.""ProductId"" AS ""product_id"",
                COALESCE(p.""Name"", 'Product') AS ""product_name"",
                COALESCE(p.""SKU"", '') AS ""sku"",
                si.""ProductVariantId"" AS ""product_variant_id"",
                si.""UnitId"" AS ""unit_id"",
                COALESCE(u.""Name"", 'Pcs') AS ""unit_name"",
                si.""Quantity"" AS ""quantity"",
                si.""UnitPrice"" AS ""unit_price"",
                si.""Discount"" AS ""discount"",
                si.""Tax"" AS ""tax"",
                si.""Total"" AS ""total"",
                si.""BatchNumber"" AS ""batch_number"",
                si.""SerialNumbersJson"" AS ""serial_numbers_json""
            FROM ""ecomsaleitems"" si
            LEFT JOIN ""products"" p ON si.""ProductId"" = p.""Id""
            LEFT JOIN ""units"" u ON si.""UnitId"" = u.""Id""
            WHERE si.""SaleId"" = @Id;", new { Id = id })).ToList();

        var payments = (await conn.QueryAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""PaymentMethod"" AS ""payment_method"", ""Amount"" AS ""amount"", ""ReferenceNo"" AS ""reference_no"", ""PaymentDate"" AS ""payment_date""
            FROM ""ecomsalepayments"" WHERE ""SaleId"" = @Id ORDER BY ""PaymentDate"" DESC;", new { Id = id })).ToList();

        return Ok(ApiResponse<object>.Ok(new { sale = header, items, payments }));
    }

    [HttpPost("sales")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,EcommerceManager")]
    public async Task<IActionResult> CreateSale([FromBody] CreateEcomSaleRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            await EnsureSchemaAsync(conn, tx);
            string invoiceNo = string.IsNullOrWhiteSpace(req.InvoiceNo)
                ? $"INV-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}"
                : req.InvoiceNo.Trim();

            decimal subTotal = req.Items?.Sum(i => i.Quantity * i.UnitPrice) ?? req.SubTotal;
            decimal totalDiscount = req.TotalDiscount;
            decimal totalTax = req.TotalTax;
            decimal grandTotal = req.GrandTotal > 0 ? req.GrandTotal : Math.Max(0, subTotal - totalDiscount + totalTax + req.ShippingCost);
            decimal paidAmount = req.Payments?.Sum(p => p.Amount) ?? req.PaidAmount;
            decimal dueAmount = Math.Max(0, grandTotal - paidAmount);
            string payStatus = paidAmount <= 0 ? "unpaid" : (dueAmount <= 0 ? "paid" : "partial");
            string saleStatus = string.IsNullOrWhiteSpace(req.SalesStatus) ? "completed" : req.SalesStatus.Trim().ToLowerInvariant();

            await conn.ExecuteAsync(@"
                INSERT INTO ""ecomsales"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""InvoiceNo"", ""CustomerId"", ""WarehouseId"",
                    ""SaleDate"", ""SaleTo"", ""SubTotal"", ""DiscountType"", ""DiscountValue"", ""TotalDiscount"",
                    ""TaxType"", ""TaxValue"", ""TotalTax"", ""ShippingCost"", ""GrandTotal"",
                    ""PaidAmount"", ""DueAmount"", ""PaymentStatus"", ""SalesStatus"", ""Notes""
                ) VALUES (
                    @Id, @TenantId, @CompanyId, @InvoiceNo, @CustomerId, @WarehouseId,
                    @SaleDate, @SaleTo, @SubTotal, @DiscountType, @DiscountValue, @TotalDiscount,
                    @TaxType, @TaxValue, @TotalTax, @ShippingCost, @GrandTotal,
                    @PaidAmount, @DueAmount, @PaymentStatus, @SalesStatus, @Notes
                );", new
            {
                Id = newId,
                TenantId = tid,
                CompanyId = DefaultCompanyId,
                InvoiceNo = invoiceNo,
                req.CustomerId,
                req.WarehouseId,
                SaleDate = req.SaleDate ?? DateTime.UtcNow,
                SaleTo = req.SaleTo ?? "customer",
                SubTotal = subTotal,
                DiscountType = req.DiscountType ?? "fixed",
                req.DiscountValue,
                TotalDiscount = totalDiscount,
                TaxType = req.TaxType ?? "percentage",
                req.TaxValue,
                TotalTax = totalTax,
                req.ShippingCost,
                GrandTotal = grandTotal,
                PaidAmount = paidAmount,
                DueAmount = dueAmount,
                PaymentStatus = payStatus,
                SalesStatus = saleStatus,
                req.Notes
            }, tx);

            if (req.Items != null)
            {
                foreach (var it in req.Items)
                {
                    var serials = (it.SerialNumbers ?? new List<string>()).Where(s => !string.IsNullOrWhiteSpace(s)).Select(s => s.Trim()).ToList();
                    string? serialsJson = serials.Count > 0 ? System.Text.Json.JsonSerializer.Serialize(serials) : null;
                    decimal lineTotal = it.Total > 0 ? it.Total : Math.Max(0, (it.Quantity * it.UnitPrice) - it.Discount + it.Tax);

                    await conn.ExecuteAsync(@"
                        INSERT INTO ""ecomsaleitems"" (
                            ""Id"", ""SaleId"", ""ProductId"", ""ProductVariantId"", ""UnitId"",
                            ""Quantity"", ""UnitPrice"", ""Discount"", ""Tax"", ""Total"", ""BatchNumber"", ""SerialNumbersJson""
                        ) VALUES (
                            gen_random_uuid(), @SaleId, @ProductId, @ProductVariantId, @UnitId,
                            @Quantity, @UnitPrice, @Discount, @Tax, @Total, @BatchNumber, @SerialNumbersJson
                        );", new
                    {
                        SaleId = newId,
                        it.ProductId,
                        it.ProductVariantId,
                        it.UnitId,
                        it.Quantity,
                        it.UnitPrice,
                        it.Discount,
                        it.Tax,
                        Total = lineTotal,
                        it.BatchNumber,
                        SerialNumbersJson = serialsJson
                    }, tx);

                    if (saleStatus == "completed" && req.WarehouseId.HasValue)
                    {
                        await conn.ExecuteAsync(@"
                            UPDATE ""stockitems""
                            SET ""CurrentStock"" = GREATEST(0, COALESCE(""CurrentStock"", 0) - @Qty),
                                ""AvailableStock"" = GREATEST(0, COALESCE(""AvailableStock"", 0) - @Qty)
                            WHERE ""TenantId"" = @TenantId AND ""WarehouseId"" = @WarehouseId AND ""ProductId"" = @ProductId;",
                            new { TenantId = tid, WarehouseId = req.WarehouseId.Value, it.ProductId, Qty = it.Quantity }, tx);
                    }

                    if (serials.Count > 0)
                    {
                        await conn.ExecuteAsync(@"
                            UPDATE ""productserialnumbers""
                            SET ""Status"" = 'Sold'
                            WHERE ""TenantId"" = @TenantId AND LOWER(""SerialNumber"") = ANY(@Serials);",
                            new { TenantId = tid, Serials = serials.Select(s => s.ToLowerInvariant()).ToArray() }, tx);
                    }
                }
            }

            if (req.Payments != null)
            {
                foreach (var pm in req.Payments)
                {
                    if (pm.Amount <= 0) continue;
                    await conn.ExecuteAsync(@"
                        INSERT INTO ""ecomsalepayments"" (""Id"", ""SaleId"", ""PaymentMethod"", ""Amount"", ""ReferenceNo"")
                        VALUES (gen_random_uuid(), @SaleId, @PaymentMethod, @Amount, @ReferenceNo);",
                        new { SaleId = newId, PaymentMethod = pm.PaymentMethod ?? "cash", pm.Amount, pm.ReferenceNo }, tx);
                }
            }

            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newId, $"Sale {invoiceNo} created successfully."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create sale: {ex.Message}"));
        }
    }

    [HttpPut("sales/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,EcommerceManager")]
    public async Task<IActionResult> UpdateSale(Guid id, [FromBody] UpdateEcomSaleRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        await conn.ExecuteAsync(@"
            UPDATE ""ecomsales""
            SET ""CustomerId"" = COALESCE(@CustomerId, ""CustomerId""),
                ""WarehouseId"" = COALESCE(@WarehouseId, ""WarehouseId""),
                ""SalesStatus"" = COALESCE(@SalesStatus, ""SalesStatus""),
                ""PaymentStatus"" = COALESCE(@PaymentStatus, ""PaymentStatus""),
                ""Notes"" = @Notes,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { Id = id, TenantId = tid, req.CustomerId, req.WarehouseId, req.SalesStatus, req.PaymentStatus, req.Notes });
        return Ok(ApiResponse<bool>.Ok(true, "Sale updated successfully."));
    }

    [HttpPost("sales/{id:guid}/complete")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,EcommerceManager")]
    public async Task<IActionResult> CompleteSale(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"UPDATE ""ecomsales"" SET ""SalesStatus"" = 'completed', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Sale marked as completed."));
    }

    [HttpPost("sales/{id:guid}/cancel")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,EcommerceManager")]
    public async Task<IActionResult> CancelSale(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"UPDATE ""ecomsales"" SET ""SalesStatus"" = 'cancelled', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Sale cancelled."));
    }

    [HttpDelete("sales/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,EcommerceManager")]
    public async Task<IActionResult> DeleteSale(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"UPDATE ""ecomsales"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Sale deleted."));
    }

    [HttpDelete("sales/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteSale(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"DELETE FROM ""ecomsaleitems"" WHERE ""SaleId"" = @Id;", new { Id = id });
        await conn.ExecuteAsync(@"DELETE FROM ""ecomsalepayments"" WHERE ""SaleId"" = @Id;", new { Id = id });
        var affected = await conn.ExecuteAsync(@"DELETE FROM ""ecomsales"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sale not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sale permanently purged."));
    }

    // =========================================================================
    // 2. SALES CARTS
    // =========================================================================
    [HttpGet("sales-carts")]
    public async Task<IActionResult> GetSalesCarts(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 10,
        [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        page = Math.Max(1, page);
        limit = Math.Clamp(limit, 1, 100);
        int offset = (page - 1) * limit;

        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);

        var p = new
        {
            TenantId = tid,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status == "all" ? null : status.Trim().ToUpperInvariant(),
            Limit = limit,
            Offset = offset
        };

        var total = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*)
            FROM ""ecomsalescarts"" c
            LEFT JOIN ""businesspartners"" bp ON c.""CustomerId"" = bp.""Id""
            WHERE c.""TenantId"" = @TenantId AND c.""IsDeleted"" = FALSE
              AND (@Status IS NULL OR UPPER(c.""Status"") = @Status)
              AND (@Search IS NULL OR c.""CartNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'));", p);

        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT
                c.""Id"" AS ""id"",
                c.""CartNumber"" AS ""cart_number"",
                c.""CustomerId"" AS ""customer_id"",
                COALESCE(bp.""Name"", 'Walk-in Customer') AS ""customer_name"",
                c.""WarehouseId"" AS ""warehouse_id"",
                COALESCE(w.""Name"", 'Main Warehouse') AS ""warehouse_name"",
                c.""Status"" AS ""status"",
                c.""SubTotal"" AS ""sub_total"",
                c.""DiscountAmount"" AS ""discount_amount"",
                c.""TaxAmount"" AS ""tax_amount"",
                c.""GrandTotal"" AS ""grand_total"",
                (SELECT COUNT(*) FROM ""ecomsalescartitems"" ci WHERE ci.""CartId"" = c.""Id"") AS ""items_count"",
                c.""Notes"" AS ""notes"",
                c.""CreatedAt"" AS ""created_at""
            FROM ""ecomsalescarts"" c
            LEFT JOIN ""businesspartners"" bp ON c.""CustomerId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON c.""WarehouseId"" = w.""Id""
            WHERE c.""TenantId"" = @TenantId AND c.""IsDeleted"" = FALSE
              AND (@Status IS NULL OR UPPER(c.""Status"") = @Status)
              AND (@Search IS NULL OR c.""CartNumber"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY c.""CreatedAt"" DESC
            LIMIT @Limit OFFSET @Offset;", p)).ToList();

        int totalPage = Math.Max(1, (int)Math.Ceiling(total / (double)limit));
        return Ok(new { success = true, data = rows, total, page, totalPage });
    }

    [HttpGet("sales-carts/{id:guid}")]
    public async Task<IActionResult> GetSalesCartById(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);

        var cart = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT
                c.""Id"" AS ""id"", c.""CartNumber"" AS ""cart_number"", c.""CustomerId"" AS ""customer_id"",
                COALESCE(bp.""Name"", 'Walk-in Customer') AS ""customer_name"",
                c.""WarehouseId"" AS ""warehouse_id"", COALESCE(w.""Name"", 'Main Warehouse') AS ""warehouse_name"",
                c.""Status"" AS ""status"", c.""SubTotal"" AS ""sub_total"", c.""DiscountAmount"" AS ""discount_amount"",
                c.""TaxAmount"" AS ""tax_amount"", c.""GrandTotal"" AS ""grand_total"", c.""Notes"" AS ""notes"", c.""CreatedAt"" AS ""created_at""
            FROM ""ecomsalescarts"" c
            LEFT JOIN ""businesspartners"" bp ON c.""CustomerId"" = bp.""Id""
            LEFT JOIN ""warehouses"" w ON c.""WarehouseId"" = w.""Id""
            WHERE c.""Id"" = @Id AND c.""TenantId"" = @TenantId AND c.""IsDeleted"" = FALSE;", new { Id = id, TenantId = tid });

        if (cart == null) return NotFound(ApiResponse<object>.Fail("Sales cart not found."));

        var items = (await conn.QueryAsync<dynamic>(@"
            SELECT ci.""Id"" AS ""id"", ci.""ProductId"" AS ""product_id"", COALESCE(p.""Name"", 'Product') AS ""product_name"",
                   COALESCE(p.""SKU"", '') AS ""sku"", ci.""ProductVariantId"" AS ""product_variant_id"",
                   ci.""Quantity"" AS ""quantity"", ci.""UnitPrice"" AS ""unit_price"", ci.""Total"" AS ""total""
            FROM ""ecomsalescartitems"" ci
            LEFT JOIN ""products"" p ON ci.""ProductId"" = p.""Id""
            WHERE ci.""CartId"" = @Id;", new { Id = id })).ToList();

        return Ok(ApiResponse<object>.Ok(new { cart, items }));
    }

    [HttpPost("sales-carts")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,EcommerceManager")]
    public async Task<IActionResult> CreateSalesCart([FromBody] SaveSalesCartRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await EnsureSchemaAsync(conn, tx);
            string cartNo = $"CART-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}";
            decimal subTotal = req.Items?.Sum(i => i.Quantity * i.UnitPrice) ?? 0;
            decimal grandTotal = Math.Max(0, subTotal - req.DiscountAmount + req.TaxAmount);

            await conn.ExecuteAsync(@"
                INSERT INTO ""ecomsalescarts"" (""Id"", ""TenantId"", ""CartNumber"", ""CustomerId"", ""WarehouseId"", ""Status"", ""SubTotal"", ""DiscountAmount"", ""TaxAmount"", ""GrandTotal"", ""Notes"")
                VALUES (@Id, @TenantId, @CartNumber, @CustomerId, @WarehouseId, @Status, @SubTotal, @DiscountAmount, @TaxAmount, @GrandTotal, @Notes);",
                new { Id = newId, TenantId = tid, CartNumber = cartNo, req.CustomerId, req.WarehouseId, Status = req.Status ?? "ACTIVE", SubTotal = subTotal, req.DiscountAmount, req.TaxAmount, GrandTotal = grandTotal, req.Notes }, tx);

            if (req.Items != null)
            {
                foreach (var it in req.Items)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO ""ecomsalescartitems"" (""Id"", ""CartId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"", ""Total"")
                        VALUES (gen_random_uuid(), @CartId, @ProductId, @ProductVariantId, @Quantity, @UnitPrice, @Total);",
                        new { CartId = newId, it.ProductId, it.ProductVariantId, it.Quantity, it.UnitPrice, Total = it.Quantity * it.UnitPrice }, tx);
                }
            }
            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(newId, $"Cart {cartNo} created."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create cart: {ex.Message}"));
        }
    }

    [HttpPut("sales-carts/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,EcommerceManager")]
    public async Task<IActionResult> UpdateSalesCart(Guid id, [FromBody] SaveSalesCartRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await EnsureSchemaAsync(conn, tx);
            decimal subTotal = req.Items?.Sum(i => i.Quantity * i.UnitPrice) ?? 0;
            decimal grandTotal = Math.Max(0, subTotal - req.DiscountAmount + req.TaxAmount);

            await conn.ExecuteAsync(@"
                UPDATE ""ecomsalescarts""
                SET ""CustomerId"" = @CustomerId, ""WarehouseId"" = @WarehouseId, ""Status"" = COALESCE(@Status, ""Status""),
                    ""SubTotal"" = @SubTotal, ""DiscountAmount"" = @DiscountAmount, ""TaxAmount"" = @TaxAmount,
                    ""GrandTotal"" = @GrandTotal, ""Notes"" = @Notes, ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
                new { Id = id, TenantId = tid, req.CustomerId, req.WarehouseId, req.Status, SubTotal = subTotal, req.DiscountAmount, req.TaxAmount, GrandTotal = grandTotal, req.Notes }, tx);

            await conn.ExecuteAsync(@"DELETE FROM ""ecomsalescartitems"" WHERE ""CartId"" = @Id;", new { Id = id }, tx);
            if (req.Items != null)
            {
                foreach (var it in req.Items)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO ""ecomsalescartitems"" (""Id"", ""CartId"", ""ProductId"", ""ProductVariantId"", ""Quantity"", ""UnitPrice"", ""Total"")
                        VALUES (gen_random_uuid(), @CartId, @ProductId, @ProductVariantId, @Quantity, @UnitPrice, @Total);",
                        new { CartId = id, it.ProductId, it.ProductVariantId, it.Quantity, it.UnitPrice, Total = it.Quantity * it.UnitPrice }, tx);
                }
            }
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Cart updated."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to update cart: {ex.Message}"));
        }
    }

    [HttpPost("sales-carts/{id:guid}/checkout")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,EcommerceManager")]
    public async Task<IActionResult> CheckoutSalesCart(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        await conn.ExecuteAsync(@"UPDATE ""ecomsalescarts"" SET ""Status"" = 'COMPLETED', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Cart checked out successfully."));
    }

    [HttpDelete("sales-carts/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,EcommerceManager")]
    public async Task<IActionResult> DeleteSalesCart(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"UPDATE ""ecomsalescarts"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Cart deleted."));
    }

    // =========================================================================
    // 3. WARRANTY CLAIMS (ADD/DETAIL/EDIT/DELETE)
    // =========================================================================
    [HttpGet("warranty-claims")]
    public async Task<IActionResult> GetWarrantyClaims(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 10,
        [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        page = Math.Max(1, page);
        limit = Math.Clamp(limit, 1, 100);
        int offset = (page - 1) * limit;

        using var conn = _dbConnectionFactory.CreateConnection();
        var hasClaims = await conn.ExecuteScalarAsync<string?>(@"SELECT to_regclass('public.warrantyclaims')::text;");
        if (hasClaims == null)
        {
            return Ok(new { success = true, data = Array.Empty<object>(), total = 0, page, totalPage = 1 });
        }

        var p = new
        {
            TenantId = tid,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            Status = string.IsNullOrWhiteSpace(status) || status == "all" ? null : status.Trim().ToLowerInvariant(),
            Limit = limit,
            Offset = offset
        };

        var total = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*) FROM ""warrantyclaims"" wc
            WHERE wc.""TenantId"" = @TenantId
              AND (@Status IS NULL OR LOWER(wc.""Status"") = @Status)
              AND (@Search IS NULL OR wc.""ClaimNumber"" ILIKE CONCAT('%', @Search, '%') OR wc.""CustomerIssue"" ILIKE CONCAT('%', @Search, '%'));", p);

        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT wc.""Id"" AS ""id"", wc.""ClaimNumber"" AS ""claim_number"", wc.""WarrantyId"" AS ""warranty_id"",
                   wc.""ClaimDate"" AS ""claim_date"", wc.""CustomerIssue"" AS ""description"",
                   wc.""Status"" AS ""status"", wc.""ApprovalStatus"" AS ""approval_status"",
                   wc.""Resolution"" AS ""resolution"", w.""SerialNumber"" AS ""serial_number"",
                   COALESCE(prod.""Name"", 'Product') AS ""product_name""
            FROM ""warrantyclaims"" wc
            LEFT JOIN ""warranties"" w ON wc.""WarrantyId"" = w.""Id""
            LEFT JOIN ""products"" prod ON w.""ProductId"" = prod.""Id""
            WHERE wc.""TenantId"" = @TenantId
              AND (@Status IS NULL OR LOWER(wc.""Status"") = @Status)
              AND (@Search IS NULL OR wc.""ClaimNumber"" ILIKE CONCAT('%', @Search, '%') OR wc.""CustomerIssue"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY wc.""ClaimDate"" DESC
            LIMIT @Limit OFFSET @Offset;", p)).ToList();

        int totalPage = Math.Max(1, (int)Math.Ceiling(total / (double)limit));
        return Ok(new { success = true, data = rows, total, page, totalPage });
    }

    [HttpGet("warranty-claims/{id:guid}")]
    public async Task<IActionResult> GetWarrantyClaimById(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        var row = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT wc.""Id"" AS ""id"", wc.""ClaimNumber"" AS ""claim_number"", wc.""WarrantyId"" AS ""warranty_id"",
                   wc.""ClaimDate"" AS ""claim_date"", wc.""CustomerIssue"" AS ""description"",
                   wc.""Status"" AS ""status"", wc.""ApprovalStatus"" AS ""approval_status"",
                   wc.""Resolution"" AS ""resolution"", w.""SerialNumber"" AS ""serial_number"",
                   COALESCE(prod.""Name"", 'Product') AS ""product_name""
            FROM ""warrantyclaims"" wc
            LEFT JOIN ""warranties"" w ON wc.""WarrantyId"" = w.""Id""
            LEFT JOIN ""products"" prod ON w.""ProductId"" = prod.""Id""
            WHERE wc.""Id"" = @Id AND wc.""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (row == null) return NotFound(ApiResponse<object>.Fail("Warranty claim not found."));
        return Ok(ApiResponse<object>.Ok(row));
    }

    [HttpPut("warranty-claims/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,EcommerceManager")]
    public async Task<IActionResult> UpdateWarrantyClaim(Guid id, [FromBody] UpdateEcomWarrantyClaimRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"
            UPDATE ""warrantyclaims""
            SET ""CustomerIssue"" = COALESCE(@Description, ""CustomerIssue""),
                ""Status"" = COALESCE(@Status, ""Status""),
                ""Resolution"" = COALESCE(@Resolution, ""Resolution"")
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = tid, req.Description, req.Status, req.Resolution });
        return Ok(ApiResponse<bool>.Ok(true, "Warranty claim updated."));
    }

    [HttpDelete("warranty-claims/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,EcommerceManager")]
    public async Task<IActionResult> DeleteWarrantyClaim(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await conn.ExecuteAsync(@"DELETE FROM ""warrantyclaims"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Warranty claim deleted."));
    }
}

public record CreateEcomSaleRequest(
    string? InvoiceNo,
    Guid? CustomerId,
    Guid? WarehouseId,
    DateTime? SaleDate,
    string? SaleTo,
    decimal SubTotal,
    string? DiscountType,
    decimal DiscountValue,
    decimal TotalDiscount,
    string? TaxType,
    decimal TaxValue,
    decimal TotalTax,
    decimal ShippingCost,
    decimal GrandTotal,
    decimal PaidAmount,
    string? SalesStatus,
    string? Notes,
    List<CreateEcomSaleItemDto>? Items,
    List<CreateEcomSalePaymentDto>? Payments
);

public record CreateEcomSaleItemDto(
    Guid ProductId,
    Guid? ProductVariantId,
    Guid? UnitId,
    decimal Quantity,
    decimal UnitPrice,
    decimal Discount,
    decimal Tax,
    decimal Total,
    string? BatchNumber,
    List<string>? SerialNumbers
);

public record CreateEcomSalePaymentDto(string? PaymentMethod, decimal Amount, string? ReferenceNo);
public record UpdateEcomSaleRequest(Guid? CustomerId, Guid? WarehouseId, string? SalesStatus, string? PaymentStatus, string? Notes);
public record SaveSalesCartRequest(Guid? CustomerId, Guid? WarehouseId, string? Status, decimal DiscountAmount, decimal TaxAmount, string? Notes, List<SaveSalesCartItemDto>? Items);
public record SaveSalesCartItemDto(Guid ProductId, Guid? ProductVariantId, decimal Quantity, decimal UnitPrice);
public record UpdateEcomWarrantyClaimRequest(string? Description, string? Status, string? Resolution);
