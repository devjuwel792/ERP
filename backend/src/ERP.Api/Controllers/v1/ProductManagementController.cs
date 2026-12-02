using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Application.Features.Masters.ProductManagement;
using ERP.Application.Features.Masters.Products;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/product-management")]
public class ProductManagementController : ControllerBase
{
    private readonly ISender _sender;
    private readonly IDbConnectionFactory _dbConnectionFactory;

    // Default demo IDs (same pattern as other controllers)
    private static readonly Guid DefaultTenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");
    private static readonly Guid DefaultCompanyId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid DefaultUserId = Guid.Parse("00000000-0000-0000-0000-000000000001");

    public ProductManagementController(ISender sender, IDbConnectionFactory dbConnectionFactory)
    {
        _sender = sender;
        _dbConnectionFactory = dbConnectionFactory;
    }

    private Guid GetTenantId(Guid? tenantId) => tenantId ?? DefaultTenantId;
    private Guid GetCompanyId(Guid? companyId) => companyId ?? DefaultCompanyId;
    private Guid GetUserId() => DefaultUserId; // TODO: Extract from JWT claims

    // ===========================================================
    // BRANDS
    // ===========================================================

    [HttpGet("brands")]
    public async Task<IActionResult> GetBrands(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        [FromQuery] int page = 1, [FromQuery] int limit = 20, [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetBrandsQuery(GetTenantId(tenantId), GetCompanyId(companyId), page, limit, search),
            cancellationToken);
        return Ok(ApiResponse<PagedResult<ERP.Application.Features.Masters.ProductManagement.BrandDto>>.Ok(result.Value));
    }

