using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.System;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.SystemModules;

public record SystemModuleDto
{
    public Guid Id { get; init; }
    public string ModuleKey { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public bool IsRequired { get; init; }
    public bool IsInstalled { get; init; }
    public bool IsEnabled { get; init; }
    public string Version { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    public string? Icon { get; init; }
    public string? Description { get; init; }
    public DateTime InstalledAt { get; init; }
}

public record GetModulesQuery(Guid TenantId) : IRequest<Result<IReadOnlyList<SystemModuleDto>>>;

public class GetModulesQueryHandler : IRequestHandler<GetModulesQuery, Result<IReadOnlyList<SystemModuleDto>>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetModulesQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IReadOnlyList<SystemModuleDto>>> Handle(GetModulesQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""ModuleKey"", ""Name"", ""Category"", ""IsRequired"", ""IsInstalled"", ""IsEnabled"", ""Version"", ""Author"", ""Icon"", ""Description"", ""InstalledAt""
            FROM ""systemmodules""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""Category"" ASC, ""IsRequired"" DESC, ""Name"" ASC;";

        var list = await connection.QueryAsync<SystemModuleDto>(sql, new { request.TenantId });
        return Result<IReadOnlyList<SystemModuleDto>>.Success(list.ToList());
    }
}

public record ToggleModuleCommand(Guid TenantId, string ModuleKey, bool Enable) : IRequest<Result<bool>>;

public class ToggleModuleCommandHandler : IRequestHandler<ToggleModuleCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public ToggleModuleCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(ToggleModuleCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();

        // 1. Verify module is not required
        var checkSql = @"SELECT ""IsRequired"", ""Name"" FROM ""systemmodules"" WHERE ""TenantId"" = @TenantId AND ""ModuleKey"" = @ModuleKey;";
        var module = await connection.QueryFirstOrDefaultAsync<dynamic>(checkSql, new { request.TenantId, request.ModuleKey });

        if (module == null)
        {
            return Result<bool>.Failure($"Module with key '{request.ModuleKey}' was not found.");
        }

        if ((bool)module.isrequired && !request.Enable)
        {
            return Result<bool>.Failure($"Module '{module.name}' is a Required Core Module and cannot be disabled.");
        }

        var updateSql = @"UPDATE ""systemmodules"" SET ""IsEnabled"" = @Enable WHERE ""TenantId"" = @TenantId AND ""ModuleKey"" = @ModuleKey;";
        await connection.ExecuteAsync(updateSql, new { request.Enable, request.TenantId, request.ModuleKey });

        return Result<bool>.Success(true);
    }
}

public record UploadAddonPackageCommand(
    Guid TenantId,
    string ModuleKey,
    string Name,
    string Category,
    string Version,
    string Author,
    string? Description,
    string? Icon
) : IRequest<Result<Guid>>;

public class UploadAddonPackageCommandHandler : IRequestHandler<UploadAddonPackageCommand, Result<Guid>>
{
    private readonly IUnitOfWork _unitOfWork;

    public UploadAddonPackageCommandHandler(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<Guid>> Handle(UploadAddonPackageCommand request, CancellationToken cancellationToken)
    {
        var isFeature = string.Equals(request.Category, "Feature", StringComparison.OrdinalIgnoreCase);
        var normalizedCategory = isFeature ? "Feature" : "Addon";
        var prefix = isFeature ? "Module." : "Addon.";
        var key = request.ModuleKey.StartsWith(prefix) ? request.ModuleKey : prefix + request.ModuleKey.TrimStart('.', ' ');

        var module = new SystemModule
        {
            TenantId = request.TenantId,
            ModuleKey = key,
            Name = request.Name,
            Category = normalizedCategory,
            IsRequired = false,
            IsInstalled = true,
            IsEnabled = true,
            Version = request.Version,
            Author = request.Author,
            Description = request.Description,
            Icon = request.Icon ?? (isFeature ? "box" : "puzzle-piece"),
            InstalledAt = DateTime.UtcNow
        };

        var repo = _unitOfWork.Repository<SystemModule>();
        await repo.AddAsync(module, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<Guid>.Success(module.Id);
    }
}

