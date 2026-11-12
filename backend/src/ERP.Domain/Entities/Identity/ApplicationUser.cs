using ERP.Domain.Common;

namespace ERP.Domain.Entities.Identity;

public class ApplicationUser : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? PhoneNumber { get; set; }
    public bool IsActive { get; set; } = true;

    private readonly List<UserRefreshToken> _refreshTokens = new();
    public IReadOnlyCollection<UserRefreshToken> RefreshTokens => _refreshTokens.AsReadOnly();

    public void AddRefreshToken(string token, DateTimeOffset expiresAt)
    {
        _refreshTokens.Add(new UserRefreshToken
        {
            UserId = Id,
            Token = token,
            ExpiresAt = expiresAt
        });
    }

    public void RevokeRefreshToken(string token)
    {
        var existing = _refreshTokens.FirstOrDefault(t => t.Token == token);
        if (existing != null)
        {
            existing.IsRevoked = true;
            existing.RevokedAt = DateTimeOffset.UtcNow;
        }
    }
}

public class UserRefreshToken : BaseEntity
{
    public Guid UserId { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
    public bool IsRevoked { get; set; } = false;
    public DateTimeOffset? RevokedAt { get; set; }
    public bool IsActive => !IsRevoked && DateTimeOffset.UtcNow < ExpiresAt;
}

