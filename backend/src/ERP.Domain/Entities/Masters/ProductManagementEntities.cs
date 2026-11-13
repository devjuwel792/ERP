using ERP.Domain.Common;

namespace ERP.Domain.Entities.Masters;

/// <summary>Product Brand entity</summary>
public class ProductBrand : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public string? Slug { get; set; }
    public string? LogoUrl { get; set; }
    public bool IsActive { get; set; } = true;
}

/// <summary>Product Attribute entity</summary>
public class ProductAttribute : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public bool IsActive { get; set; } = true;
}

/// <summary>Product Attribute Value entity</summary>
public class ProductAttributeValue : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid AttributeId { get; set; }
    public string Value { get; set; } = string.Empty;
    public string? HexColor { get; set; }
    public bool IsActive { get; set; } = true;
}

/// <summary>Unit of Measure entity with conversion support</summary>
public class Unit : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string Symbol { get; set; } = string.Empty;
    public Guid? BaseUnitId { get; set; }
    public decimal ConversionFactor { get; set; } = 1.0m;
    public string ConversionOperator { get; set; } = "*";
    public bool IsActive { get; set; } = true;
}
