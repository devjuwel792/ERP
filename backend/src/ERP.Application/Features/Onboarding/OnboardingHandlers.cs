using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Onboarding;

public record OnboardingStatusDto
{
    public bool IsCompleted { get; init; }
    public int CurrentStep { get; init; }
    public string StepName { get; init; } = string.Empty;
    public string CompanyName { get; init; } = string.Empty;
}

public record GetOnboardingStatusQuery(Guid TenantId) : IRequest<Result<OnboardingStatusDto>>;

public record FinalizeOnboardingCommand(Guid TenantId) : IRequest<Result<bool>>;

public class OnboardingHandlers :
    IRequestHandler<GetOnboardingStatusQuery, Result<OnboardingStatusDto>>,
    IRequestHandler<FinalizeOnboardingCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;

    public OnboardingHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<OnboardingStatusDto>> Handle(GetOnboardingStatusQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Name"" FROM ""companies""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            LIMIT 1";

        var companyName = await conn.QueryFirstOrDefaultAsync<string>(sql, new { request.TenantId });
        var status = new OnboardingStatusDto
        {
            IsCompleted = !string.IsNullOrEmpty(companyName),
            CurrentStep = string.IsNullOrEmpty(companyName) ? 1 : 19,
            StepName = string.IsNullOrEmpty(companyName) ? "Company Registration" : "Setup Complete",
            CompanyName = companyName ?? "Enterprise Workspace"
        };

        return Result<OnboardingStatusDto>.Success(status);
    }

    public async Task<Result<bool>> Handle(FinalizeOnboardingCommand request, CancellationToken cancellationToken)
    {
        return await Task.FromResult(Result<bool>.Success(true));
    }
}

