using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Organizations.Companies.Commands.CreateCompany;

public record CreateCompanyCommand(
    Guid TenantId,
    string Name,
    string Code,
    string? TradeName = null,
    string? TaxNumber = null,
    string? BinVatNumber = null,
    string? RegistrationNumber = null,
    string? TradeLicenseNo = null,
    string? Email = null,
    string? Phone = null,
    string? Website = null,
    string? AddressLine1 = null,
    string? AddressLine2 = null,
    string? City = null,
    string? Division = null,
    string? PostalCode = null,
    string? Country = "Bangladesh",
    string? LogoUrl = null,
    string? DarkLogoUrl = null,
    string? SealUrl = null,
    string? SignatureUrl = null,
    string? CurrencyCode = "BDT"
) : IRequest<Result<Guid>>;
