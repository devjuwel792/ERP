using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Auth.Commands.Register;

public record RegisterUserCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid? BranchId,
    string Email,
    string Password,
    string FirstName,
    string LastName
) : IRequest<Result<Guid>>;

