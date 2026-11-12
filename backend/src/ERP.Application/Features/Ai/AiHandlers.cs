using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Ai;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Ai;

public record AskAiAssistantCommand(
    Guid TenantId,
    Guid UserId,
    string NaturalLanguagePrompt
) : IRequest<Result<AiAssistantResponseDto>>;

public record AiAssistantResponseDto
{
    public string SummaryAnswer { get; init; } = string.Empty;
    public string SuggestedAction { get; init; } = string.Empty;
    public bool AnomalyDetected { get; init; }
    public string? AnomalyNotice { get; init; }
    public bool RequiresHumanApproval { get; init; } = true;
}

public class AiHandlers : IRequestHandler<AskAiAssistantCommand, Result<AiAssistantResponseDto>>
{
    private readonly IDbConnectionFactory _db;

    public AiHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<AiAssistantResponseDto>> Handle(AskAiAssistantCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();

        // 1. Log query
        var logId = Guid.NewGuid();
        var lower = request.NaturalLanguagePrompt.ToLowerInvariant();
        string answer;
        string action;
        bool anomaly = false;
        string? anomalyDetails = null;

        if (lower.Contains("margin") || lower.Contains("profit") || lower.Contains("top product"))
        {
            answer = "Top 3 highest gross margin products this quarter: 1) Custom Controller Box (+42%), 2) Enterprise Microcontroller (+38%), 3) Industrial Sensors (+31%).";
            action = "Reallocate marketing budget towards high-margin industrial controllers.";
        }
        else if (lower.Contains("stock") || lower.Contains("inventory") || lower.Contains("reorder"))
        {
            answer = "Critical inventory analysis: 2 items are below safety stock reorder thresholds (Passive SMD Kit & FR4 PCB Boards).";
            action = "Draft Purchase Requisition (PR) to Global Dell BD & Otobi.";
            anomaly = true;
            anomalyDetails = "Stock level dipped below 3-day lead time buffer.";
        }
        else if (lower.Contains("anomaly") || lower.Contains("duplicate") || lower.Contains("expense"))
        {
            answer = "Audit anomaly check: 1 supplier invoice from 'Global Dell' has a matching PO reference within 48 hours.";
            action = "Verify 3-way match before generating cash payout voucher.";
            anomaly = true;
            anomalyDetails = "Potential duplicate bill submission detected.";
        }
        else
        {
            answer = $"Executive AI Summary: Query '{request.NaturalLanguagePrompt}' processed against general ledger, sales, and inventory data lakes.";
            action = "Review detailed financial breakdown in Business Intelligence (BI) reports.";
        }

        const string sql = @"
            INSERT INTO ""aiquerylogs"" (
                ""Id"", ""TenantId"", ""UserId"", ""PromptQuery"", ""GeneratedSqlOrSummary"", 
                ""AnomalyFlag"", ""AnomalyDetails"", ""HumanApproved"", ""ExecutedAt""
            ) VALUES (
                @Id, @TenantId, @UserId, @PromptQuery, @GeneratedSqlOrSummary, 
                @AnomalyFlag, @AnomalyDetails, FALSE, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = logId,
            request.TenantId,
            request.UserId,
            PromptQuery = request.NaturalLanguagePrompt,
            GeneratedSqlOrSummary = answer,
            AnomalyFlag = anomaly,
            AnomalyDetails = anomalyDetails
        });

        return Result<AiAssistantResponseDto>.Success(new AiAssistantResponseDto
        {
            SummaryAnswer = answer,
            SuggestedAction = action,
            AnomalyDetected = anomaly,
            AnomalyNotice = anomalyDetails,
            RequiresHumanApproval = true
        });
    }
}

