using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Organizations.Companies.Commands.CreateCompany;

public record CreateCompanyCommand(
    Guid TenantId,
    string Name,
    string Code,
    string? TaxNumber,
    string? CurrencyCode
) : IRequest<Result<Guid>>;

