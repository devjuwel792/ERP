using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/sales-mgmt")]
public class SalesManagementController : ControllerBase
{
    private readonly IDbConnectionFactory _dbConnectionFactory;
    private static readonly Guid DefaultTenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");
    private static readonly Guid DefaultCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    public SalesManagementController(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    private static async Task EnsureSchemaAsync(IDbConnection conn, IDbTransaction? tx = null)
    {
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS ""salesdeliveryschedules"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""ScheduleCode"" VARCHAR(100) NOT NULL,
                ""SalesOrderId"" UUID,
                ""SoNo"" VARCHAR(100),
                ""OfficeName"" VARCHAR(150) DEFAULT 'Head Office',
                ""CustomerId"" UUID,
                ""CustomerCode"" VARCHAR(100),
                ""CustomerName"" VARCHAR(255),
                ""ProjectOutlet"" VARCHAR(200),
                ""ShippingAddress"" TEXT,
                ""Zone"" VARCHAR(100),
                ""Route"" VARCHAR(100),
                ""Section"" VARCHAR(100),
                ""SoDate"" DATE,
                ""ExpectedDeliveryDate"" DATE,
                ""Status"" VARCHAR(40) NOT NULL DEFAULT 'Approved',
                ""Notes"" TEXT,
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ""salescollections"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""ReceiptNo"" VARCHAR(100) NOT NULL,
                ""CustomerId"" UUID,
                ""OfficeName"" VARCHAR(150) DEFAULT 'Head Office',
                ""CollectionMode"" VARCHAR(30) NOT NULL DEFAULT 'Sales',
                ""PaymentMethod"" VARCHAR(50) NOT NULL DEFAULT 'Cash',
                ""Amount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""VatAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""AitAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""DiscountAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""AdjustAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""IsAdvance"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CollectionDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""Notes"" TEXT,
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ""fieldcollections"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""MoneyReceiptNo"" VARCHAR(100) NOT NULL,
                ""CollectionDate"" DATE NOT NULL DEFAULT CURRENT_DATE,
                ""CustomerId"" UUID,
                ""CustomerCode"" VARCHAR(100),
                ""CustomerName"" VARCHAR(255),
                ""OfficeName"" VARCHAR(150) DEFAULT 'Head Office',
                ""Amount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""CollectionType"" VARCHAR(50) NOT NULL DEFAULT 'Cash',
                ""DepositBankAccNo"" VARCHAR(100),
                ""ReceiveFromBank"" VARCHAR(150),
                ""InstrumentNo"" VARCHAR(100),
                ""InstrumentDate"" DATE,
                ""CollectedBy"" VARCHAR(150),
                ""DepositStatus"" VARCHAR(40) NOT NULL DEFAULT 'Pending',
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ""salestargets"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""TargetType"" VARCHAR(50) NOT NULL DEFAULT 'Employee',
                ""TargetBasedOn"" VARCHAR(100) NOT NULL DEFAULT 'Amount Based Budget',
                ""TargetName"" VARCHAR(200) NOT NULL,
                ""Year"" INT NOT NULL DEFAULT 2026,
                ""TotalAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""AchievedAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""CommissionRate"" NUMERIC(5,2) NOT NULL DEFAULT 0,
                ""CreatedBy"" VARCHAR(150) DEFAULT 'Admin',
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );", transaction: tx);
    }

