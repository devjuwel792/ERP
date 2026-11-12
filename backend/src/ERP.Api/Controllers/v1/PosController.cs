using ERP.Application.Features.Pos;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class PosController : ControllerBase
{
    private readonly ISender _sender;

    public PosController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost("checkout")]
    [Authorize(Roles = "Admin,SuperAdmin,Cashier")]
    public async Task<IActionResult> Checkout([FromBody] CreatePosSaleCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "POS receipt generated successfully."));
    }
}