    [HttpGet("brands/dropdown")]
    public async Task<IActionResult> GetBrandsDropdown(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetBrandsDropdownQuery(GetTenantId(tenantId), GetCompanyId(companyId)),
            cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<BrandDropdownDto>>.Ok(result.Value));
    }

    [HttpGet("brands/{id:guid}")]
    public async Task<IActionResult> GetBrandById(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetBrandByIdQuery(GetTenantId(tenantId), id), cancellationToken);
        if (result.Value == null) return NotFound(ApiResponse<ERP.Application.Features.Masters.ProductManagement.BrandDto?>.Fail("Brand not found."));
        return Ok(ApiResponse<ERP.Application.Features.Masters.ProductManagement.BrandDto>.Ok(result.Value));
    }

    [HttpPost("brands")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateBrand(
        [FromBody] CreateBrandReq req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new CreateBrandCommand(GetTenantId(tenantId), GetCompanyId(companyId), req.Name, req.Code, req.LogoUrl, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        return Ok(ApiResponse<Guid>.Ok(result.Value, "Brand created successfully."));
    }

    [HttpPut("brands/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateBrand(
        Guid id, [FromBody] UpdateBrandReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateBrandCommand(GetTenantId(tenantId), id, req.Name, req.Code, req.LogoUrl, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Brand updated successfully."));
    }

    [HttpPatch("brands/{id:guid}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateBrandStatus(
        Guid id, [FromBody] UpdateStatusRequest req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateBrandStatusCommand(GetTenantId(tenantId), id, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Brand status updated successfully."));
    }

    [HttpDelete("brands/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteBrand(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new DeleteBrandCommand(GetTenantId(tenantId), id, GetUserId()), cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Brand deleted successfully."));
    }

    // ===========================================================
    // CATEGORIES
    // ===========================================================

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        [FromQuery] int page = 1, [FromQuery] int limit = 20, [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetCategoriesQuery(GetTenantId(tenantId), GetCompanyId(companyId), page, limit, search),
            cancellationToken);
        return Ok(ApiResponse<PagedResult<CategoryDto>>.Ok(result.Value));
    }

    [HttpGet("categories/dropdown")]
    public async Task<IActionResult> GetCategoriesDropdown(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetCategoriesDropdownQuery(GetTenantId(tenantId), GetCompanyId(companyId)),
            cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<CategoryDropdownDto>>.Ok(result.Value));
    }

    [HttpGet("categories/{id:guid}")]
    public async Task<IActionResult> GetCategoryById(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetCategoryByIdQuery(GetTenantId(tenantId), id), cancellationToken);
        if (result.Value == null) return NotFound(ApiResponse<CategoryDto?>.Fail("Category not found."));
        return Ok(ApiResponse<CategoryDto>.Ok(result.Value));
    }

    [HttpPost("categories")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateCategory(
        [FromBody] CreateCategoryReq req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new CreateCategoryCommand(GetTenantId(tenantId), GetCompanyId(companyId), req.Name, req.Code, req.Description, req.ImageUrl, req.ParentId, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        return Ok(ApiResponse<Guid>.Ok(result.Value, "Category created successfully."));
    }

    [HttpPut("categories/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateCategory(
        Guid id, [FromBody] UpdateCategoryReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateCategoryCommand(GetTenantId(tenantId), id, req.Name, req.Code, req.Description, req.ImageUrl, req.ParentId, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Category updated successfully."));
    }

    [HttpDelete("categories/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteCategory(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new DeleteCategoryCommand(GetTenantId(tenantId), id, GetUserId()), cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Category deleted successfully."));
    }

    // ===========================================================
    // ATTRIBUTES
    // ===========================================================

    [HttpGet("attributes")]
    public async Task<IActionResult> GetAttributes(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        [FromQuery] int page = 1, [FromQuery] int limit = 20, [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetAttributesQuery(GetTenantId(tenantId), GetCompanyId(companyId), page, limit, search),
            cancellationToken);
        return Ok(ApiResponse<PagedResult<AttributeDto>>.Ok(result.Value));
    }

    [HttpGet("attributes/dropdown")]
    public async Task<IActionResult> GetAttributesDropdown(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetAttributesDropdownQuery(GetTenantId(tenantId), GetCompanyId(companyId)),
            cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<AttributeDropdownDto>>.Ok(result.Value));
    }

    [HttpGet("attributes/{id:guid}")]
    public async Task<IActionResult> GetAttributeById(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetAttributeByIdQuery(GetTenantId(tenantId), id), cancellationToken);
        if (result.Value == null) return NotFound(ApiResponse<AttributeDto?>.Fail("Attribute not found."));
        return Ok(ApiResponse<AttributeDto>.Ok(result.Value));
    }

    [HttpPost("attributes")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateAttribute(
        [FromBody] CreateAttributeReq req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new CreateAttributeCommand(GetTenantId(tenantId), GetCompanyId(companyId), req.Name, req.Code, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        return Ok(ApiResponse<Guid>.Ok(result.Value, "Attribute created successfully."));
    }

    [HttpPut("attributes/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateAttribute(
        Guid id, [FromBody] UpdateAttributeReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateAttributeCommand(GetTenantId(tenantId), id, req.Name, req.Code, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Attribute updated successfully."));
    }

    [HttpPatch("attributes/{id:guid}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateAttributeStatus(
        Guid id, [FromBody] UpdateStatusRequest req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateAttributeStatusCommand(GetTenantId(tenantId), id, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Attribute status updated successfully."));
    }

    [HttpDelete("attributes/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteAttribute(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new DeleteAttributeCommand(GetTenantId(tenantId), id, GetUserId()), cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Attribute deleted successfully."));
    }

    [HttpGet("attributes/{id:guid}/values")]
    public async Task<IActionResult> GetAttributeValues(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetAttributeValuesQuery(GetTenantId(tenantId), id), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<AttributeValueDto>>.Ok(result.Value));
    }

    [HttpPost("attributes/{id:guid}/values")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> AddAttributeValue(
        Guid id, [FromBody] AddAttributeValueReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new AddAttributeValueCommand(GetTenantId(tenantId), id, req.Value, req.HexColor, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        return Ok(ApiResponse<Guid>.Ok(result.Value, "Attribute value added successfully."));
    }

    [HttpPut("attributes/{id:guid}/values/{valueId:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateAttributeValue(
        Guid id, Guid valueId, [FromBody] UpdateAttributeValueReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateAttributeValueCommand(GetTenantId(tenantId), valueId, id, req.Value, req.HexColor, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Attribute value updated successfully."));
    }

    [HttpDelete("attributes/{id:guid}/values/{valueId:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteAttributeValue(
        Guid id, Guid valueId, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new DeleteAttributeValueCommand(GetTenantId(tenantId), valueId, id, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Attribute value deleted successfully."));
    }

    // ===========================================================
    // UNITS
    // ===========================================================

    [HttpGet("units")]
    public async Task<IActionResult> GetUnits(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        [FromQuery] int page = 1, [FromQuery] int limit = 20, [FromQuery] string? search = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetUnitsQuery(GetTenantId(tenantId), GetCompanyId(companyId), page, limit, search),
            cancellationToken);
        return Ok(ApiResponse<PagedResult<UnitDto>>.Ok(result.Value));
    }

    [HttpGet("units/dropdown")]
    public async Task<IActionResult> GetUnitsDropdown(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, [FromQuery] string? search,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetUnitsDropdownQuery(GetTenantId(tenantId), GetCompanyId(companyId), search),
            cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<UnitDropdownDto>>.Ok(result.Value));
    }

    [HttpGet("units/{id:guid}")]
    public async Task<IActionResult> GetUnitById(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetUnitByIdQuery(GetTenantId(tenantId), id), cancellationToken);
        if (result.Value == null) return NotFound(ApiResponse<UnitDto?>.Fail("Unit not found."));
        return Ok(ApiResponse<UnitDto>.Ok(result.Value));
    }

    [HttpPost("units")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateUnit(
        [FromBody] CreateUnitReq req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new CreateUnitCommand(GetTenantId(tenantId), GetCompanyId(companyId), req.Name, req.Symbol, req.BaseUnitId, req.ConversionFactor ?? 1m, req.ConversionOperator ?? "*", GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        return Ok(ApiResponse<Guid>.Ok(result.Value, "Unit created successfully."));
    }

    [HttpPut("units/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateUnit(
        Guid id, [FromBody] UpdateUnitReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateUnitCommand(GetTenantId(tenantId), id, req.Name, req.Symbol, req.BaseUnitId, req.ConversionFactor, req.ConversionOperator, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Unit updated successfully."));
    }

    [HttpPatch("units/{id:guid}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateUnitStatus(
        Guid id, [FromBody] UpdateStatusRequest req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateUnitStatusCommand(GetTenantId(tenantId), id, req.IsActive, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Unit status updated successfully."));
    }

    [HttpDelete("units/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteUnit(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new DeleteUnitCommand(GetTenantId(tenantId), id, GetUserId()), cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Unit deleted successfully."));
    }

    // ===========================================================
    // PRODUCTS (ENHANCED)
    // ===========================================================

    [HttpGet("products")]
    public async Task<IActionResult> GetProducts(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        [FromQuery] int page = 1, [FromQuery] int limit = 20,
        [FromQuery] string? search = null, [FromQuery] string? status = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetProductsEnhancedQuery(GetTenantId(tenantId), GetCompanyId(companyId), page, limit, search, status),
            cancellationToken);
        return Ok(ApiResponse<PagedResult<ProductEnhancedDto>>.Ok(result.Value));
    }

    [HttpGet("products/{id:guid}")]
    public async Task<IActionResult> GetProductById(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetProductByIdEnhancedQuery(GetTenantId(tenantId), id), cancellationToken);
        if (result.Value == null) return NotFound(ApiResponse<ProductEnhancedDto?>.Fail("Product not found."));
        return Ok(ApiResponse<ProductEnhancedDto>.Ok(result.Value));
    }

    [HttpPost("products")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateProduct(
        [FromBody] CreateProductEnhancedReq req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var variants = req.Variants?.Select(v => new CreateProductVariantDto(
            v.VariantName, v.Sku, v.Barcode, v.Price, v.CostPrice, v.CurrentStock)).ToList();

        var result = await _sender.Send(
            new CreateProductEnhancedCommand(
                GetTenantId(tenantId), GetCompanyId(companyId),
                req.Code, req.SKU, req.Name, req.Barcode, req.Description, req.ShortDescription,
                req.CategoryId, req.BrandId, req.UnitId,
                req.PurchasePrice ?? 0, req.SalePrice ?? 0, req.StandardCost ?? 0,
                req.MinStock ?? 0, req.MaxStock ?? 1000, req.ReorderPoint ?? 10,
                req.PublishStatus ?? "publish", req.ManageStock ?? true, req.SoldIndividually ?? false,
                req.LowStockThreshold ?? 1, req.Quantity ?? 0, GetUserId(),
                req.ProductType ?? "unmanufactured", req.IsSerialProduct ?? false, variants),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        return Ok(ApiResponse<Guid>.Ok(result.Value, "Product created successfully."));
    }

    [HttpPut("products/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateProduct(
        Guid id, [FromBody] UpdateProductEnhancedReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var variants = req.Variants?.Select(v => new CreateProductVariantDto(
            v.VariantName, v.Sku, v.Barcode, v.Price, v.CostPrice, v.CurrentStock)).ToList();

        var result = await _sender.Send(
            new UpdateProductEnhancedCommand(
                GetTenantId(tenantId), id,
                req.Name, req.Code, req.SKU, req.Barcode, req.Description, req.ShortDescription,
                req.CategoryId, req.BrandId, req.UnitId,
                req.PurchasePrice, req.SalePrice, req.StandardCost,
                req.MinStock, req.MaxStock, req.ReorderPoint,
                req.PublishStatus, req.ManageStock, req.SoldIndividually,
                req.LowStockThreshold, req.Quantity, req.IsActive, GetUserId(),
                req.ProductType, req.IsSerialProduct, variants),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Product updated successfully."));
    }

    [HttpGet("products/dropdown")]
    public async Task<IActionResult> GetProductsDropdown(
        [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, [FromQuery] string? search, [FromQuery] string? productType,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetProductsDropdownQuery(GetTenantId(tenantId), GetCompanyId(companyId), search, productType),
            cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<ProductDropdownDto>>.Ok(result.Value));
    }

    [HttpGet("products/{productId:guid}/variants")]
    public async Task<IActionResult> GetProductVariants(
        Guid productId, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetProductVariantsQuery(GetTenantId(tenantId), productId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<ERP.Application.Features.Masters.ProductManagement.ProductVariantDto>>.Ok(result.Value));
    }

    [HttpPost("products/{productId:guid}/variants")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager,PurchaseManager,DepartmentManager,Employee")]
    public async Task<IActionResult> CreateProductVariant(
        Guid productId, [FromBody] CreateProductVariantReq req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new CreateProductVariantCommand(
                GetTenantId(tenantId), productId,
                req.VariantName, req.Sku, req.Barcode, req.Price, req.CostPrice, req.CurrentStock),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<ERP.Application.Features.Masters.ProductManagement.ProductVariantDto>.Fail(result.Error!));
        return Ok(ApiResponse<ERP.Application.Features.Masters.ProductManagement.ProductVariantDto>.Ok(result.Value, "Product variant created successfully."));
    }

    [HttpGet("products/types")]
    public async Task<IActionResult> GetProductTypes(
        [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetProductTypesQuery(GetTenantId(tenantId)),
            cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<string>>.Ok(result.Value));
    }

    [HttpGet("products/barcode/{barcode}")]
    public async Task<IActionResult> GetProductByBarcode(
        string barcode, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new GetProductByBarcodeQuery(GetTenantId(tenantId), barcode), cancellationToken);
        if (result.Value == null) return NotFound(ApiResponse<ProductEnhancedDto?>.Fail("Product not found with this barcode."));
        return Ok(ApiResponse<ProductEnhancedDto>.Ok(result.Value));
    }

    [HttpPost("products/bulk")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateBulkProducts(
        [FromBody] CreateBulkProductsRequest req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new CreateBulkProductsCommand(
                GetTenantId(tenantId), GetCompanyId(companyId),
                req.Products.Select(p => new BulkProductItem(
                    p.Code, p.SKU, p.Name, p.Barcode, p.Description, p.ShortDescription,
                    p.CategoryId, p.BrandId, p.UnitId,
                    p.PurchasePrice, p.SalePrice, p.StandardCost,
                    p.MinStock, p.MaxStock, p.ReorderPoint,
                    p.PublishStatus ?? "publish", p.ManageStock ?? true, p.SoldIndividually ?? false,
                    p.LowStockThreshold.GetValueOrDefault(1m), p.Quantity.GetValueOrDefault())).ToList(),
                GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<IReadOnlyList<Guid>>.Fail(result.Error!));
        return Ok(ApiResponse<IReadOnlyList<Guid>>.Ok(result.Value, $"{result.Value.Count} products created successfully."));
    }

    [HttpPatch("products/{id:guid}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateProductStatus(
        Guid id, [FromBody] UpdateProductStatusRequest req, [FromQuery] Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new UpdateProductStatusCommand(GetTenantId(tenantId), id, req.PublishStatus, GetUserId()),
            cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Product status updated successfully."));
    }

    [HttpDelete("products/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteProduct(
        Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var result = await _sender.Send(
            new DeleteProductCommand(GetTenantId(tenantId), id, GetUserId()), cancellationToken);
        if (result.IsFailure) return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        return Ok(ApiResponse<bool>.Ok(result.Value, "Product deleted successfully."));
    }

    // ===========================================================
    // PRODUCT EXTRAS: QR CODE, STRUCTURED SPECS & DOCUMENTS
    // ===========================================================
    private static async Task EnsureExtrasAndBundlesSchemaAsync(IDbConnection conn, IDbTransaction? tx = null)
    {
        await conn.ExecuteAsync(@"
            ALTER TABLE ""products"" ADD COLUMN IF NOT EXISTS ""QrCode"" VARCHAR(255);
            ALTER TABLE ""products"" ADD COLUMN IF NOT EXISTS ""SpecificationsJson"" TEXT;
            ALTER TABLE ""products"" ADD COLUMN IF NOT EXISTS ""DocumentsJson"" TEXT;

            CREATE TABLE IF NOT EXISTS ""productbundles"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""BundleCode"" VARCHAR(100) NOT NULL,
                ""Name"" VARCHAR(255) NOT NULL,
                ""Description"" TEXT,
                ""BundlePrice"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""DiscountPercent"" NUMERIC(5,2) NOT NULL DEFAULT 0,
                ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE,
                ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ""UpdatedAt"" TIMESTAMPTZ
            );

            CREATE TABLE IF NOT EXISTS ""productbundleitems"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""BundleId"" UUID NOT NULL REFERENCES ""productbundles""(""Id"") ON DELETE CASCADE,
                ""ProductId"" UUID NOT NULL,
                ""Quantity"" NUMERIC(18,2) NOT NULL DEFAULT 1,
                ""UnitPrice"" NUMERIC(18,2) NOT NULL DEFAULT 0
            );", transaction: tx);
    }

    [HttpGet("products/{id:guid}/extras")]
    public async Task<IActionResult> GetProductExtras(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureExtrasAndBundlesSchemaAsync(conn);
        var row = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""QrCode"" AS ""qrCode"", ""SpecificationsJson"" AS ""specificationsJson"", ""DocumentsJson"" AS ""documentsJson""
            FROM ""products"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        if (row == null) return NotFound(ApiResponse<object>.Fail("Product not found."));
        return Ok(ApiResponse<object>.Ok(row));
    }

    [HttpPut("products/{id:guid}/extras")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> SaveProductExtras(Guid id, [FromBody] SaveProductExtrasReq req, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureExtrasAndBundlesSchemaAsync(conn);
        await conn.ExecuteAsync(@"
            UPDATE ""products""
            SET ""QrCode"" = @QrCode,
                ""SpecificationsJson"" = @SpecificationsJson,
                ""DocumentsJson"" = @DocumentsJson,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
            new { Id = id, TenantId = tid, req.QrCode, req.SpecificationsJson, req.DocumentsJson });
        return Ok(ApiResponse<bool>.Ok(true, "Product QR, specifications & documents saved."));
    }

    // ===========================================================
    // PRODUCT BUNDLES / KITS
    // ===========================================================
    [HttpGet("bundles")]
    public async Task<IActionResult> GetBundles([FromQuery] string? search = null, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureExtrasAndBundlesSchemaAsync(conn);
        var rows = (await conn.QueryAsync<dynamic>(@"
            SELECT b.""Id"" AS ""id"", b.""BundleCode"" AS ""bundleCode"", b.""Name"" AS ""name"",
                   b.""Description"" AS ""description"", b.""BundlePrice"" AS ""bundlePrice"",
                   b.""DiscountPercent"" AS ""discountPercent"", b.""IsActive"" AS ""isActive"",
                   (SELECT COUNT(*) FROM ""productbundleitems"" bi WHERE bi.""BundleId"" = b.""Id"") AS ""itemCount"",
                   b.""CreatedAt"" AS ""createdAt""
            FROM ""productbundles"" b
            WHERE b.""TenantId"" = @TenantId AND b.""IsDeleted"" = FALSE
              AND (@Search IS NULL OR b.""Name"" ILIKE CONCAT('%', @Search, '%') OR b.""BundleCode"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY b.""CreatedAt"" DESC;",
            new { TenantId = tid, Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim() })).ToList();
        return Ok(ApiResponse<List<dynamic>>.Ok(rows));
    }

    [HttpGet("bundles/{id:guid}")]
    public async Task<IActionResult> GetBundleById(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureExtrasAndBundlesSchemaAsync(conn);
        var bundle = await conn.QuerySingleOrDefaultAsync<dynamic>(@"
            SELECT ""Id"" AS ""id"", ""BundleCode"" AS ""bundleCode"", ""Name"" AS ""name"",
                   ""Description"" AS ""description"", ""BundlePrice"" AS ""bundlePrice"",
                   ""DiscountPercent"" AS ""discountPercent"", ""IsActive"" AS ""isActive""
            FROM ""productbundles"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE;", new { Id = id, TenantId = tid });
        if (bundle == null) return NotFound(ApiResponse<object>.Fail("Bundle not found."));

        var items = (await conn.QueryAsync<dynamic>(@"
            SELECT bi.""Id"" AS ""id"", bi.""ProductId"" AS ""productId"", COALESCE(p.""Name"", 'Product') AS ""productName"",
                   COALESCE(p.""SKU"", '') AS ""sku"", bi.""Quantity"" AS ""quantity"", bi.""UnitPrice"" AS ""unitPrice""
            FROM ""productbundleitems"" bi
            LEFT JOIN ""products"" p ON bi.""ProductId"" = p.""Id""
            WHERE bi.""BundleId"" = @Id;", new { Id = id })).ToList();
        return Ok(ApiResponse<object>.Ok(new { bundle, items }));
    }

    [HttpPost("bundles")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateBundle([FromBody] SaveProductBundleReq req, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        var id = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await EnsureExtrasAndBundlesSchemaAsync(conn, tx);
            string code = string.IsNullOrWhiteSpace(req.BundleCode) ? $"KIT-{DateTime.UtcNow:yyyyMM}-{Random.Shared.Next(100, 999)}" : req.BundleCode.Trim();
            await conn.ExecuteAsync(@"
                INSERT INTO ""productbundles"" (""Id"", ""TenantId"", ""BundleCode"", ""Name"", ""Description"", ""BundlePrice"", ""DiscountPercent"", ""IsActive"")
                VALUES (@Id, @TenantId, @Code, @Name, @Description, @BundlePrice, @DiscountPercent, @IsActive);",
                new { Id = id, TenantId = tid, Code = code, req.Name, req.Description, req.BundlePrice, req.DiscountPercent, IsActive = req.IsActive ?? true }, tx);

            if (req.Items != null)
            {
                foreach (var it in req.Items)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO ""productbundleitems"" (""Id"", ""BundleId"", ""ProductId"", ""Quantity"", ""UnitPrice"")
                        VALUES (gen_random_uuid(), @BundleId, @ProductId, @Quantity, @UnitPrice);",
                        new { BundleId = id, it.ProductId, it.Quantity, it.UnitPrice }, tx);
                }
            }
            tx.Commit();
            return Ok(ApiResponse<Guid>.Ok(id, $"Bundle {code} created."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<Guid>.Fail($"Failed to create bundle: {ex.Message}"));
        }
    }

    [HttpPut("bundles/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> UpdateBundle(Guid id, [FromBody] SaveProductBundleReq req, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();
        try
        {
            await EnsureExtrasAndBundlesSchemaAsync(conn, tx);
            await conn.ExecuteAsync(@"
                UPDATE ""productbundles""
                SET ""Name"" = @Name, ""Description"" = @Description, ""BundlePrice"" = @BundlePrice,
                    ""DiscountPercent"" = @DiscountPercent, ""IsActive"" = COALESCE(@IsActive, ""IsActive""),
                    ""UpdatedAt"" = CURRENT_TIMESTAMP
                WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;",
                new { Id = id, TenantId = tid, req.Name, req.Description, req.BundlePrice, req.DiscountPercent, req.IsActive }, tx);

            await conn.ExecuteAsync(@"DELETE FROM ""productbundleitems"" WHERE ""BundleId"" = @Id;", new { Id = id }, tx);
            if (req.Items != null)
            {
                foreach (var it in req.Items)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO ""productbundleitems"" (""Id"", ""BundleId"", ""ProductId"", ""Quantity"", ""UnitPrice"")
                        VALUES (gen_random_uuid(), @BundleId, @ProductId, @Quantity, @UnitPrice);",
                        new { BundleId = id, it.ProductId, it.Quantity, it.UnitPrice }, tx);
                }
            }
            tx.Commit();
            return Ok(ApiResponse<bool>.Ok(true, "Bundle updated."));
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return BadRequest(ApiResponse<bool>.Fail($"Failed to update bundle: {ex.Message}"));
        }
    }

    [HttpDelete("bundles/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> DeleteBundle(Guid id, [FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureExtrasAndBundlesSchemaAsync(conn);
        await conn.ExecuteAsync(@"UPDATE ""productbundles"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = tid });
        return Ok(ApiResponse<bool>.Ok(true, "Bundle deleted."));
    }

    // ===========================================================
    // LIVE WORKFLOW METRICS
    // ===========================================================
    [HttpGet("workflow/metrics")]
    public async Task<IActionResult> GetProductWorkflowMetrics([FromQuery] Guid? tenantId = null)
    {
        var tid = GetTenantId(tenantId);
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureExtrasAndBundlesSchemaAsync(conn);

        async Task<int> SafeCountAsync(string table, bool checkDeleted = false)
        {
            var exists = await conn.ExecuteScalarAsync<string?>(@"SELECT to_regclass(@T)::text;", new { T = $"public.{table}" });
            if (exists == null) return 0;
            var delClause = checkDeleted ? @" AND COALESCE(""IsDeleted"", FALSE) = FALSE" : "";
            return await conn.ExecuteScalarAsync<int>($@"SELECT COUNT(*) FROM ""{table}"" WHERE ""TenantId"" = @TenantId{delClause};", new { TenantId = tid });
        }

        var categories = await SafeCountAsync("productcategories", true);
        var brands = await SafeCountAsync("productbrands", true);
        var units = await SafeCountAsync("units", true);
        var attributes = await SafeCountAsync("productattributes", true);
        var products = await SafeCountAsync("products", true);
        var bundles = await SafeCountAsync("productbundles", true);
        var serials = await SafeCountAsync("productserialnumbers", false);
        var stockItems = await SafeCountAsync("stockitems", false);

        return Ok(ApiResponse<object>.Ok(new
        {
            categories,
            brands,
            units,
            attributes,
            products,
            bundles,
            serials,
            stockItems
        }));
    }
}

// ============================================================
// REQUEST RECORD TYPES
// ============================================================

public record CreateBrandReq(string Name, string? Code, string? LogoUrl);
public record UpdateBrandReq(string? Name, string? Code, string? LogoUrl, bool? IsActive);

public record CreateCategoryReq(string Name, string? Code, string? Description, string? ImageUrl, Guid? ParentId);
public record UpdateCategoryReq(string? Name, string? Code, string? Description, string? ImageUrl, Guid? ParentId, bool? IsActive);

public record CreateAttributeReq(string Name, string? Code);
public record UpdateAttributeReq(string? Name, string? Code, bool? IsActive);
public record AddAttributeValueReq(string Value, string? HexColor);
public record UpdateAttributeValueReq(string? Value, string? HexColor, bool? IsActive);

public record CreateUnitReq(string Name, string Symbol, Guid? BaseUnitId, decimal? ConversionFactor, string? ConversionOperator);
public record UpdateUnitReq(string? Name, string? Symbol, Guid? BaseUnitId, decimal? ConversionFactor, string? ConversionOperator, bool? IsActive);

public record UpdateStatusRequest(bool IsActive);
public record UpdateProductStatusRequest(string PublishStatus);

public record BulkProductReq(
    string Code, string SKU, string Name, string? Barcode, string? Description, string? ShortDescription,
    Guid? CategoryId, Guid? BrandId, Guid? UnitId,
    decimal PurchasePrice, decimal SalePrice, decimal StandardCost,
    int MinStock, int MaxStock, int ReorderPoint,
    string? PublishStatus, bool? ManageStock, bool? SoldIndividually,
    decimal? LowStockThreshold, decimal? Quantity);

public record CreateBulkProductsRequest(List<BulkProductReq> Products);

public record CreateProductVariantReq(
    string VariantName,
    string Sku,
    string? Barcode,
    decimal Price,
    decimal CostPrice,
    decimal CurrentStock
);

public record CreateProductEnhancedReq(
    string Code, string SKU, string Name, string? Barcode, string? Description, string? ShortDescription,
    Guid? CategoryId, Guid? BrandId, Guid? UnitId,
    decimal? PurchasePrice, decimal? SalePrice, decimal? StandardCost,
    int? MinStock, int? MaxStock, int? ReorderPoint,
    string? PublishStatus, bool? ManageStock, bool? SoldIndividually,
    decimal? LowStockThreshold, decimal? Quantity,
    string? ProductType,
    bool? IsSerialProduct,
    List<CreateProductVariantReq>? Variants);

public record UpdateProductEnhancedReq(
    string? Name, string? Code, string? SKU, string? Barcode, string? Description, string? ShortDescription,
    Guid? CategoryId, Guid? BrandId, Guid? UnitId,
    decimal? PurchasePrice, decimal? SalePrice, decimal? StandardCost,
    int? MinStock, int? MaxStock, int? ReorderPoint,
    string? PublishStatus, bool? ManageStock, bool? SoldIndividually,
    decimal? LowStockThreshold, decimal? Quantity, bool? IsActive,
    string? ProductType,
    bool? IsSerialProduct,
    List<CreateProductVariantReq>? Variants);

public record SaveProductExtrasReq(string? QrCode, string? SpecificationsJson, string? DocumentsJson);
public record SaveProductBundleReq(string? BundleCode, string Name, string? Description, decimal BundlePrice, decimal DiscountPercent, bool? IsActive, List<SaveBundleItemReq>? Items);
public record SaveBundleItemReq(Guid ProductId, decimal Quantity, decimal UnitPrice);