    // 1. DELIVERY SCHEDULES
    [HttpGet("delivery-schedules")]
    public async Task<IActionResult> GetDeliverySchedules([FromQuery] string? search, [FromQuery] string? status, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""ScheduleCode"" AS ""scheduleCode"", ""SalesOrderId"" AS ""salesOrderId"",
                   ""SoNo"" AS ""soNo"", ""OfficeName"" AS ""officeName"", ""CustomerCode"" AS ""customerCode"",
                   ""CustomerName"" AS ""customerName"", ""ProjectOutlet"" AS ""projectOutlet"",
                   ""ShippingAddress"" AS ""shippingAddress"", ""Zone"" AS ""zone"", ""Route"" AS ""route"",
                   ""Section"" AS ""section"", ""SoDate"" AS ""soDate"", ""ExpectedDeliveryDate"" AS ""expectedDeliveryDate"",
                   ""Status"" AS ""status""
            FROM ""salesdeliveryschedules""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
              AND (@Status IS NULL OR LOWER(""Status"") = LOWER(@Status))
              AND (@Search IS NULL OR ""SoNo"" ILIKE CONCAT('%', @Search, '%') OR ""CustomerName"" ILIKE CONCAT('%', @Search, '%') OR ""ScheduleCode"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY ""CreatedAt"" DESC;",
            new { TenantId = tid, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(), Status = string.IsNullOrWhiteSpace(status) || status == "all" ? null : status.Trim() })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpPost("delivery-schedules")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,WarehouseManager")]
    public async Task<IActionResult> CreateDeliverySchedule([FromBody] CreateDeliveryScheduleRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        var id = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        string code = $"DS-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}";
        await conn.ExecuteAsync(@"
            INSERT INTO ""salesdeliveryschedules"" (""Id"", ""TenantId"", ""ScheduleCode"", ""SalesOrderId"", ""SoNo"", ""OfficeName"", ""CustomerId"", ""CustomerCode"", ""CustomerName"", ""ProjectOutlet"", ""ShippingAddress"", ""Zone"", ""Route"", ""Section"", ""SoDate"", ""ExpectedDeliveryDate"", ""Status"", ""Notes"")
            VALUES (@Id, @TenantId, @Code, @SalesOrderId, @SoNo, @OfficeName, @CustomerId, @CustomerCode, @CustomerName, @ProjectOutlet, @ShippingAddress, @Zone, @Route, @Section, @SoDate, @ExpectedDeliveryDate, 'Approved', @Notes);",
            new { Id = id, TenantId = tid, Code = code, req.SalesOrderId, req.SoNo, OfficeName = req.OfficeName ?? "Head Office", req.CustomerId, req.CustomerCode, req.CustomerName, req.ProjectOutlet, req.ShippingAddress, req.Zone, req.Route, req.Section, req.SoDate, req.ExpectedDeliveryDate, req.Notes });
        return Ok(ApiResponse<Guid>.Ok(id, $"Delivery schedule {code} created."));
    }

    [HttpPut("delivery-schedules/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,WarehouseManager")]
    public async Task<IActionResult> UpdateDeliverySchedule(Guid id, [FromBody] CreateDeliveryScheduleRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salesdeliveryschedules""
            SET ""OfficeName"" = COALESCE(@OfficeName, ""OfficeName""),
                ""ShippingAddress"" = @ShippingAddress,
                ""Zone"" = @Zone, ""Route"" = @Route, ""Section"" = @Section,
                ""ExpectedDeliveryDate"" = @ExpectedDeliveryDate, ""Notes"" = @Notes
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { Id = id, TenantId = tid, req.OfficeName, req.ShippingAddress, req.Zone, req.Route, req.Section, req.ExpectedDeliveryDate, req.Notes });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Delivery schedule not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Delivery schedule updated."));
    }

    [HttpDelete("delivery-schedules/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,WarehouseManager")]
    public async Task<IActionResult> DeleteDeliverySchedule(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"UPDATE ""salesdeliveryschedules"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Delivery schedule not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Delivery schedule deleted."));
    }

