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
            Code = request.Code,
            TaxNumber = request.TaxNumber,
            CurrencyCode = request.CurrencyCode ?? "BDT"
        };

        await companyRepository.AddAsync(company, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);

        return Result<Guid>.Success(company.Id);
    }
}

