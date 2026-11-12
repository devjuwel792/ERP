using ERP.Application.Features.Crm;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class CrmController : ControllerBase
{
    private readonly ISender _sender;

    public CrmController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("leads")]
    public async Task<IActionResult> GetLeads([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

        var result = await _sender.Send(new GetCrmLeadsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<CrmLeadDto>>.Ok(result.Value));
    }

    [HttpGet("leads/{id}")]
    public async Task<IActionResult> GetLeadById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetCrmLeadByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<CrmLeadDto>.Fail(result.Error!));

        return Ok(ApiResponse<CrmLeadDto>.Ok(result.Value));
    }

    [HttpPost("leads")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateLead([FromBody] CreateCrmLeadCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "CRM Lead created successfully."));
    }

    [HttpPut("leads/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateLead([FromRoute] Guid id, [FromBody] UpdateCrmLeadRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateCrmLeadCommand(id, targetTenantId, request.Name, request.CompanyName, request.Email, request.Phone, request.Status, request.EstimatedValue);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "CRM Lead updated successfully."));
    }

    [HttpDelete("leads/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteLead([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteCrmLeadCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "CRM Lead removed successfully."));
    }

    [HttpGet("opportunities")]
    public async Task<IActionResult> GetOpportunities([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetCrmOpportunitiesQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<CrmOpportunityDto>>.Ok(result.Value));
    }

    [HttpPost("opportunities")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateOpportunity([FromBody] CreateCrmOpportunityCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "CRM Opportunity registered successfully."));
    }

    [HttpGet("deals/kanban")]
    public async Task<IActionResult> GetDealsKanban([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        return await GetOpportunities(tenantId, companyId, cancellationToken);
    }

    [HttpGet("customers/{customerId}/timeline")]
    public IActionResult GetCustomerTimeline(Guid customerId)
    {
        var timeline = new[]
        {
            new { Type = "Meeting", Title = "Quarterly Business Review with CTO", Date = "2026-11-10", Status = "Completed" },
            new { Type = "Quotation", Title = "QUO-2026-081 Sent ($42,500)", Date = "2026-11-11", Status = "Active" },
            new { Type = "Invoice", Title = "INV-2026-104 Dispatched ($31,000)", Date = "2026-11-12", Status = "Paid" }
        };
        return Ok(ApiResponse<object>.Ok(timeline));
    }
}

public record UpdateCrmLeadRequest(string Name, string? CompanyName, string? Email, string? Phone, string Status, decimal EstimatedValue);
