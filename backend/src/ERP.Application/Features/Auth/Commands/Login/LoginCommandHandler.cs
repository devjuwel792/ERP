using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Identity;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Auth.Commands.Login;

public class LoginCommandHandler : IRequestHandler<LoginCommand, Result<AuthResponseDto>>
{
    private readonly IUnitOfWork _uow;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ITokenService _tokenService;

    public LoginCommandHandler(IUnitOfWork uow, IPasswordHasher passwordHasher, ITokenService tokenService)
    {
        _uow = uow;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
    }

    public async Task<Result<AuthResponseDto>> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var targetTenantId = request.TenantId == Guid.Empty 
            ? Guid.Parse("00000000-0000-0000-0000-000000000001") 
            : request.TenantId;

        var userRepo = _uow.Repository<ApplicationUser>();

        var users = await userRepo.FindAsync(u => u.TenantId == targetTenantId && u.Email == request.Email, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null || !_passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
        {
            return Result<AuthResponseDto>.Failure("Invalid credentials.");
        }

        if (!user.IsActive)
        {
            return Result<AuthResponseDto>.Failure("User account is inactive. Please contact your administrator.");
        }

        var accessToken = _tokenService.GenerateAccessToken(user, new[] { "Admin" }, new[] { "All" });
        var refreshToken = _tokenService.GenerateRefreshToken();

        user.AddRefreshToken(refreshToken, DateTimeOffset.UtcNow.AddDays(7));
        userRepo.Update(user);
        await _uow.SaveChangesAsync(cancellationToken);

        return Result<AuthResponseDto>.Success(new AuthResponseDto
        {
            UserId = user.Id,
            Email = user.Email,
            FirstName = user.FirstName,
            LastName = user.LastName,
            AccessToken = accessToken,
            RefreshToken = refreshToken
        });
    }
}

