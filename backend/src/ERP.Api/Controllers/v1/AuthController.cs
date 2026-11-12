using ERP.Application.Features.Auth;
using ERP.Application.Features.Auth.Commands.Login;
using ERP.Application.Features.Auth.Commands.Register;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Route("api/v1/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ISender _sender;

    public AuthController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost("register")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> Register([FromBody] RegisterUserCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "User registered successfully."));
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return Unauthorized(ApiResponse<AuthResponseDto>.Fail(result.Error!));

        return Ok(ApiResponse<AuthResponseDto>.Ok(result.Value, "Login successful."));
    }

    [HttpPost("login/email")]
    [AllowAnonymous]
    public async Task<IActionResult> LoginEmail([FromBody] LoginCommand command, CancellationToken cancellationToken)
    {
        return await Login(command, cancellationToken);
    }

    [HttpPost("login/phone/otp-request")]
    [AllowAnonymous]
    public async Task<IActionResult> RequestPhoneOtp([FromBody] RequestPhoneOtpRequest request, CancellationToken cancellationToken)
    {
        var targetTenantId = request.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new RequestPhoneOtpCommand(targetTenantId, request.PhoneNumber), cancellationToken);
        return Ok(ApiResponse<string>.Ok(result.Value));
    }

    [HttpPost("login/phone/otp-verify")]
    [AllowAnonymous]
    public async Task<IActionResult> VerifyPhoneOtp([FromBody] VerifyPhoneOtpRequest request, CancellationToken cancellationToken)
    {
        var targetTenantId = request.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new VerifyPhoneOtpCommand(targetTenantId, request.PhoneNumber, request.OtpCode), cancellationToken);
        if (result.IsFailure)
            return Unauthorized(ApiResponse<AuthResponseDto>.Fail(result.Error!));

        return Ok(ApiResponse<AuthResponseDto>.Ok(result.Value, "OTP verified successfully."));
    }

    [HttpPost("2fa/verify")]
    [Authorize]
    public async Task<IActionResult> Verify2Fa([FromBody] Verify2FaRequest request, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(new Verify2FaCommand(request.UserId, request.Code), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Two-Factor authentication approved."));
    }

    [HttpPost("password/forgot")]
    [AllowAnonymous]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        var targetTenantId = request.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new ForgotPasswordCommand(targetTenantId, request.Email), cancellationToken);
        return Ok(ApiResponse<string>.Ok(result.Value));
    }

    [HttpPost("password/reset")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        var targetTenantId = request.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new ResetPasswordCommand(targetTenantId, request.Email, request.Token, request.NewPassword), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Password reset successfully. Please login with your new password."));
    }

    [HttpPost("token/refresh")]
    [AllowAnonymous]
    public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequest request, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(new RefreshTokenCommand(request.RefreshToken), cancellationToken);
        if (result.IsFailure)
            return Unauthorized(ApiResponse<AuthResponseDto>.Fail(result.Error!));

        return Ok(ApiResponse<AuthResponseDto>.Ok(result.Value));
    }

    [HttpPost("switch-company")]
    [Authorize]
    public async Task<IActionResult> SwitchCompany([FromBody] SwitchCompanyRequest request, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(new SwitchCompanyCommand(request.UserId, request.CompanyId), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<string>.Fail(result.Error!));

        return Ok(ApiResponse<string>.Ok(result.Value, "Switched active corporate tenant."));
    }

    [HttpPost("switch-branch")]
    [Authorize]
    public async Task<IActionResult> SwitchBranch([FromBody] SwitchBranchRequest request, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(new SwitchBranchCommand(request.UserId, request.BranchId), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<string>.Fail(result.Error!));

        return Ok(ApiResponse<string>.Ok(result.Value, "Switched active operating branch."));
    }
}

public record RequestPhoneOtpRequest(Guid? TenantId, string PhoneNumber);
public record VerifyPhoneOtpRequest(Guid? TenantId, string PhoneNumber, string OtpCode);
public record Verify2FaRequest(Guid UserId, string Code);
public record ForgotPasswordRequest(Guid? TenantId, string Email);
public record ResetPasswordRequest(Guid? TenantId, string Email, string Token, string NewPassword);
public record RefreshTokenRequest(string RefreshToken);
public record SwitchCompanyRequest(Guid UserId, Guid CompanyId);
public record SwitchBranchRequest(Guid UserId, Guid BranchId);
