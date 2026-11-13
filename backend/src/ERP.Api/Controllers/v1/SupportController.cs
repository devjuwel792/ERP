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
public class SupportController : ControllerBase
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public SupportController(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    /// <summary>GET /api/v1/support/tickets</summary>
    [HttpGet("tickets")]
    public async Task<IActionResult> GetTickets([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        // supporttickets table has no IsDeleted column — omit that filter
        var sql = @"
            SELECT ""Id"", ""TicketNumber"" AS ""TicketCode"", ""Subject"", ""CustomerName"",
                   ""Status"", ""Priority"", ""CreatedAt""
            FROM ""supporttickets""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""CreatedAt"" DESC";

        var tickets = await conn.QueryAsync<SupportTicketDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<SupportTicketDto>>.Ok(tickets));
    }

    /// <summary>PUT /api/v1/support/tickets/{id}</summary>
    [HttpPut("tickets/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SupportManager,SupportAgent")]
    public async Task<IActionResult> UpdateTicket(Guid id, [FromBody] UpdateSupportTicketRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            UPDATE ""supporttickets""
            SET ""Status""   = COALESCE(@Status,   ""Status""),
                ""Priority"" = COALESCE(@Priority, ""Priority""),
                ""AssignedTo"" = COALESCE(@AssignedTo, ""AssignedTo""),
                ""ResolvedAt"" = CASE WHEN @Status = 'Resolved' THEN CURRENT_TIMESTAMP ELSE ""ResolvedAt"" END
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            Id = id,
            TenantId = targetTenantId,
            req.Status,
            req.Priority,
            req.AssignedTo,
        });

        if (rows == 0)
            return NotFound(ApiResponse<bool>.Fail("Support ticket not found."));

        return Ok(ApiResponse<bool>.Ok(true, "Support ticket updated successfully."));
    }
}

public class SupportTicketDto
{
    public Guid Id { get; set; }
    public string TicketCode { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string Status { get; set; } = "Open";
    public string Priority { get; set; } = "Medium";
    public DateTime CreatedAt { get; set; }
}

public record UpdateSupportTicketRequest(string? Status, string? Priority, string? AssignedTo);
