using FluentValidation;

namespace ERP.Application.Features.Organizations.Companies.Commands.CreateCompany;

public class CreateCompanyCommandValidator : AbstractValidator<CreateCompanyCommand>
{
    public CreateCompanyCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty().WithMessage("TenantId is required.");
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200).WithMessage("Company name is required and cannot exceed 200 characters.");
        RuleFor(x => x.Code).NotEmpty().MaximumLength(50).WithMessage("Company code is required and cannot exceed 50 characters.");
    }
}

