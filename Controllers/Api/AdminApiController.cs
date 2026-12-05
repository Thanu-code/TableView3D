using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TableView3D.Data;
using TableView3D.Models;

namespace TableView3D.Controllers.Api;

[ApiController]
[Authorize(Roles = "Admin,Owner")]
[Route("api/admin")]
public class AdminApiController : ControllerBase
{
    private static readonly string[] Locations = { "Window", "Indoor", "Patio" };
    private readonly ApplicationDbContext _db;
    private readonly UserManager<IdentityUser> _users;

    public AdminApiController(ApplicationDbContext db, UserManager<IdentityUser> users)
    {
        _db = db;
        _users = users;
    }

    private string? CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier);

    private IQueryable<Restaurant> Managed() =>
        User.IsInRole("Admin")
            ? _db.Restaurants
            : _db.Restaurants.Where(restaurant => restaurant.OwnerId == CurrentUserId);

    private Task<bool> CanManage(int restaurantId) =>
        Managed().AnyAsync(restaurant => restaurant.Id == restaurantId);

    private async Task<string?> ApplyAdminFields(Restaurant restaurant, RestaurantRequest request)
    {
        if (!User.IsInRole("Admin")) return null;

        restaurant.ModelUrl = string.IsNullOrWhiteSpace(request.ModelUrl)
            ? null
            : request.ModelUrl.Trim();

        if (!string.IsNullOrWhiteSpace(request.OwnerEmail))
        {
            var owner = await _users.FindByEmailAsync(request.OwnerEmail.Trim());
            if (owner is null)
                return $"No account found for {request.OwnerEmail}. They need to register first.";

            if (!await _users.IsInRoleAsync(owner, "Owner"))
            {
                var roleResult = await _users.AddToRoleAsync(owner, "Owner");
                if (!roleResult.Succeeded)
                    return string.Join(" ", roleResult.Errors.Select(error => error.Description));
            }

            restaurant.OwnerId = owner.Id;
        }

        return null;
    }

    [HttpGet("restaurants")]
    public async Task<ActionResult<List<RestaurantDto>>> MyRestaurants()
    {
        return await Managed()
            .OrderBy(restaurant => restaurant.Name)
            .Select(RestaurantsApiController.Projection)
            .ToListAsync();
    }

    [HttpPost("restaurants")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RestaurantDto>> CreateRestaurant(RestaurantRequest request)
    {
        if (request.OpensAt >= request.ClosesAt)
            return BadRequest(new { error = "Opening time must be before closing time." });

        var restaurant = new Restaurant
        {
            Name = request.Name.Trim(),
            Cuisine = request.Cuisine.Trim(),
            City = request.City.Trim(),
            Address = request.Address.Trim(),
            Description = request.Description.Trim(),
            ImageUrl = request.ImageUrl,
            OpensAt = request.OpensAt,
            ClosesAt = request.ClosesAt,
            IsActive = request.IsActive
        };

        var problem = await ApplyAdminFields(restaurant, request);
        if (problem is not null) return BadRequest(new { error = problem });

        _db.Restaurants.Add(restaurant);
        await _db.SaveChangesAsync();

        var result = await _db.Restaurants
            .Where(item => item.Id == restaurant.Id)
            .Select(RestaurantsApiController.Projection)
            .FirstAsync();

        return result;
    }

    [HttpPut("restaurants/{id:int}")]
    public async Task<ActionResult<RestaurantDto>> UpdateRestaurant(int id, RestaurantRequest request)
    {
        var restaurant = await Managed().FirstOrDefaultAsync(item => item.Id == id);
        if (restaurant is null) return NotFound();

        if (request.OpensAt >= request.ClosesAt)
            return BadRequest(new { error = "Opening time must be before closing time." });

        restaurant.Name = request.Name.Trim();
        restaurant.Cuisine = request.Cuisine.Trim();
        restaurant.City = request.City.Trim();
        restaurant.Address = request.Address.Trim();
        restaurant.Description = request.Description.Trim();
        restaurant.ImageUrl = request.ImageUrl;
        restaurant.OpensAt = request.OpensAt;
        restaurant.ClosesAt = request.ClosesAt;
        restaurant.IsActive = request.IsActive;

        var problem = await ApplyAdminFields(restaurant, request);
        if (problem is not null) return BadRequest(new { error = problem });

        await _db.SaveChangesAsync();

        return await _db.Restaurants
            .Where(item => item.Id == id)
            .Select(RestaurantsApiController.Projection)
            .FirstAsync();
    }

    [HttpGet("reservations")]
    public async Task<ActionResult<List<AdminReservationDto>>> Reservations(
        [FromQuery] int restaurantId,
        [FromQuery] DateOnly date)
    {
        if (!await CanManage(restaurantId)) return NotFound();

        var list = await _db.Reservations
            .Include(reservation => reservation.RestaurantTable)
            .ThenInclude(table => table!.Restaurant)
            .Where(reservation =>
                reservation.RestaurantTable!.RestaurantId == restaurantId
                && reservation.Date == date)
            .OrderBy(reservation => reservation.StartTime)
            .ThenBy(reservation => reservation.RestaurantTable!.Number)
            .ToListAsync();

        var now = DateTime.Now;

        return list.Select(reservation =>
        {
            var isFuture = reservation.Date.ToDateTime(reservation.StartTime) >= now;
            var status = reservation.Status == "Cancelled"
                ? "Cancelled"
                : (isFuture ? "Confirmed" : "Completed");
            var canCancel = reservation.Status == "Confirmed" && isFuture;

            return new AdminReservationDto(
                reservation.Id,
                reservation.ReferenceCode,
                reservation.RestaurantTable!.RestaurantId,
                reservation.RestaurantTable.Restaurant!.Name,
                reservation.RestaurantTable!.Number,
                reservation.RestaurantTable.Location,
                reservation.Date,
                reservation.StartTime,
                reservation.EndTime,
                reservation.PartySize,
                reservation.GuestName,
                reservation.GuestPhone,
                reservation.SpecialRequests,
                status,
                canCancel);
        }).ToList();
    }

    [HttpGet("tables")]
    public async Task<ActionResult<List<AdminTableDto>>> Tables([FromQuery] int restaurantId)
    {
        if (!await CanManage(restaurantId)) return NotFound();

        return await _db.RestaurantTables
            .Where(table => table.RestaurantId == restaurantId)
            .OrderBy(table => table.Number)
            .Select(table => new AdminTableDto(
                table.Id,
                table.Number,
                table.Seats,
                table.Location,
                table.IsActive))
            .ToListAsync();
    }

    [HttpPost("tables")]
    public async Task<ActionResult<AdminTableDto>> CreateTable(
        [FromQuery] int restaurantId,
        TableRequest request)
    {
        if (!await CanManage(restaurantId)) return NotFound();

        if (!Locations.Contains(request.Location))
            return BadRequest(new { error = "Location must be Window, Indoor or Patio." });

        if (await _db.RestaurantTables.AnyAsync(table =>
                table.RestaurantId == restaurantId && table.Number == request.Number))
            return Conflict(new { error = $"Table {request.Number} already exists." });

        var table = new RestaurantTable
        {
            RestaurantId = restaurantId,
            Number = request.Number,
            Seats = request.Seats,
            Location = request.Location,
            IsActive = request.IsActive
        };

        _db.RestaurantTables.Add(table);
        await _db.SaveChangesAsync();

        return new AdminTableDto(table.Id, table.Number, table.Seats, table.Location, table.IsActive);
    }

    [HttpPut("tables/{id:int}")]
    public async Task<ActionResult<AdminTableDto>> UpdateTable(int id, TableRequest request)
    {
        var table = await _db.RestaurantTables.FindAsync(id);
        if (table is null || !await CanManage(table.RestaurantId)) return NotFound();

        if (!Locations.Contains(request.Location))
            return BadRequest(new { error = "Location must be Window, Indoor or Patio." });

        if (await _db.RestaurantTables.AnyAsync(item =>
                item.RestaurantId == table.RestaurantId && item.Number == request.Number && item.Id != id))
            return Conflict(new { error = $"Table {request.Number} already exists." });

        if (table.IsActive && !request.IsActive)
        {
            var today = DateOnly.FromDateTime(DateTime.Today);
            var hasUpcoming = await _db.Reservations.AnyAsync(reservation =>
                reservation.RestaurantTableId == id
                && reservation.Status == "Confirmed"
                && reservation.Date >= today);

            if (hasUpcoming)
                return Conflict(new { error = "This table has upcoming reservations. Cancel them first." });
        }

        table.Number = request.Number;
        table.Seats = request.Seats;
        table.Location = request.Location;
        table.IsActive = request.IsActive;
        await _db.SaveChangesAsync();

        return new AdminTableDto(table.Id, table.Number, table.Seats, table.Location, table.IsActive);
    }
}
