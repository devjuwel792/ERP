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

        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);

        var rows = await conn.QueryAsync<dynamic>(@"
            SELECT
                o.""Id"" AS ""id"",
                o.""OrderNumber"" AS ""orderNumber"",
                TO_CHAR(o.""OrderDate"", 'YYYY-MM-DD') AS ""orderDate"",
                TO_CHAR(COALESCE(o.""DeliveryDate"", o.""OrderDate"" + INTERVAL '5 days'), 'YYYY-MM-DD') AS ""deliveryDate"",
                o.""CustomerId"" AS ""customerId"",
                COALESCE(NULLIF(o.""CustomerName"", ''), bp.""Name"", 'Walk-in Customer') AS ""customerName"",
                o.""BranchId"" AS ""branchId"",
                COALESCE(NULLIF(o.""BranchName"", ''), br.""Name"", 'Head Office') AS ""branchName"",
                o.""QuotationId"" AS ""quotationId"",
                o.""QuotationNumber"" AS ""quotationNumber"",
                o.""ReferenceNo"" AS ""referenceNo"",
                o.""SalesPerson"" AS ""salesPerson"",
                o.""PaymentTerms"" AS ""paymentTerms"",
                o.""DeliveryTerms"" AS ""deliveryTerms"",
                COALESCE(o.""SubTotal"", 0) AS ""subTotal"",
                COALESCE(o.""DiscountAmount"", 0) AS ""discountAmount"",
                COALESCE(o.""TaxAmount"", 0) AS ""taxAmount"",
                COALESCE(o.""ShippingCost"", 0) AS ""shippingCost"",
                COALESCE(o.""TotalAmount"", 0) AS ""totalAmount"",
                COALESCE(NULLIF(o.""PaymentStatus"", ''), 'Pending') AS ""paymentStatus"",
                COALESCE(NULLIF(o.""Status"", ''), 'Draft') AS ""status"",
                o.""Notes"" AS ""notes"",
                o.""CreatedAt"" AS ""createdAt"",
                (SELECT COUNT(1) FROM ""salesorderitems"" i WHERE i.""SalesOrderId"" = o.""Id"") AS ""itemCount""
            FROM ""salesorders"" o
            LEFT JOIN ""businesspartners"" bp ON bp.""Id"" = o.""CustomerId""
            LEFT JOIN ""branches"" br ON br.""Id"" = o.""BranchId""
            WHERE o.""TenantId"" = @TenantId
              AND (o.""CompanyId"" = @CompanyId OR @CompanyId IS NULL)
              AND COALESCE(o.""IsDeleted"", FALSE) = FALSE
            ORDER BY o.""CreatedAt"" DESC;",
            new { TenantId = targetTenantId, CompanyId = targetCompanyId });

        return Ok(ApiResponse<IEnumerable<dynamic>>.Ok(rows));
    }

    [HttpGet("orders/{id:guid}")]
    public async Task<IActionResult> GetOrderById(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);

        var order = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT
                o.""Id"" AS ""id"",
                o.""OrderNumber"" AS ""orderNumber"",
                TO_CHAR(o.""OrderDate"", 'YYYY-MM-DD') AS ""orderDate"",
                TO_CHAR(COALESCE(o.""DeliveryDate"", o.""OrderDate"" + INTERVAL '5 days'), 'YYYY-MM-DD') AS ""deliveryDate"",
                o.""CustomerId"" AS ""customerId"",
                COALESCE(NULLIF(o.""CustomerName"", ''), bp.""Name"", 'Walk-in Customer') AS ""customerName"",
                o.""BranchId"" AS ""branchId"",
                COALESCE(NULLIF(o.""BranchName"", ''), br.""Name"", 'Head Office') AS ""branchName"",
                o.""QuotationId"" AS ""quotationId"",
                o.""QuotationNumber"" AS ""quotationNumber"",
                o.""ReferenceNo"" AS ""referenceNo"",
                o.""SalesPerson"" AS ""salesPerson"",
                o.""PaymentTerms"" AS ""paymentTerms"",
                o.""DeliveryTerms"" AS ""deliveryTerms"",
                COALESCE(o.""SubTotal"", 0) AS ""subTotal"",
                COALESCE(o.""DiscountAmount"", 0) AS ""discountAmount"",
                COALESCE(o.""TaxAmount"", 0) AS ""taxAmount"",
                COALESCE(o.""ShippingCost"", 0) AS ""shippingCost"",
                COALESCE(o.""TotalAmount"", 0) AS ""totalAmount"",
                COALESCE(NULLIF(o.""PaymentStatus"", ''), 'Pending') AS ""paymentStatus"",
                COALESCE(NULLIF(o.""Status"", ''), 'Draft') AS ""status"",
                o.""Notes"" AS ""notes"",
                o.""CreatedAt"" AS ""createdAt""
            FROM ""salesorders"" o
            LEFT JOIN ""businesspartners"" bp ON bp.""Id"" = o.""CustomerId""
            LEFT JOIN ""branches"" br ON br.""Id"" = o.""BranchId""
            WHERE o.""Id"" = @Id AND o.""TenantId"" = @TenantId AND COALESCE(o.""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId });

        if (order == null)
        {
            return NotFound(ApiResponse<object?>.Fail("Sales order not found."));
        }

        var items = await conn.QueryAsync<dynamic>(@"
            SELECT
                ""Id"" AS ""id"",
                ""SalesOrderId"" AS ""salesOrderId"",
                ""ProductId"" AS ""productId"",
                ""ProductName"" AS ""productName"",
                ""ProductVariantId"" AS ""productVariantId"",
                ""VariantName"" AS ""variantName"",
                ""UnitId"" AS ""unitId"",
                ""UnitName"" AS ""unitName"",
                ""Quantity"" AS ""quantity"",
                ""UnitPrice"" AS ""unitPrice"",
                ""DiscountRate"" AS ""discountRate"",
                ""DiscountAmount"" AS ""discountAmount"",
                ""TaxRate"" AS ""taxRate"",
                ""TaxAmount"" AS ""taxAmount"",
                ""TotalPrice"" AS ""totalPrice"",
                ""Remarks"" AS ""remarks""
            FROM ""salesorderitems""
            WHERE ""SalesOrderId"" = @Id;",
            new { Id = id });

        return Ok(ApiResponse<object>.Ok(new { order, items }));
    }

    private static async Task EnsureSalesCoreTablesAsync(IDbConnection conn)
    {
        await conn.ExecuteAsync(@"
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""CustomerName"" VARCHAR(255);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""BranchName"" VARCHAR(255);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""QuotationId"" UUID;
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""QuotationNumber"" VARCHAR(100);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""ReferenceNo"" VARCHAR(100);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""SalesPerson"" VARCHAR(150);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""PaymentTerms"" VARCHAR(100);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""DeliveryTerms"" VARCHAR(100);
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00;
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""Notes"" TEXT;
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""PaymentStatus"" VARCHAR(50) NOT NULL DEFAULT 'Pending';
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""ApprovedBy"" UUID;
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""ApprovedAt"" TIMESTAMPTZ;
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""DeletedAt"" TIMESTAMPTZ;
            ALTER TABLE IF EXISTS ""salesorders"" ADD COLUMN IF NOT EXISTS ""DeletedBy"" UUID;

            CREATE TABLE IF NOT EXISTS ""salesorderitems"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""SalesOrderId"" UUID NOT NULL,
                ""ProductId"" UUID,
                ""ProductName"" VARCHAR(255) NOT NULL DEFAULT '',
                ""ProductVariantId"" UUID,
                ""VariantName"" VARCHAR(255),
                ""UnitId"" UUID,
                ""UnitName"" VARCHAR(100) NOT NULL DEFAULT 'Pcs',
                ""Quantity"" NUMERIC(18, 4) NOT NULL DEFAULT 1,
                ""UnitPrice"" NUMERIC(18, 2) NOT NULL DEFAULT 0,
                ""DiscountRate"" NUMERIC(8, 2) NOT NULL DEFAULT 0,
                ""DiscountAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0,
                ""TaxRate"" NUMERIC(8, 2) NOT NULL DEFAULT 0,
                ""TaxAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0,
                ""TotalPrice"" NUMERIC(18, 2) NOT NULL DEFAULT 0,
                ""Remarks"" TEXT
            );

            CREATE TABLE IF NOT EXISTS ""salereturns"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""CompanyId"" UUID NOT NULL,
                ""ReturnNumber"" VARCHAR(100) NOT NULL,
                ""SalesOrderId"" UUID,
                ""CustomerId"" UUID NOT NULL,
                ""ReturnDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""ReturnType"" VARCHAR(20) NOT NULL DEFAULT 'refund',
                ""TotalRefund"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                ""Status"" VARCHAR(30) NOT NULL DEFAULT 'PendingApproval',
                ""ApprovalStatus"" VARCHAR(30) NOT NULL DEFAULT 'PendingApproval',
                ""ApprovedBy"" UUID,
                ""ApprovedAt"" TIMESTAMPTZ,
                ""RejectionReason"" TEXT,
                ""Notes"" TEXT,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ""warranties"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""ProductId"" UUID NOT NULL,
                ""SerialNumber"" VARCHAR(150),
                ""CustomerId"" UUID,
                ""PeriodMonths"" INT NOT NULL DEFAULT 12,
                ""ValidStartDate"" DATE NOT NULL DEFAULT CURRENT_DATE,
                ""ValidEndDate"" DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '12 months'),
                ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Active',
                ""Terms"" TEXT,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ""warrantyclaims"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""WarrantyId"" UUID NOT NULL,
                ""ClaimNumber"" VARCHAR(100) NOT NULL,
                ""ClaimDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""CustomerIssue"" TEXT NOT NULL,
                ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Pending',
                ""ApprovalStatus"" VARCHAR(30) NOT NULL DEFAULT 'Pending',
                ""ApprovedBy"" UUID,
                ""ApprovedAt"" TIMESTAMPTZ,
                ""RejectionReason"" TEXT,
                ""Resolution"" TEXT,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );");
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateOrder([FromBody] UpsertSalesOrderRequest req, CancellationToken cancellationToken)
    {
        var targetTenantId = req.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);

        var customerId = req.CustomerId;
        if (!customerId.HasValue || await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""businesspartners"" WHERE ""Id"" = @Id;", new { Id = customerId.Value }) == 0)
        {
            customerId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                @"SELECT ""Id"" FROM ""businesspartners"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE ORDER BY ""CreatedAt"" ASC LIMIT 1;",
                new { TenantId = targetTenantId });
        }

        if (!customerId.HasValue)
            return BadRequest(ApiResponse<Guid>.Fail("No valid customer found."));

        var branchId = req.BranchId;
        if (!branchId.HasValue || await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""branches"" WHERE ""Id"" = @Id;", new { Id = branchId.Value }) == 0)
        {
            branchId = await conn.QueryFirstOrDefaultAsync<Guid?>(
                @"SELECT ""Id"" FROM ""branches"" WHERE ""TenantId"" = @TenantId ORDER BY ""CreatedAt"" ASC LIMIT 1;",
                new { TenantId = targetTenantId }) ?? Guid.Parse("22222222-2222-2222-2222-222222222222");
        }

        var id = Guid.NewGuid();
        var orderDate = DateTime.TryParse(req.OrderDate, out var od) ? od : DateTime.UtcNow.Date;
        DateTime? deliveryDate = DateTime.TryParse(req.DeliveryDate, out var dd) ? dd : orderDate.AddDays(5);
        var orderNumber = string.IsNullOrWhiteSpace(req.OrderNumber) ? $"SO-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}" : req.OrderNumber.Trim();
        var status = string.IsNullOrWhiteSpace(req.Status) ? "Draft" : req.Status.Trim();

        await conn.ExecuteAsync(@"
            INSERT INTO ""salesorders"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""BranchName"", ""CustomerId"", ""CustomerName"",
                ""OrderNumber"", ""OrderDate"", ""DeliveryDate"", ""QuotationId"", ""QuotationNumber"",
                ""ReferenceNo"", ""SalesPerson"", ""PaymentTerms"", ""DeliveryTerms"",
                ""SubTotal"", ""DiscountAmount"", ""TaxAmount"", ""ShippingCost"", ""TotalAmount"",
                ""PaymentStatus"", ""Status"", ""Notes"", ""CreatedBy"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @BranchName, @CustomerId, @CustomerName,
                @OrderNumber, @OrderDate, @DeliveryDate, @QuotationId, @QuotationNumber,
                @ReferenceNo, @SalesPerson, @PaymentTerms, @DeliveryTerms,
                @SubTotal, @DiscountAmount, @TaxAmount, @ShippingCost, @TotalAmount,
                @PaymentStatus, @Status, @Notes, @CreatedBy, FALSE
            );",
            new
            {
                Id = id,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                BranchId = branchId.Value,
                req.BranchName,
                CustomerId = customerId.Value,
                req.CustomerName,
                OrderNumber = orderNumber,
                OrderDate = orderDate,
                DeliveryDate = deliveryDate,
                req.QuotationId,
                req.QuotationNumber,
                req.ReferenceNo,
                req.SalesPerson,
                req.PaymentTerms,
                req.DeliveryTerms,
                SubTotal = req.SubTotal ?? req.TotalAmount,
                DiscountAmount = req.DiscountAmount ?? 0m,
                TaxAmount = req.TaxAmount ?? 0m,
                ShippingCost = req.ShippingCost ?? 0m,
                req.TotalAmount,
                PaymentStatus = string.IsNullOrWhiteSpace(req.PaymentStatus) ? "Pending" : req.PaymentStatus,
                Status = status,
                req.Notes,
                CreatedBy = targetTenantId
            });

        if (req.Items != null)
        {
            foreach (var it in req.Items)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""salesorderitems"" (
                        ""Id"", ""SalesOrderId"", ""ProductId"", ""ProductName"", ""ProductVariantId"", ""VariantName"",
                        ""UnitId"", ""UnitName"", ""Quantity"", ""UnitPrice"", ""DiscountRate"", ""DiscountAmount"",
                        ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks""
                    ) VALUES (
                        @Id, @SalesOrderId, @ProductId, @ProductName, @ProductVariantId, @VariantName,
                        @UnitId, @UnitName, @Quantity, @UnitPrice, @DiscountRate, @DiscountAmount,
                        @TaxRate, @TaxAmount, @TotalPrice, @Remarks
                    );",
                    new
                    {
                        Id = Guid.NewGuid(),
                        SalesOrderId = id,
                        it.ProductId,
                        ProductName = it.ProductName ?? "",
                        it.ProductVariantId,
                        it.VariantName,
                        it.UnitId,
                        UnitName = it.UnitName ?? "Pcs",
                        it.Quantity,
                        it.UnitPrice,
                        it.DiscountRate,
                        it.DiscountAmount,
                        it.TaxRate,
                        it.TaxAmount,
                        it.TotalPrice,
                        it.Remarks
                    });
            }
        }

        if (req.QuotationId.HasValue)
        {
            await conn.ExecuteAsync(
                @"UPDATE ""salesquotations"" SET ""Status"" = 'ConvertedToSO', ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @QId;",
                new { QId = req.QuotationId.Value });
        }

        return Ok(ApiResponse<Guid>.Ok(id, "Sales order created successfully."));
    }

    [HttpPut("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateOrder(Guid id, [FromBody] UpsertSalesOrderRequest req, CancellationToken cancellationToken)
    {
        var targetTenantId = req.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);

        var orderDate = DateTime.TryParse(req.OrderDate, out var od) ? od : (DateTime?)null;
        var deliveryDate = DateTime.TryParse(req.DeliveryDate, out var dd) ? dd : (DateTime?)null;

        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesorders""
            SET ""OrderNumber"" = COALESCE(NULLIF(@OrderNumber, ''), ""OrderNumber""),
                ""OrderDate"" = COALESCE(@OrderDate, ""OrderDate""),
                ""DeliveryDate"" = COALESCE(@DeliveryDate, ""DeliveryDate""),
                ""CustomerId"" = COALESCE(@CustomerId, ""CustomerId""),
                ""CustomerName"" = COALESCE(@CustomerName, ""CustomerName""),
                ""BranchId"" = COALESCE(@BranchId, ""BranchId""),
                ""BranchName"" = COALESCE(@BranchName, ""BranchName""),
                ""ReferenceNo"" = COALESCE(@ReferenceNo, ""ReferenceNo""),
                ""SalesPerson"" = COALESCE(@SalesPerson, ""SalesPerson""),
                ""PaymentTerms"" = COALESCE(@PaymentTerms, ""PaymentTerms""),
                ""DeliveryTerms"" = COALESCE(@DeliveryTerms, ""DeliveryTerms""),
                ""SubTotal"" = COALESCE(@SubTotal, ""SubTotal""),
                ""DiscountAmount"" = COALESCE(@DiscountAmount, ""DiscountAmount""),
                ""TaxAmount"" = COALESCE(@TaxAmount, ""TaxAmount""),
                ""ShippingCost"" = COALESCE(@ShippingCost, ""ShippingCost""),
                ""TotalAmount"" = @TotalAmount,
                ""PaymentStatus"" = COALESCE(NULLIF(@PaymentStatus, ''), ""PaymentStatus""),
                ""Status"" = COALESCE(NULLIF(@Status, ''), ""Status""),
                ""Notes"" = COALESCE(@Notes, ""Notes""),
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new
            {
                Id = id,
                TenantId = targetTenantId,
                req.OrderNumber,
                OrderDate = orderDate,
                DeliveryDate = deliveryDate,
                req.CustomerId,
                req.CustomerName,
                req.BranchId,
                req.BranchName,
                req.ReferenceNo,
                req.SalesPerson,
                req.PaymentTerms,
                req.DeliveryTerms,
                req.SubTotal,
                req.DiscountAmount,
                req.TaxAmount,
                req.ShippingCost,
                req.TotalAmount,
                req.PaymentStatus,
                req.Status,
                req.Notes
            });

        if (affected == 0)
            return NotFound(ApiResponse<bool>.Fail("Sales order not found."));

        if (req.Items != null)
        {
            await conn.ExecuteAsync(@"DELETE FROM ""salesorderitems"" WHERE ""SalesOrderId"" = @Id;", new { Id = id });
            foreach (var it in req.Items)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""salesorderitems"" (
                        ""Id"", ""SalesOrderId"", ""ProductId"", ""ProductName"", ""ProductVariantId"", ""VariantName"",
                        ""UnitId"", ""UnitName"", ""Quantity"", ""UnitPrice"", ""DiscountRate"", ""DiscountAmount"",
                        ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks""
                    ) VALUES (
                        @Id, @SalesOrderId, @ProductId, @ProductName, @ProductVariantId, @VariantName,
                        @UnitId, @UnitName, @Quantity, @UnitPrice, @DiscountRate, @DiscountAmount,
                        @TaxRate, @TaxAmount, @TotalPrice, @Remarks
                    );",
                    new
                    {
                        Id = Guid.NewGuid(),
                        SalesOrderId = id,
                        it.ProductId,
                        ProductName = it.ProductName ?? "",
                        it.ProductVariantId,
                        it.VariantName,
                        it.UnitId,
                        UnitName = it.UnitName ?? "Pcs",
                        it.Quantity,
                        it.UnitPrice,
                        it.DiscountRate,
                        it.DiscountAmount,
                        it.TaxRate,
                        it.TaxAmount,
                        it.TotalPrice,
                        it.Remarks
                    });
            }
        }

        return Ok(ApiResponse<bool>.Ok(true, "Sales order updated successfully."));
    }

    [HttpPost("orders/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> ApproveOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesorders""
            SET ""Status"" = 'Confirmed',
                ""ApprovedBy"" = @ApprovedBy,
                ""ApprovedAt"" = CURRENT_TIMESTAMP,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId, ApprovedBy = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales order approved and confirmed."));
    }

    [HttpPost("orders/{id:guid}/process")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> ProcessOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesorders""
            SET ""Status"" = 'Processing', ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales order moved to Processing."));
    }

    [HttpPost("orders/{id:guid}/deliver")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeliverOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        var order = await conn.QueryFirstOrDefaultAsync<(Guid Id, Guid CompanyId, Guid BranchId, string OrderNumber)?>(
            @"SELECT ""Id"", ""CompanyId"", ""BranchId"", ""OrderNumber"" FROM ""salesorders"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId });
        if (!order.HasValue) return NotFound(ApiResponse<bool>.Fail("Sales order not found."));

        await conn.ExecuteAsync(@"
            UPDATE ""salesorders""
            SET ""Status"" = 'Delivered', ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = targetTenantId });

        var hasDo = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""deliveryorders"" WHERE ""SalesOrderId"" = @Id;", new { Id = id });
        if (hasDo == 0)
        {
            await conn.ExecuteAsync(@"
                INSERT INTO ""deliveryorders"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SalesOrderId"", ""DoNumber"", ""DispatchDate"", ""Carrier"", ""Status"", ""ProofOfDeliveryNotes"", ""CreatedBy"")
                VALUES (@Id, @TenantId, @CompanyId, @BranchId, @SalesOrderId, @DoNumber, CURRENT_TIMESTAMP, 'Fleet', 'Delivered', 'Auto-generated from Sales Order delivery', @CreatedBy);",
                new
                {
                    Id = Guid.NewGuid(),
                    TenantId = targetTenantId,
                    CompanyId = order.Value.CompanyId,
                    BranchId = order.Value.BranchId,
                    SalesOrderId = id,
                    DoNumber = $"DO-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}",
                    CreatedBy = targetTenantId
                });
        }

        return Ok(ApiResponse<bool>.Ok(true, "Sales order delivered and Delivery Challan recorded."));
    }

    [HttpPost("orders/{id:guid}/cancel")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CancelOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesorders""
            SET ""Status"" = 'Cancelled', ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Status"" <> 'Delivered';",
            new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return BadRequest(ApiResponse<bool>.Fail("Sales order not found or already delivered."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales order cancelled."));
    }

    [HttpPost("orders/{id:guid}/invoice")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> InvoiceOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesorders""
            SET ""PaymentStatus"" = CASE WHEN ""PaymentStatus"" = 'Pending' THEN 'Invoiced' ELSE ""PaymentStatus"" END,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;",
            new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales invoice generated for order."));
    }

    [HttpDelete("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] Guid? tenantId, [FromQuery] Guid? deletedBy, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetDeletedBy = deletedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);

        var result = await _sender.Send(new DeleteSalesOrderCommand(targetTenantId, id, targetDeletedBy), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Sales order cancelled and deleted successfully."));
    }

    [HttpDelete("orders/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteOrder(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        await conn.ExecuteAsync(@"DELETE FROM ""salesorderitems"" WHERE ""SalesOrderId"" = @Id;", new { Id = id });
        await conn.ExecuteAsync(@"DELETE FROM ""deliveryorders"" WHERE ""SalesOrderId"" = @Id;", new { Id = id });
        var affected = await conn.ExecuteAsync(@"DELETE FROM ""salesorders"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales order not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales order permanently purged."));
    }

    private static async Task EnsureQuotationsSchemaAsync(System.Data.IDbConnection conn)
    {
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS ""salesquotations"" (
                ""Id"" UUID PRIMARY KEY,
                ""TenantId"" UUID NOT NULL,
                ""CompanyId"" UUID NOT NULL,
                ""QuotationNumber"" VARCHAR(100) NOT NULL,
                ""CustomerId"" UUID,
                ""CustomerName"" VARCHAR(255) NOT NULL,
                ""BranchId"" UUID,
                ""BranchName"" VARCHAR(150),
                ""QuotationDate"" DATE NOT NULL DEFAULT CURRENT_DATE,
                ""ValidUntil"" DATE NOT NULL,
                ""ReferenceNo"" VARCHAR(100),
                ""SalesPerson"" VARCHAR(150),
                ""PaymentTerms"" VARCHAR(150),
                ""DeliveryTerms"" VARCHAR(150),
                ""DeliveryDays"" INT NOT NULL DEFAULT 0,
                ""Currency"" VARCHAR(20) NOT NULL DEFAULT 'BDT',
                ""SubTotal"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalDiscount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalTax"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Status"" VARCHAR(50) NOT NULL DEFAULT 'Draft',
                ""TermsAndConditions"" TEXT,
                ""Notes"" TEXT,
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""CustomerId"" UUID;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""BranchId"" UUID;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""BranchName"" VARCHAR(150);
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""QuotationDate"" DATE NOT NULL DEFAULT CURRENT_DATE;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""ReferenceNo"" VARCHAR(100);
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""SalesPerson"" VARCHAR(150);
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""PaymentTerms"" VARCHAR(150);
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryTerms"" VARCHAR(150);
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryDays"" INT NOT NULL DEFAULT 0;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""Currency"" VARCHAR(20) NOT NULL DEFAULT 'BDT';
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""SubTotal"" NUMERIC(18,2) NOT NULL DEFAULT 0;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""TotalDiscount"" NUMERIC(18,2) NOT NULL DEFAULT 0;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""TotalTax"" NUMERIC(18,2) NOT NULL DEFAULT 0;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18,2) NOT NULL DEFAULT 0;
            ALTER TABLE ""salesquotations"" ADD COLUMN IF NOT EXISTS ""TermsAndConditions"" TEXT;

            CREATE TABLE IF NOT EXISTS ""salesquotationitems"" (
                ""Id"" UUID PRIMARY KEY,
                ""QuotationId"" UUID NOT NULL REFERENCES ""salesquotations""(""Id"") ON DELETE CASCADE,
                ""ProductId"" UUID,
                ""ProductName"" VARCHAR(255) NOT NULL,
                ""ProductVariantId"" UUID,
                ""VariantName"" VARCHAR(255),
                ""UnitId"" UUID,
                ""UnitName"" VARCHAR(100),
                ""Quantity"" NUMERIC(18,3) NOT NULL DEFAULT 1,
                ""UnitPrice"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""DiscountRate"" NUMERIC(10,2) NOT NULL DEFAULT 0,
                ""DiscountAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TaxRate"" NUMERIC(10,2) NOT NULL DEFAULT 0,
                ""TaxAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalPrice"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""Remarks"" TEXT,
                ""SortOrder"" INT NOT NULL DEFAULT 0
            );");
    }

    [HttpGet("quotations")]
    public async Task<IActionResult> GetQuotations([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureQuotationsSchemaAsync(conn);
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT q.""Id"" AS ""id"", q.""QuotationNumber"" AS ""quotationNumber"",
                   q.""CustomerId"" AS ""customerId"", q.""CustomerName"" AS ""customerName"",
                   q.""BranchId"" AS ""branchId"", q.""BranchName"" AS ""branchName"",
                   TO_CHAR(q.""QuotationDate"", 'YYYY-MM-DD') AS ""quotationDate"",
                   TO_CHAR(q.""ValidUntil"", 'YYYY-MM-DD') AS ""validUntil"",
                   q.""ReferenceNo"" AS ""referenceNo"", q.""SalesPerson"" AS ""salesPerson"",
                   q.""PaymentTerms"" AS ""paymentTerms"", q.""DeliveryTerms"" AS ""deliveryTerms"",
                   q.""DeliveryDays"" AS ""deliveryDays"", q.""Currency"" AS ""currency"",
                   q.""SubTotal"" AS ""subTotal"", q.""TotalDiscount"" AS ""totalDiscount"",
                   q.""TotalTax"" AS ""totalTax"", q.""ShippingCost"" AS ""shippingCost"",
                   q.""TotalAmount"" AS ""totalAmount"", q.""Status"" AS ""status"",
                   q.""TermsAndConditions"" AS ""termsAndConditions"", q.""Notes"" AS ""notes"",
                   q.""CreatedAt"" AS ""createdAt"",
                   (SELECT COUNT(*) FROM ""salesquotationitems"" i WHERE i.""QuotationId"" = q.""Id"") AS ""itemsCount""
            FROM ""salesquotations"" q
            WHERE q.""TenantId"" = @TenantId AND q.""IsDeleted"" = FALSE
            ORDER BY q.""CreatedAt"" DESC;", new { TenantId = targetTenantId })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpGet("quotations/{id:guid}")]
    public async Task<IActionResult> GetQuotationById(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureQuotationsSchemaAsync(conn);
        var header = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT q.""Id"" AS ""id"", q.""QuotationNumber"" AS ""quotationNumber"",
                   q.""CustomerId"" AS ""customerId"", q.""CustomerName"" AS ""customerName"",
                   q.""BranchId"" AS ""branchId"", q.""BranchName"" AS ""branchName"",
                   TO_CHAR(q.""QuotationDate"", 'YYYY-MM-DD') AS ""quotationDate"",
                   TO_CHAR(q.""ValidUntil"", 'YYYY-MM-DD') AS ""validUntil"",
                   q.""ReferenceNo"" AS ""referenceNo"", q.""SalesPerson"" AS ""salesPerson"",
                   q.""PaymentTerms"" AS ""paymentTerms"", q.""DeliveryTerms"" AS ""deliveryTerms"",
                   q.""DeliveryDays"" AS ""deliveryDays"", q.""Currency"" AS ""currency"",
                   q.""SubTotal"" AS ""subTotal"", q.""TotalDiscount"" AS ""totalDiscount"",
                   q.""TotalTax"" AS ""totalTax"", q.""ShippingCost"" AS ""shippingCost"",
                   q.""TotalAmount"" AS ""totalAmount"", q.""Status"" AS ""status"",
                   q.""TermsAndConditions"" AS ""termsAndConditions"", q.""Notes"" AS ""notes"",
                   q.""CreatedAt"" AS ""createdAt""
            FROM ""salesquotations"" q
            WHERE q.""Id"" = @Id AND q.""TenantId"" = @TenantId AND q.""IsDeleted"" = FALSE;", new { Id = id, TenantId = targetTenantId });
        if (header == null) return NotFound(ApiResponse<object>.Fail("Quotation not found."));

        var items = (await conn.QueryAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""ProductId"" AS ""productId"", ""ProductName"" AS ""productName"",
                   ""ProductVariantId"" AS ""productVariantId"", ""VariantName"" AS ""variantName"",
                   ""UnitId"" AS ""unitId"", ""UnitName"" AS ""unitName"",
                   ""Quantity"" AS ""quantity"", ""UnitPrice"" AS ""unitPrice"",
                   ""DiscountRate"" AS ""discountRate"", ""DiscountAmount"" AS ""discountAmount"",
                   ""TaxRate"" AS ""taxRate"", ""TaxAmount"" AS ""taxAmount"",
                   ""TotalPrice"" AS ""totalPrice"", ""Remarks"" AS ""remarks""
            FROM ""salesquotationitems""
            WHERE ""QuotationId"" = @Id
            ORDER BY ""SortOrder"", ""Id"";", new { Id = id })).ToList();

        return Ok(ApiResponse<object>.Ok(new { quotation = header, items }));
    }

    [HttpPost("quotations")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateQuotation([FromBody] UpsertSalesQuotationRequest req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId)
    {
        var targetTenantId = req.TenantId ?? tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? companyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
        await EnsureQuotationsSchemaAsync(conn);
        var qDate = DateTime.TryParse(req.QuotationDate, out var qdt) ? qdt.Date : DateTime.UtcNow.Date;
        var validDate = DateTime.TryParse(req.ValidUntil, out var dt) ? dt.Date : DateTime.UtcNow.Date.AddDays(15);

        await conn.ExecuteAsync(@"
            INSERT INTO ""salesquotations"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""CustomerId"", ""CustomerName"",
                ""BranchId"", ""BranchName"", ""QuotationDate"", ""ValidUntil"", ""ReferenceNo"", ""SalesPerson"",
                ""PaymentTerms"", ""DeliveryTerms"", ""DeliveryDays"", ""Currency"",
                ""SubTotal"", ""TotalDiscount"", ""TotalTax"", ""ShippingCost"", ""TotalAmount"",
                ""Status"", ""TermsAndConditions"", ""Notes""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @QuotationNumber, @CustomerId, @CustomerName,
                @BranchId, @BranchName, @QuotationDate, @ValidUntil, @ReferenceNo, @SalesPerson,
                @PaymentTerms, @DeliveryTerms, @DeliveryDays, @Currency,
                @SubTotal, @TotalDiscount, @TotalTax, @ShippingCost, @TotalAmount,
                @Status, @TermsAndConditions, @Notes
            );",
            new
            {
                Id = newId,
                TenantId = targetTenantId,
                CompanyId = targetCompanyId,
                req.QuotationNumber,
                req.CustomerId,
                CustomerName = req.CustomerName ?? "Walk-in Customer",
                req.BranchId,
                req.BranchName,
                QuotationDate = qDate,
                ValidUntil = validDate,
                req.ReferenceNo,
                req.SalesPerson,
                req.PaymentTerms,
                req.DeliveryTerms,
                DeliveryDays = req.DeliveryDays ?? 0,
                Currency = string.IsNullOrWhiteSpace(req.Currency) ? "BDT" : req.Currency,
                SubTotal = req.SubTotal ?? req.TotalAmount,
                TotalDiscount = req.TotalDiscount ?? 0m,
                TotalTax = req.TotalTax ?? 0m,
                ShippingCost = req.ShippingCost ?? 0m,
                req.TotalAmount,
                Status = string.IsNullOrWhiteSpace(req.Status) ? "Draft" : req.Status,
                req.TermsAndConditions,
                req.Notes
            });

        if (req.Items != null && req.Items.Count > 0)
        {
            int idx = 0;
            foreach (var item in req.Items)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""salesquotationitems"" (
                        ""Id"", ""QuotationId"", ""ProductId"", ""ProductName"", ""ProductVariantId"", ""VariantName"",
                        ""UnitId"", ""UnitName"", ""Quantity"", ""UnitPrice"", ""DiscountRate"", ""DiscountAmount"",
                        ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks"", ""SortOrder""
                    ) VALUES (
                        @Id, @QuotationId, @ProductId, @ProductName, @ProductVariantId, @VariantName,
                        @UnitId, @UnitName, @Quantity, @UnitPrice, @DiscountRate, @DiscountAmount,
                        @TaxRate, @TaxAmount, @TotalPrice, @Remarks, @SortOrder
                    );",
                    new
                    {
                        Id = Guid.NewGuid(),
                        QuotationId = newId,
                        item.ProductId,
                        ProductName = item.ProductName ?? "Item",
                        item.ProductVariantId,
                        item.VariantName,
                        item.UnitId,
                        UnitName = item.UnitName ?? "Pcs",
                        item.Quantity,
                        item.UnitPrice,
                        item.DiscountRate,
                        item.DiscountAmount,
                        item.TaxRate,
                        item.TaxAmount,
                        item.TotalPrice,
                        item.Remarks,
                        SortOrder = idx++
                    });
            }
        }

        return Ok(ApiResponse<Guid>.Ok(newId, "Sales quotation registered successfully."));
    }

    [HttpPut("quotations/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateQuotation(Guid id, [FromBody] UpsertSalesQuotationRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureQuotationsSchemaAsync(conn);
        var qDate = DateTime.TryParse(req.QuotationDate, out var qdt) ? qdt.Date : DateTime.UtcNow.Date;
        var validDate = DateTime.TryParse(req.ValidUntil, out var dt) ? dt.Date : DateTime.UtcNow.Date.AddDays(15);

        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesquotations""
            SET ""QuotationNumber"" = COALESCE(NULLIF(@QuotationNumber, ''), ""QuotationNumber""),
                ""CustomerId"" = COALESCE(@CustomerId, ""CustomerId""),
                ""CustomerName"" = COALESCE(NULLIF(@CustomerName, ''), ""CustomerName""),
                ""BranchId"" = COALESCE(@BranchId, ""BranchId""),
                ""BranchName"" = COALESCE(@BranchName, ""BranchName""),
                ""QuotationDate"" = @QuotationDate,
                ""ValidUntil"" = @ValidUntil,
                ""ReferenceNo"" = @ReferenceNo,
                ""SalesPerson"" = @SalesPerson,
                ""PaymentTerms"" = @PaymentTerms,
                ""DeliveryTerms"" = @DeliveryTerms,
                ""DeliveryDays"" = COALESCE(@DeliveryDays, ""DeliveryDays""),
                ""Currency"" = COALESCE(@Currency, ""Currency""),
                ""SubTotal"" = COALESCE(@SubTotal, ""SubTotal""),
                ""TotalDiscount"" = COALESCE(@TotalDiscount, ""TotalDiscount""),
                ""TotalTax"" = COALESCE(@TotalTax, ""TotalTax""),
                ""ShippingCost"" = COALESCE(@ShippingCost, ""ShippingCost""),
                ""TotalAmount"" = @TotalAmount,
                ""Status"" = COALESCE(NULLIF(@Status, ''), ""Status""),
                ""TermsAndConditions"" = @TermsAndConditions,
                ""Notes"" = @Notes
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new
            {
                Id = id,
                TenantId = targetTenantId,
                req.QuotationNumber,
                req.CustomerId,
                req.CustomerName,
                req.BranchId,
                req.BranchName,
                QuotationDate = qDate,
                ValidUntil = validDate,
                req.ReferenceNo,
                req.SalesPerson,
                req.PaymentTerms,
                req.DeliveryTerms,
                req.DeliveryDays,
                req.Currency,
                req.SubTotal,
                req.TotalDiscount,
                req.TotalTax,
                req.ShippingCost,
                req.TotalAmount,
                req.Status,
                req.TermsAndConditions,
                req.Notes
            });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Quotation not found."));

        if (req.Items != null)
        {
            await conn.ExecuteAsync(@"DELETE FROM ""salesquotationitems"" WHERE ""QuotationId"" = @Id;", new { Id = id });
            int idx = 0;
            foreach (var item in req.Items)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""salesquotationitems"" (
                        ""Id"", ""QuotationId"", ""ProductId"", ""ProductName"", ""ProductVariantId"", ""VariantName"",
                        ""UnitId"", ""UnitName"", ""Quantity"", ""UnitPrice"", ""DiscountRate"", ""DiscountAmount"",
                        ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks"", ""SortOrder""
                    ) VALUES (
                        @Id, @QuotationId, @ProductId, @ProductName, @ProductVariantId, @VariantName,
                        @UnitId, @UnitName, @Quantity, @UnitPrice, @DiscountRate, @DiscountAmount,
                        @TaxRate, @TaxAmount, @TotalPrice, @Remarks, @SortOrder
                    );",
                    new
                    {
                        Id = Guid.NewGuid(),
                        QuotationId = id,
                        item.ProductId,
                        ProductName = item.ProductName ?? "Item",
                        item.ProductVariantId,
                        item.VariantName,
                        item.UnitId,
                        UnitName = item.UnitName ?? "Pcs",
                        item.Quantity,
                        item.UnitPrice,
                        item.DiscountRate,
                        item.DiscountAmount,
                        item.TaxRate,
                        item.TaxAmount,
                        item.TotalPrice,
                        item.Remarks,
                        SortOrder = idx++
                    });
            }
        }

        return Ok(ApiResponse<bool>.Ok(true, "Sales quotation updated."));
    }

    [HttpDelete("quotations/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureQuotationsSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"UPDATE ""salesquotations"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Quotation not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales quotation soft-deleted."));
    }

    [HttpDelete("quotations/{id:guid}/permanent")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> HardDeleteQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureQuotationsSchemaAsync(conn);
        await conn.ExecuteAsync(@"DELETE FROM ""salesquotationitems"" WHERE ""QuotationId"" = @Id;", new { Id = id });
        var affected = await conn.ExecuteAsync(@"DELETE FROM ""salesquotations"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Quotation not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales quotation permanently purged."));
    }

    [HttpPost("quotations/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> ApproveQuotation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureQuotationsSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"UPDATE ""salesquotations"" SET ""Status"" = 'Accepted' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Quotation not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales quotation approved."));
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
    public async Task<IActionResult> CreateChallan([FromBody] CreateDeliveryChallanRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = req.TenantId ?? tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var targetBranchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);

        var soId = req.SalesOrderId;
        var soExists = soId.HasValue && await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(1) FROM ""salesorders"" WHERE ""Id"" = @Id;", new { Id = soId.Value }) > 0;
        if (!soExists)
        {
            soId = await conn.QueryFirstOrDefaultAsync<Guid?>(@"SELECT ""Id"" FROM ""salesorders"" WHERE ""TenantId"" = @TenantId ORDER BY ""CreatedAt"" DESC LIMIT 1;", new { TenantId = targetTenantId });
        }
        if (!soId.HasValue)
        {
            return BadRequest(ApiResponse<Guid>.Fail("Please create at least one Sales Order before dispatching a delivery challan."));
        }

        var newId = Guid.NewGuid();
        var doNo = string.IsNullOrWhiteSpace(req.ChallanNumber) ? $"DC-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}" : req.ChallanNumber.Trim();
        await conn.ExecuteAsync(@"
            INSERT INTO ""deliveryorders"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SalesOrderId"", ""DoNumber"", ""DispatchDate"", ""Carrier"", ""Status"", ""ProofOfDeliveryNotes"", ""CreatedBy"")
            VALUES (@Id, @TenantId, @CompanyId, @BranchId, @SalesOrderId, @DoNumber, CURRENT_TIMESTAMP, @Carrier, 'Pending', @Notes, @CreatedBy);",
            new { Id = newId, TenantId = targetTenantId, CompanyId = targetCompanyId, BranchId = targetBranchId, SalesOrderId = soId.Value, DoNumber = doNo, Carrier = req.VehicleNumber ?? "Fleet", Notes = req.DestinationAddress ?? "Delivered", CreatedBy = targetTenantId });

        return Ok(ApiResponse<Guid>.Ok(newId, "Delivery challan dispatched."));
    }

    [HttpPut("challans/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager,SalesManager")]
    public async Task<IActionResult> UpdateChallan(Guid id, [FromBody] UpdateDeliveryChallanRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""deliveryorders""
            SET ""DoNumber"" = COALESCE(@ChallanNumber, ""DoNumber""),
                ""Status"" = COALESCE(@Status, ""Status"")
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = targetTenantId, req.ChallanNumber, req.Status });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Delivery challan not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Delivery challan updated."));
    }

    [HttpDelete("challans/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager,SalesManager")]
    public async Task<IActionResult> DeleteChallan(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"DELETE FROM ""deliveryorders"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Delivery challan not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Delivery challan deleted."));
    }

    // --- SALES RETURNS ---
    [HttpGet("returns")]
    public async Task<IActionResult> GetSalesReturns([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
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
        await EnsureSalesCoreTablesAsync(conn);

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

    [HttpPut("returns/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier")]
    public async Task<IActionResult> UpdateSalesReturn(Guid id, [FromBody] CreateSalesReturnRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salereturns""
            SET ""ReturnNumber"" = @ReturnNumber, ""SalesOrderId"" = @SalesOrderId,
                ""CustomerId"" = @CustomerId, ""ReturnType"" = @ReturnType,
                ""TotalRefund"" = @TotalRefund, ""Notes"" = @Notes
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = targetTenantId, req.ReturnNumber, req.SalesOrderId, req.CustomerId, req.ReturnType, req.TotalRefund, req.Notes });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales return not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales return updated."));
    }

    [HttpDelete("returns/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteSalesReturn(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"DELETE FROM ""salereturns"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales return not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales return deleted."));
    }

    // --- WARRANTIES & CLAIMS ---
    [HttpGet("warranties")]
    public async Task<IActionResult> GetWarranties([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSalesCoreTablesAsync(conn);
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
        await EnsureSalesCoreTablesAsync(conn);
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
        await EnsureSalesCoreTablesAsync(conn);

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

    [HttpPut("warranties/claims/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier")]
    public async Task<IActionResult> UpdateWarrantyClaim(Guid id, [FromBody] UpdateWarrantyClaimRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""warrantyclaims""
            SET ""CustomerIssue"" = COALESCE(@CustomerIssue, ""CustomerIssue""),
                ""Resolution"" = COALESCE(@Resolution, ""Resolution""),
                ""Status"" = COALESCE(@Status, ""Status"")
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = targetTenantId, req.CustomerIssue, req.Resolution, req.Status });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Warranty claim not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Warranty claim updated."));
    }

    [HttpDelete("warranties/claims/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteWarrantyClaim(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"DELETE FROM ""warrantyclaims"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Warranty claim not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Warranty claim deleted."));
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
public record UpdateWarrantyClaimRequest(string? CustomerIssue, string? Resolution, string? Status);
public record UpsertSalesQuotationItemRequest(
    Guid? ProductId,
    string? ProductName,
    Guid? ProductVariantId,
    string? VariantName,
    Guid? UnitId,
    string? UnitName,
    decimal Quantity,
    decimal UnitPrice,
    decimal DiscountRate,
    decimal DiscountAmount,
    decimal TaxRate,
    decimal TaxAmount,
    decimal TotalPrice,
    string? Remarks
);

public record UpsertSalesQuotationRequest(
    Guid? TenantId,
    Guid? CompanyId,
    string QuotationNumber,
    Guid? CustomerId,
    string CustomerName,
    Guid? BranchId,
    string? BranchName,
    string? QuotationDate,
    string ValidUntil,
    string? ReferenceNo,
    string? SalesPerson,
    string? PaymentTerms,
    string? DeliveryTerms,
    int? DeliveryDays,
    string? Currency,
    decimal? SubTotal,
    decimal? TotalDiscount,
    decimal? TotalTax,
    decimal? ShippingCost,
    decimal TotalAmount,
    string? Status,
    string? TermsAndConditions,
    string? Notes,
    List<UpsertSalesQuotationItemRequest>? Items
);
public record UpsertSalesOrderRequest(
    Guid? TenantId,
    Guid? CompanyId,
    string? OrderNumber,
    string? OrderDate,
    string? DeliveryDate,
    Guid? CustomerId,
    string? CustomerName,
    Guid? BranchId,
    string? BranchName,
    Guid? QuotationId,
    string? QuotationNumber,
    string? ReferenceNo,
    string? SalesPerson,
    string? PaymentTerms,
    string? DeliveryTerms,
    decimal? SubTotal,
    decimal? DiscountAmount,
    decimal? TaxAmount,
    decimal? ShippingCost,
    decimal TotalAmount,
    string? PaymentStatus,
    string? Status,
    string? Notes,
    List<UpsertSalesQuotationItemRequest>? Items
);
public record CreateDeliveryChallanRequest(Guid? TenantId, Guid? CompanyId, Guid? BranchId, Guid? SalesOrderId, string? ChallanNumber, string? CustomerName, string? DestinationAddress, string? VehicleNumber);
public record UpdateDeliveryChallanRequest(string? ChallanNumber, string? Status);


