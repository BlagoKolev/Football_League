using Microsoft.AspNetCore.Mvc;

namespace FootballLeague.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class HomeController : ControllerBase
    {
        // Returns the main sections the SPA can navigate to.
        [HttpGet("sections")]
        public IActionResult GetSections()
        {
            var sections = new[]
            {
                new { name = "Home", route = "/" },
                new { name = "Leagues", route = "/leagues" },
                new { name = "Teams", route = "/teams" },
                new { name = "Games", route = "/games" },
                new { name = "Statistics", route = "/statistics" }
            };

            return Ok(sections);
        }
    }
}