    // 2. SALES COLLECTIONS (DUE LIST, COLLECTED INVOICE, ADVANCE)
    [HttpGet("collections/due-summary")]
    public async Task<IActionResult> GetCollectionsDueSummary([FromQuery] string? search, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var hasReturns = await conn.ExecuteScalarAsync<string?>(@"SELECT to_regclass('public.salesreturns')::text;");
        var returnSubquery = hasReturns != null
            ? @"COALESCE((SELECT SUM(sr.""TotalRefund"") FROM ""salesreturns"" sr WHERE sr.""CustomerId"" = bp.""Id"" AND sr.""TenantId"" = @TenantId), 0)"
            : "0";
        var rows = (await conn.QueryAsync<dynamic>($@"
            SELECT
                bp.""Id"" AS ""customerId"",
                bp.""Code"" AS ""customerCode"",
                bp.""Name"" AS ""customerName"",
                COALESCE((SELECT SUM(so.""TotalAmount"") FROM ""salesorders"" so WHERE so.""CustomerId"" = bp.""Id"" AND so.""TenantId"" = @TenantId AND so.""IsDeleted"" = FALSE), 0) AS ""totalAmount"",
                {returnSubquery} AS ""returnAmount"",
                COALESCE((SELECT SUM(sc.""Amount"") FROM ""salescollections"" sc WHERE sc.""CustomerId"" = bp.""Id"" AND sc.""TenantId"" = @TenantId AND sc.""IsDeleted"" = FALSE), 0) AS ""collectionAmount"",
                COALESCE((SELECT SUM(sc.""VatAmount"") FROM ""salescollections"" sc WHERE sc.""CustomerId"" = bp.""Id"" AND sc.""TenantId"" = @TenantId AND sc.""IsDeleted"" = FALSE), 0) AS ""vatAmount"",
                COALESCE((SELECT SUM(sc.""AitAmount"") FROM ""salescollections"" sc WHERE sc.""CustomerId"" = bp.""Id"" AND sc.""TenantId"" = @TenantId AND sc.""IsDeleted"" = FALSE), 0) AS ""aitAmount"",
                COALESCE((SELECT SUM(sc.""DiscountAmount"") FROM ""salescollections"" sc WHERE sc.""CustomerId"" = bp.""Id"" AND sc.""TenantId"" = @TenantId AND sc.""IsDeleted"" = FALSE), 0) AS ""discountAmount"",
                COALESCE((SELECT SUM(sc.""AdjustAmount"") FROM ""salescollections"" sc WHERE sc.""CustomerId"" = bp.""Id"" AND sc.""TenantId"" = @TenantId AND sc.""IsDeleted"" = FALSE), 0) AS ""adjustAmount""
            FROM ""businesspartners"" bp
            WHERE bp.""TenantId"" = @TenantId AND COALESCE(bp.""IsDeleted"", FALSE) = FALSE AND bp.""Type"" IN (1, 3)
              AND (@Search IS NULL OR bp.""Name"" ILIKE CONCAT('%', @Search, '%') OR bp.""Code"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY bp.""Name"";",
            new { TenantId = tid, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim() })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpGet("collections")]
    public async Task<IActionResult> GetCollections([FromQuery] string? search, [FromQuery] bool? isAdvance, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT sc.""Id"" AS ""id"", sc.""ReceiptNo"" AS ""receiptNo"", sc.""CustomerId"" AS ""customerId"",
                   COALESCE(bp.""Name"", 'Walk-in') AS ""customerName"", COALESCE(bp.""Code"", '-') AS ""customerCode"",
                   sc.""OfficeName"" AS ""officeName"", sc.""CollectionMode"" AS ""collectionMode"",
                   sc.""PaymentMethod"" AS ""paymentMethod"", sc.""Amount"" AS ""amount"",
                   sc.""VatAmount"" AS ""vatAmount"", sc.""AitAmount"" AS ""aitAmount"",
                   sc.""DiscountAmount"" AS ""discountAmount"", sc.""AdjustAmount"" AS ""adjustAmount"",
                   sc.""IsAdvance"" AS ""isAdvance"", sc.""CollectionDate"" AS ""collectionDate"", sc.""Notes"" AS ""notes""
            FROM ""salescollections"" sc
            LEFT JOIN ""businesspartners"" bp ON sc.""CustomerId"" = bp.""Id""
            WHERE sc.""TenantId"" = @TenantId AND sc.""IsDeleted"" = FALSE
              AND (@IsAdvance IS NULL OR sc.""IsAdvance"" = @IsAdvance)
              AND (@Search IS NULL OR sc.""ReceiptNo"" ILIKE CONCAT('%', @Search, '%') OR bp.""Name"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY sc.""CollectionDate"" DESC;",
            new { TenantId = tid, IsAdvance = isAdvance, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim() })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpPost("collections")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,Accountant")]
    public async Task<IActionResult> CreateCollection([FromBody] CreateSalesCollectionRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        var id = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        string receiptNo = $"COL-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}";
        await conn.ExecuteAsync(@"
            INSERT INTO ""salescollections"" (""Id"", ""TenantId"", ""ReceiptNo"", ""CustomerId"", ""OfficeName"", ""CollectionMode"", ""PaymentMethod"", ""Amount"", ""VatAmount"", ""AitAmount"", ""DiscountAmount"", ""AdjustAmount"", ""IsAdvance"", ""Notes"")
            VALUES (@Id, @TenantId, @ReceiptNo, @CustomerId, @OfficeName, @CollectionMode, @PaymentMethod, @Amount, @VatAmount, @AitAmount, @DiscountAmount, @AdjustAmount, @IsAdvance, @Notes);",
            new { Id = id, TenantId = tid, ReceiptNo = receiptNo, req.CustomerId, OfficeName = req.OfficeName ?? "Head Office", CollectionMode = req.CollectionMode ?? "Sales", PaymentMethod = req.PaymentMethod ?? "Cash", req.Amount, req.VatAmount, req.AitAmount, req.DiscountAmount, req.AdjustAmount, req.IsAdvance, req.Notes });
        return Ok(ApiResponse<Guid>.Ok(id, $"Collection {receiptNo} recorded."));
    }

    [HttpPut("collections/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier,Accountant")]
    public async Task<IActionResult> UpdateCollection(Guid id, [FromBody] CreateSalesCollectionRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""salescollections""
            SET ""OfficeName"" = COALESCE(@OfficeName, ""OfficeName""),
                ""CollectionMode"" = COALESCE(@CollectionMode, ""CollectionMode""),
                ""PaymentMethod"" = COALESCE(@PaymentMethod, ""PaymentMethod""),
                ""Amount"" = @Amount, ""VatAmount"" = @VatAmount, ""AitAmount"" = @AitAmount,
                ""DiscountAmount"" = @DiscountAmount, ""AdjustAmount"" = @AdjustAmount, ""Notes"" = @Notes
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { Id = id, TenantId = tid, req.OfficeName, req.CollectionMode, req.PaymentMethod, req.Amount, req.VatAmount, req.AitAmount, req.DiscountAmount, req.AdjustAmount, req.Notes });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Collection not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Collection updated."));
    }

    [HttpDelete("collections/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Accountant")]
    public async Task<IActionResult> DeleteCollection(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"UPDATE ""salescollections"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Collection not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Collection deleted."));
    }

    // 3. FIELD COLLECTIONS
    [HttpGet("field-collections")]
    public async Task<IActionResult> GetFieldCollections([FromQuery] string? search, [FromQuery] string? collectionType, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""MoneyReceiptNo"" AS ""moneyReceiptNo"", ""CollectionDate"" AS ""collectionDate"",
                   ""CustomerCode"" AS ""customerCode"", ""CustomerName"" AS ""customerName"", ""OfficeName"" AS ""officeName"",
                   ""Amount"" AS ""amount"", ""CollectionType"" AS ""collectionType"", ""DepositBankAccNo"" AS ""depositBankAccNo"",
                   ""ReceiveFromBank"" AS ""receiveFromBank"", ""InstrumentNo"" AS ""instrumentNo"",
                   ""InstrumentDate"" AS ""instrumentDate"", ""CollectedBy"" AS ""collectedBy"", ""DepositStatus"" AS ""depositStatus""
            FROM ""fieldcollections""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
              AND (@Type IS NULL OR LOWER(""CollectionType"") = LOWER(@Type))
              AND (@Search IS NULL OR ""MoneyReceiptNo"" ILIKE CONCAT('%', @Search, '%') OR ""CustomerName"" ILIKE CONCAT('%', @Search, '%') OR ""CollectedBy"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY ""CollectionDate"" DESC, ""CreatedAt"" DESC;",
            new { TenantId = tid, Type = string.IsNullOrWhiteSpace(collectionType) || collectionType == "all" ? null : collectionType.Trim(), Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim() })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpPost("field-collections")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier")]
    public async Task<IActionResult> CreateFieldCollection([FromBody] CreateFieldCollectionRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        var id = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        string mrNo = string.IsNullOrWhiteSpace(req.MoneyReceiptNo) ? $"MR-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(100, 999)}" : req.MoneyReceiptNo.Trim();
        await conn.ExecuteAsync(@"
            INSERT INTO ""fieldcollections"" (""Id"", ""TenantId"", ""MoneyReceiptNo"", ""CollectionDate"", ""CustomerId"", ""CustomerCode"", ""CustomerName"", ""OfficeName"", ""Amount"", ""CollectionType"", ""DepositBankAccNo"", ""ReceiveFromBank"", ""InstrumentNo"", ""InstrumentDate"", ""CollectedBy"", ""DepositStatus"")
            VALUES (@Id, @TenantId, @MrNo, @CollectionDate, @CustomerId, @CustomerCode, @CustomerName, @OfficeName, @Amount, @CollectionType, @DepositBankAccNo, @ReceiveFromBank, @InstrumentNo, @InstrumentDate, @CollectedBy, 'Pending');",
            new { Id = id, TenantId = tid, MrNo = mrNo, CollectionDate = req.CollectionDate ?? DateTime.UtcNow.Date, req.CustomerId, req.CustomerCode, req.CustomerName, OfficeName = req.OfficeName ?? "Head Office", req.Amount, CollectionType = req.CollectionType ?? "Cash", req.DepositBankAccNo, req.ReceiveFromBank, req.InstrumentNo, req.InstrumentDate, CollectedBy = req.CollectedBy ?? "Field Officer" });
        return Ok(ApiResponse<Guid>.Ok(id, $"Field collection {mrNo} created."));
    }

    [HttpPut("field-collections/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Cashier")]
    public async Task<IActionResult> UpdateFieldCollection(Guid id, [FromBody] CreateFieldCollectionRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""fieldcollections""
            SET ""CustomerName"" = COALESCE(@CustomerName, ""CustomerName""),
                ""OfficeName"" = COALESCE(@OfficeName, ""OfficeName""),
                ""Amount"" = @Amount,
                ""CollectionType"" = COALESCE(@CollectionType, ""CollectionType""),
                ""DepositBankAccNo"" = @DepositBankAccNo,
                ""CollectedBy"" = COALESCE(@CollectedBy, ""CollectedBy"")
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;",
            new { Id = id, TenantId = tid, req.CustomerName, req.OfficeName, req.Amount, req.CollectionType, req.DepositBankAccNo, req.CollectedBy });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Field collection not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Field collection updated."));
    }

    [HttpDelete("field-collections/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteFieldCollection(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"UPDATE ""fieldcollections"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Field collection not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Field collection deleted."));
    }

    [HttpPost("field-collections/deposit")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager,Accountant")]
    public async Task<IActionResult> DepositFieldCollections([FromBody] DepositFieldCollectionsRequest req, [FromQuery] Guid? tenantId = null)
    {
        if (req.Ids == null || req.Ids.Count == 0) return BadRequest(ApiResponse<bool>.Fail("Select at least one collection."));
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        await conn.ExecuteAsync(@"UPDATE ""fieldcollections"" SET ""DepositStatus"" = 'Deposited', ""DepositBankAccNo"" = COALESCE(@BankAcc, ""DepositBankAccNo"") WHERE ""TenantId"" = @TenantId AND ""Id"" = ANY(@Ids);",
            new { TenantId = tid, Ids = req.Ids.ToArray(), BankAcc = req.DepositBankAccNo });
        return Ok(ApiResponse<bool>.Ok(true, $"{req.Ids.Count} field collection(s) marked as Deposited."));
    }

    // 4. SALES TARGETS & COMMISSIONS
    [HttpGet("targets")]
    public async Task<IActionResult> GetTargets([FromQuery] string? targetType, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""TargetType"" AS ""targetType"", ""TargetBasedOn"" AS ""targetBasedOn"",
                   ""TargetName"" AS ""targetName"", ""Year"" AS ""year"", ""TotalAmount"" AS ""totalAmount"",
                   ""AchievedAmount"" AS ""achievedAmount"", ""CommissionRate"" AS ""commissionRate"",
                   ""CreatedBy"" AS ""createdBy"", ""CreatedAt"" AS ""createdAt""
            FROM ""salestargets""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
              AND (@Type IS NULL OR LOWER(""TargetType"") = LOWER(@Type))
            ORDER BY ""Year"" DESC, ""CreatedAt"" DESC;",
            new { TenantId = tid, Type = string.IsNullOrWhiteSpace(targetType) || targetType == "all" ? null : targetType.Trim() })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpPost("targets")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateTarget([FromBody] CreateSalesTargetRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        var id = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        await conn.ExecuteAsync(@"
            INSERT INTO ""salestargets"" (""Id"", ""TenantId"", ""TargetType"", ""TargetBasedOn"", ""TargetName"", ""Year"", ""TotalAmount"", ""AchievedAmount"", ""CommissionRate"", ""CreatedBy"")
            VALUES (@Id, @TenantId, @TargetType, @TargetBasedOn, @TargetName, @Year, @TotalAmount, @AchievedAmount, @CommissionRate, @CreatedBy);",
            new { Id = id, TenantId = tid, TargetType = req.TargetType ?? "Employee", TargetBasedOn = req.TargetBasedOn ?? "Amount Based Budget", req.TargetName, Year = req.Year > 0 ? req.Year : DateTime.UtcNow.Year, req.TotalAmount, req.AchievedAmount, req.CommissionRate, CreatedBy = req.CreatedBy ?? "Admin" });
        return Ok(ApiResponse<Guid>.Ok(id, "Sales target created."));
    }

    [HttpPut("targets/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateTarget(Guid id, [FromBody] CreateSalesTargetRequest req, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        await conn.ExecuteAsync(@"
            UPDATE ""salestargets""
            SET ""TargetType"" = @TargetType, ""TargetBasedOn"" = @TargetBasedOn, ""TargetName"" = @TargetName,
                ""Year"" = @Year, ""TotalAmount"" = @TotalAmount, ""AchievedAmount"" = @AchievedAmount, ""CommissionRate"" = @CommissionRate
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = tid, req.TargetType, req.TargetBasedOn, req.TargetName, req.Year, req.TotalAmount, req.AchievedAmount, req.CommissionRate });
        return Ok(ApiResponse<bool>.Ok(true, "Sales target updated."));
    }

    [HttpDelete("targets/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteTarget(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);
        var affected = await conn.ExecuteAsync(@"UPDATE ""salestargets"" SET ""IsDeleted"" = TRUE WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Sales target not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Sales target deleted."));
    }

    // 5. LIVE WORKFLOW METRICS
    [HttpGet("workflow/metrics")]
    public async Task<IActionResult> GetSalesWorkflowMetrics([FromQuery] Guid? tenantId = null)
    {
        var tid = tenantId ?? DefaultTenantId;
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureSchemaAsync(conn);

        var customers = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""businesspartners"" WHERE ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE AND ""Type"" IN (1, 3);", new { TenantId = tid });
        var orders = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""salesorders"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { TenantId = tid });
        var deliverySchedules = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""salesdeliveryschedules"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { TenantId = tid });
        var collections = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""salescollections"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { TenantId = tid });
        var fieldCollections = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""fieldcollections"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { TenantId = tid });
        var targets = await conn.ExecuteScalarAsync<int>(@"SELECT COUNT(*) FROM ""salestargets"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { TenantId = tid });

        async Task<int> SafeCountAsync(string table)
        {
            var exists = await conn.ExecuteScalarAsync<string?>(@"SELECT to_regclass(@T)::text;", new { T = $"public.{table}" });
            if (exists == null) return 0;
            return await conn.ExecuteScalarAsync<int>($@"SELECT COUNT(*) FROM ""{table}"" WHERE ""TenantId"" = @TenantId;", new { TenantId = tid });
        }

        var quotations = await SafeCountAsync("salesquotations");
        var challans = await SafeCountAsync("deliveryorders");
        var ecomSales = await SafeCountAsync("ecomsales");
        var salesCarts = await SafeCountAsync("ecomsalescarts");
        var returns = await SafeCountAsync("salesreturns");
        var warranties = await SafeCountAsync("warranties");

        return Ok(ApiResponse<object>.Ok(new
        {
            customers,
            quotations,
            orders,
            deliverySchedules,
            challans,
            ecomSales,
            salesCarts,
            collections,
            fieldCollections,
            returns,
            warranties,
            targets
        }));
    }
}

public record CreateDeliveryScheduleRequest(Guid? SalesOrderId, string? SoNo, string? OfficeName, Guid? CustomerId, string? CustomerCode, string? CustomerName, string? ProjectOutlet, string? ShippingAddress, string? Zone, string? Route, string? Section, DateTime? SoDate, DateTime? ExpectedDeliveryDate, string? Notes);
public record CreateSalesCollectionRequest(Guid? CustomerId, string? OfficeName, string? CollectionMode, string? PaymentMethod, decimal Amount, decimal VatAmount, decimal AitAmount, decimal DiscountAmount, decimal AdjustAmount, bool IsAdvance, string? Notes);
public record CreateFieldCollectionRequest(string? MoneyReceiptNo, DateTime? CollectionDate, Guid? CustomerId, string? CustomerCode, string? CustomerName, string? OfficeName, decimal Amount, string? CollectionType, string? DepositBankAccNo, string? ReceiveFromBank, string? InstrumentNo, DateTime? InstrumentDate, string? CollectedBy);
public record DepositFieldCollectionsRequest(List<Guid> Ids, string? DepositBankAccNo);
public record CreateSalesTargetRequest(string? TargetType, string? TargetBasedOn, string TargetName, int Year, decimal TotalAmount, decimal AchievedAmount, decimal CommissionRate, string? CreatedBy);
