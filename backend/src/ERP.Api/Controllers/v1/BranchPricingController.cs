using ERP.Application.Features.Masters;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/branch-pricing")]
public class BranchPricingController : ControllerBase
{
    private readonly ISender _sender;
    private static readonly Guid DefaultTenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");

    public BranchPricingController(ISender sender)
    {
        _sender = sender;
    }

    private Guid GetTenantId(Guid? tenantId) => tenantId ?? DefaultTenantId;

    [HttpGet("{branchId:guid}")]
    public async Task<IActionResult> GetBranchPricing(
        Guid branchId,
        [FromQuery] Guid? tenantId,
        [FromQuery] Guid? categoryId,
        [FromQuery] string? statusFilter = "ALL",
        [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var query = new GetBranchPricingOverviewQuery(
            GetTenantId(tenantId),
            branchId,
            categoryId,
            statusFilter,
            search
        );

        var result = await _sender.Send(query, cancellationToken);
        return Ok(ApiResponse<IEnumerable<BranchProductPricingDto>>.Ok(result.Value));
    }

    [HttpPost("{branchId:guid}/override-price")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager,BranchManager")]
    public async Task<IActionResult> OverridePrice(
        Guid branchId,
        [FromBody] OverridePriceRequest request,
        [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var command = new OverrideBranchPriceCommand(
            GetTenantId(tenantId),
            branchId,
            request.ProductId,
            request.CustomPrice
        );

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Branch product price override saved successfully."));
    }

    [HttpPost("{branchId:guid}/toggle-availability")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager,BranchManager")]
    public async Task<IActionResult> ToggleAvailability(
        Guid branchId,
        [FromBody] ToggleAvailabilityRequest request,
        [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var command = new ToggleBranchAvailabilityCommand(
            GetTenantId(tenantId),
            branchId,
            request.ProductId,
            request.IsAvailable
        );

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        var msg = request.IsAvailable ? "Product marked AVAILABLE in branch." : "Product marked SOLD OUT / UNAVAILABLE in branch.";
        return Ok(ApiResponse<bool>.Ok(true, msg));
    }

    [HttpDelete("{branchId:guid}/reset/{productId:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager,BranchManager")]
    public async Task<IActionResult> ResetPrice(
        Guid branchId,
        Guid productId,
        [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var command = new ResetBranchPriceCommand(
            GetTenantId(tenantId),
            branchId,
            productId
        );

        var result = await _sender.Send(command, cancellationToken);
        return Ok(ApiResponse<bool>.Ok(true, "Branch custom price removed. Product reverted to HQ catalog base price."));
    }

    [HttpPost("{branchId:guid}/batch")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> BatchUpdatePricing(
        Guid branchId,
        [FromBody] BatchUpdatePricingRequest request,
        [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var items = request.Items.Select(i => new BatchUpdateBranchPricingItem(i.ProductId, i.CustomPrice, i.IsAvailable)).ToList();
        var command = new BatchUpdateBranchPricingCommand(
            GetTenantId(tenantId),
            branchId,
            items
        );

        var result = await _sender.Send(command, cancellationToken);
        return Ok(ApiResponse<bool>.Ok(true, "Batch branch pricing applied successfully."));
    }
}

public record OverridePriceRequest(Guid ProductId, decimal? CustomPrice);
public record ToggleAvailabilityRequest(Guid ProductId, bool IsAvailable);
public record BatchPricingItemDto(Guid ProductId, decimal? CustomPrice, bool? IsAvailable);
public record BatchUpdatePricingRequest(List<BatchPricingItemDto> Items);

