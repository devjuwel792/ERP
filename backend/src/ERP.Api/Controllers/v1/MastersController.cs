using ERP.Application.Features.Masters;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class MastersController : ControllerBase
{
    private readonly ISender _sender;

    public MastersController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetProductCategoriesQuery(targetTenantId, companyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<ProductCategoryDto>>.Ok(result.Value));
    }

    [HttpPost("categories")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = request.CompanyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new CreateProductCategoryCommand(targetTenantId, targetCompanyId, request.Code, request.Name, request.ParentId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Product category created successfully."));
    }

    [HttpGet("uom")]
    public async Task<IActionResult> GetUom([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetUnitsOfMeasureQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<UnitOfMeasureDto>>.Ok(result.Value));
    }

    [HttpPost("uom")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateUom([FromBody] CreateUnitOfMeasureCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Unit of measure created successfully."));
    }
}

public record CreateCategoryRequest(Guid? CompanyId, string Code, string Name, Guid? ParentId);

