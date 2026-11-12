using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Auth.Commands.Login;

public record LoginCommand(
    Guid TenantId,
    string Email,
    string Password
) : IRequest<Result<AuthResponseDto>>;

public class AuthResponseDto
{
    public Guid UserId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
}

