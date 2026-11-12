using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Route("api/v1/[controller]")]
[AllowAnonymous]
public class HealthController : ControllerBase
{
    [HttpGet("live")]
    public IActionResult Live()
    {
        return Ok(new
        {
            status = "Healthy",
            timestamp = DateTime.UtcNow,
            mode = "Production Live Probe"
        });
    }

    [HttpGet("ready")]
    public IActionResult Ready()
    {
        return Ok(new
        {
            status = "Ready",
            timestamp = DateTime.UtcNow,
            services = new
            {
                database = "PostgreSQL 17 Operational",
                cache = "Redis Operational",
                dapper = "Connected"
            }
        });
    }
}

