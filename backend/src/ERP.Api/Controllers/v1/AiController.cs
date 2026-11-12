using ERP.Application.Features.Ai;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class AiController : ControllerBase
{
    private readonly ISender _sender;

    public AiController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost("ask")]
    public async Task<IActionResult> AskAssistant([FromBody] AskAiAssistantCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<AiAssistantResponseDto>.Fail(result.Error!));
        }

        return Ok(ApiResponse<AiAssistantResponseDto>.Ok(result.Value));
    }
}

