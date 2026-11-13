using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Auth.Commands.Login;

public record LoginCommand(
    Guid? TenantId,
    string? Email,
    string? Password,
    string? EmailOrUsername = null,
    string? Username = null
) : IRequest<Result<AuthResponseDto>>
{
    public string EffectiveIdentifier =>
        !string.IsNullOrWhiteSpace(Email) ? Email :
        !string.IsNullOrWhiteSpace(EmailOrUsername) ? EmailOrUsername :
        !string.IsNullOrWhiteSpace(Username) ? Username : string.Empty;
}

public class AuthResponseDto
{
    public Guid UserId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
}

