using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using TableView3D.Models;
using TableView3D.Services;

namespace TableView3D.Controllers.Api;

[ApiController]
[Route("api/auth")]
public class AuthApiController : ControllerBase
{
    private readonly UserManager<IdentityUser> _users;
    private readonly SignInManager<IdentityUser> _signIn;
    private readonly IEmailService _email;
    private readonly IConfiguration _config;

    public AuthApiController(
        UserManager<IdentityUser> users,
        SignInManager<IdentityUser> signIn,
        IEmailService email,
        IConfiguration config)
    {
        _users = users;
        _signIn = signIn;
        _email = email;
        _config = config;
    }

    [HttpPost("register")]
    public async Task<ActionResult<UserDto>> Register(RegisterRequest request)
    {
        var user = new IdentityUser { UserName = request.Email, Email = request.Email };
        var result = await _users.CreateAsync(user, request.Password);

        if (!result.Succeeded)
            return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

        await _users.AddToRoleAsync(user, "Customer");
        await _signIn.SignInAsync(user, isPersistent: false);
        return await ToDto(user);
    }

    [HttpPost("login")]
    public async Task<ActionResult<UserDto>> Login(LoginRequest request)
    {
        var result = await _signIn.PasswordSignInAsync(
            request.Email, request.Password, request.RememberMe, lockoutOnFailure: true);

        if (!result.Succeeded)
            return Unauthorized(new
            {
                error = result.IsLockedOut
                    ? "Too many attempts. Try again in a few minutes."
                    : "Invalid email or password."
            });

        var user = await _users.FindByEmailAsync(request.Email);
        return await ToDto(user!);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await _signIn.SignOutAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await _users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        return await ToDto(user);
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var user = await _users.FindByEmailAsync(request.Email);
        if (user is not null)
        {
            var token = await _users.GeneratePasswordResetTokenAsync(user);
            var link = $"{_config["ClientUrl"]}/reset-password"
                     + $"?email={Uri.EscapeDataString(request.Email)}&token={Uri.EscapeDataString(token)}";

            await _email.SendAsync(
                request.Email,
                "Reset your TableView 3D password",
                $"<p>Click to reset your password: <a href=\"{link}\">{link}</a></p>");
        }

        return Ok(new { message = "If that email is registered, a reset link has been sent." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var user = await _users.FindByEmailAsync(request.Email);
        if (user is null)
            return BadRequest(new { error = "Invalid or expired reset link." });

        var result = await _users.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
            return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

        return Ok(new { message = "Password updated. You can now log in." });
    }

    private async Task<UserDto> ToDto(IdentityUser user)
        => new(user.Email!, (await _users.GetRolesAsync(user)).ToArray());
}
