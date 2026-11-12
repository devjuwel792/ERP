using System.Security.Claims;
using Microsoft.AspNetCore.Http;

namespace ERP.Infrastructure.Services;

public interface ICurrentUserService
{
    Guid? UserId { get; }
    Guid? TenantId { get; }
    Guid? CompanyId { get; }
    Guid? BranchId { get; }
    string? Email { get; }
    bool IsAuthenticated { get; }
    bool HasPermission(string permission);
}

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    private ClaimsPrincipal? User => _httpContextAccessor.HttpContext?.User;

    public Guid? UserId => Guid.TryParse(User?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    public Guid? TenantId => Guid.TryParse(User?.FindFirstValue("tenant_id"), out var id) ? id : null;

    public Guid? CompanyId => Guid.TryParse(User?.FindFirstValue("company_id"), out var id) ? id : null;

    public Guid? BranchId
    {
        get
        {
            var headerBranch = _httpContextAccessor.HttpContext?.Request.Headers["X-Branch-Id"].ToString();
            if (Guid.TryParse(headerBranch, out var bId)) return bId;
            return Guid.TryParse(User?.FindFirstValue("branch_id"), out var id) ? id : null;
        }
    }

    public string? Email => User?.FindFirstValue(ClaimTypes.Email);

    public bool IsAuthenticated => User?.Identity?.IsAuthenticated ?? false;

    public bool HasPermission(string permission)
    {
        if (!IsAuthenticated) return false;
        var permissions = User?.FindAll("permission").Select(c => c.Value);
        return permissions?.Contains(permission) == true || permissions?.Contains("All") == true;
    }
}

