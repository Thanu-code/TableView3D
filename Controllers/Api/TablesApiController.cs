using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TableView3D.Data;
using TableView3D.Models;

namespace TableView3D.Controllers.Api;

[ApiController]
[Route("api/tables")]
public class TablesApiController : ControllerBase
{
    private const int DurationHours = 2;
    private readonly ApplicationDbContext _db;

    public TablesApiController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<List<TableDto>>> GetAll([FromQuery] int restaurantId)
    {
        if (!await _db.Restaurants.AnyAsync(restaurant => restaurant.Id == restaurantId && restaurant.IsActive))
            return NotFound(new { error = "Restaurant not found." });

        return await _db.RestaurantTables
            .Where(table => table.RestaurantId == restaurantId && table.IsActive)
            .OrderBy(table => table.Number)
            .Select(table => new TableDto(table.Id, table.Number, table.Seats, table.Location))
            .ToListAsync();
    }

    [HttpGet("availability")]
    public async Task<ActionResult<List<TableAvailabilityDto>>> Availability(
        [FromQuery] int restaurantId,
        [FromQuery] DateOnly date,
        [FromQuery] TimeOnly time,
        [FromQuery] int partySize = 2)
    {
        if (partySize < 1 || partySize > 20)
            return BadRequest("Party size must be between 1 and 20.");

        if (!await _db.Restaurants.AnyAsync(restaurant => restaurant.Id == restaurantId && restaurant.IsActive))
            return NotFound(new { error = "Restaurant not found." });

        var end = time.AddHours(DurationHours);

        var tables = await _db.RestaurantTables
            .Where(table => table.RestaurantId == restaurantId && table.IsActive)
            .OrderBy(table => table.Number)
            .ToListAsync();

        var bookedIds = await _db.Reservations
            .Where(reservation => reservation.RestaurantTable!.RestaurantId == restaurantId
                     && reservation.Date == date
                     && reservation.Status == "Confirmed"
                     && reservation.StartTime < end
                     && reservation.EndTime > time)
            .Select(reservation => reservation.RestaurantTableId)
            .ToListAsync();

        return tables.Select(table =>
        {
            var booked = bookedIds.Contains(table.Id);
            var fits = table.Seats >= partySize;
            return new TableAvailabilityDto(
                table.Id,
                table.Number,
                table.Seats,
                table.Location,
                booked,
                fits,
                !booked && fits);
        }).ToList();
    }
}
