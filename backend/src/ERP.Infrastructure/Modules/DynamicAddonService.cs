using System.IO.Compression;
using System.Text.Json;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.System;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using Microsoft.Extensions.Logging;

namespace ERP.Infrastructure.Modules;

public interface IDynamicAddonService
{
    Task<Result<AddonManifestDto>> ValidateAndInspectPackageAsync(Stream zipStream, CancellationToken cancellationToken = default);
    Task<Result<Guid>> InstallAddonPackageAsync(Guid tenantId, Stream zipStream, CancellationToken cancellationToken = default);
}

public record AddonManifestDto
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Version { get; init; } = "1.0.0";
    public string Author { get; init; } = string.Empty;
    public string Category { get; init; } = "Addon";
    public string? Description { get; init; }
    public string? IsolatedSchema { get; init; }
    public string? EntryAssembly { get; init; }
    public string? FrontendEntry { get; init; }
    public List<AddonPermissionDto> Permissions { get; init; } = new();
    public List<AddonRouteDto> Routes { get; init; } = new();
}

public record AddonPermissionDto(string Code, string Name, string Category);
public record AddonRouteDto(string Path, string Component, string Title);

public class DynamicAddonService : IDynamicAddonService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<DynamicAddonService> _logger;

    public DynamicAddonService(
        IUnitOfWork unitOfWork,
        IDbConnectionFactory connectionFactory,
        ILogger<DynamicAddonService> logger)
    {
        _unitOfWork = unitOfWork;
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task<Result<AddonManifestDto>> ValidateAndInspectPackageAsync(Stream zipStream, CancellationToken cancellationToken = default)
    {
        try
        {
            using var archive = new ZipArchive(zipStream, ZipArchiveMode.Read, leaveOpen: true);
            var manifestEntry = archive.GetEntry("addon.manifest.json") ?? archive.GetEntry("module.manifest.json");

            if (manifestEntry == null)
            {
                return Result<AddonManifestDto>.Failure("Package archive is missing the mandatory 'addon.manifest.json' definition file.");
            }

            using var reader = new StreamReader(manifestEntry.Open());
            var manifestJson = await reader.ReadToEndAsync(cancellationToken);
            var manifest = JsonSerializer.Deserialize<AddonManifestDto>(manifestJson, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (manifest == null || string.IsNullOrWhiteSpace(manifest.Id) || string.IsNullOrWhiteSpace(manifest.Name))
            {
                return Result<AddonManifestDto>.Failure("The addon.manifest.json is malformed or missing required 'id' / 'name' fields.");
            }

            // Security guard: protect required core modules
            var lockedKeys = new[] { "Core.Organization", "Core.Security", "Core.Finance", "Core.MasterData" };
            if (lockedKeys.Any(k => string.Equals(k, manifest.Id, StringComparison.OrdinalIgnoreCase)))
            {
                return Result<AddonManifestDto>.Failure($"Forbidden: Cannot overwrite system-critical core module '{manifest.Id}'.");
            }

            return Result<AddonManifestDto>.Success(manifest);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to inspect addon package.");
            return Result<AddonManifestDto>.Failure($"Package inspection error: {ex.Message}");
        }
    }

    public async Task<Result<Guid>> InstallAddonPackageAsync(Guid tenantId, Stream zipStream, CancellationToken cancellationToken = default)
    {
        var inspectResult = await ValidateAndInspectPackageAsync(zipStream, cancellationToken);
        if (inspectResult.IsFailure)
        {
            return Result<Guid>.Failure(inspectResult.Error!);
        }

        var manifest = inspectResult.Value!;
        var key = manifest.Id.StartsWith("Addon.") || manifest.Id.StartsWith("Module.") ? manifest.Id : $"Addon.{manifest.Id}";

        var module = new SystemModule
        {
            TenantId = tenantId,
            ModuleKey = key,
            Name = manifest.Name,
            Category = manifest.Category,
            IsRequired = false,
            IsInstalled = true,
            IsEnabled = true,
            Version = manifest.Version,
            Author = manifest.Author,
            Description = manifest.Description,
            Icon = "puzzle-piece",
            InstalledAt = DateTime.UtcNow
        };

        var repo = _unitOfWork.Repository<SystemModule>();
        await repo.AddAsync(module, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Installed dynamic addon {ModuleKey} for tenant {TenantId}", key, tenantId);
        return Result<Guid>.Success(module.Id);
    }
}

