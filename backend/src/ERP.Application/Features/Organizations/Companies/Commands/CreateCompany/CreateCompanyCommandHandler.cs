using ERP.Domain.Entities.Organization;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Organizations.Companies.Commands.CreateCompany;

public class CreateCompanyCommandHandler : IRequestHandler<CreateCompanyCommand, Result<Guid>>
{
    private readonly IUnitOfWork _uow;

    public CreateCompanyCommandHandler(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<Result<Guid>> Handle(CreateCompanyCommand request, CancellationToken cancellationToken)
    {
        var companyRepository = _uow.Repository<Company>();

        var exists = await companyRepository.ExistsAsync(
            c => c.TenantId == request.TenantId && c.Code == request.Code, 
            cancellationToken
        );

        if (exists)
        {
            return Result<Guid>.Failure($"Company with code '{request.Code}' already exists for this tenant.");
        }

        var company = new Company
        {
            TenantId = request.TenantId,
            Name = request.Name,
            TradeName = request.TradeName,
            Code = request.Code,
            TaxNumber = request.TaxNumber,
            BinVatNumber = request.BinVatNumber,
            RegistrationNumber = request.RegistrationNumber,
            TradeLicenseNo = request.TradeLicenseNo,
            Email = request.Email,
            Phone = request.Phone,
            Website = request.Website,
            AddressLine1 = request.AddressLine1,
            AddressLine2 = request.AddressLine2,
            City = request.City,
            Division = request.Division,
            PostalCode = request.PostalCode,
            Country = request.Country ?? "Bangladesh",
            LogoUrl = request.LogoUrl,
            DarkLogoUrl = request.DarkLogoUrl,
            SealUrl = request.SealUrl,
            SignatureUrl = request.SignatureUrl,
            CurrencyCode = request.CurrencyCode ?? "BDT"
        };

        await companyRepository.AddAsync(company, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);

        return Result<Guid>.Success(company.Id);
    }
}
