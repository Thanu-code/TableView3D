using System.Linq.Expressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TableView3D.Data;
using TableView3D.Models;

namespace TableView3D.Controllers.Api;

[ApiController]
[Route("api/restaurants")]
public class RestaurantsApiController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public RestaurantsApiController(ApplicationDbContext db)
    {
        _db = db;
    }

    internal static readonly Expression<Func<Restaurant, RestaurantDto>> Projection = restaurant =>
        new RestaurantDto(
            restaurant.Id,
            restaurant.Name,
            restaurant.Cuisine,
            restaurant.City,
            restaurant.Address,
            restaurant.Description,
            restaurant.ImageUrl,
            restaurant.ModelUrl,
            restaurant.OpensAt,
            restaurant.ClosesAt,
            restaurant.Tables.Count(table => table.IsActive),
            restaurant.Tables.Where(table => table.IsActive).Max(table => (int?)table.Seats) ?? 0,
            restaurant.IsActive);

    [HttpGet]
    public async Task<ActionResult<List<RestaurantDto>>> GetAll(
        [FromQuery] string? q,
        [FromQuery] string? city,
        [FromQuery] string? cuisine)
    {
        var query = _db.Restaurants.Where(restaurant => restaurant.IsActive);

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(restaurant =>
                restaurant.Name.ToLower().Contains(term)
                || restaurant.Cuisine.ToLower().Contains(term)
                || restaurant.City.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(city))
            query = query.Where(restaurant => restaurant.City == city);
        if (!string.IsNullOrWhiteSpace(cuisine))
            query = query.Where(restaurant => restaurant.Cuisine == cuisine);

        return await query.OrderBy(restaurant => restaurant.Name)
            .Select(Projection)
            .ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RestaurantDto>> GetOne(int id)
    {
        var restaurant = await _db.Restaurants
            .Where(item => item.Id == id && item.IsActive)
            .Select(Projection)
            .FirstOrDefaultAsync();

        return restaurant is null ? NotFound() : restaurant;
    }
}
