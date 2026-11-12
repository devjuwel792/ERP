using ERP.Domain.Entities.Audit;
using ERP.Domain.Interfaces;

namespace ERP.Infrastructure.Services;

public class AuditService
{
    private readonly IUnitOfWork _uow;

    public AuditService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task LogAsync(
        Guid tenantId,
        Guid userId,
        string userEmail,
        string entityName,
        string action,
        string? entityId,
        string? oldValues = null,
        string? newValues = null,
        string? ipAddress = null,
        CancellationToken cancellationToken = default
    )
    {
        var log = new AuditLog
        {
            TenantId = tenantId,
            UserId = userId,
            UserEmail = userEmail,
            EntityName = entityName,
            Action = action,
            EntityId = entityId,
            OldValues = oldValues,
            NewValues = newValues,
            IpAddress = ipAddress,
            Timestamp = DateTimeOffset.UtcNow
        };

        await _uow.Repository<AuditLog>().AddAsync(log, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);
    }
}

