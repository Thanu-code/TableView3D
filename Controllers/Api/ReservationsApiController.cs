using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TableView3D.Data;
using TableView3D.Models;

namespace TableView3D.Controllers.Api;

[ApiController]
[Authorize]
[Route("api/reservations")]
public class ReservationsApiController : ControllerBase
{
    private const int DurationHours = 2;
    private readonly ApplicationDbContext _db;

    public ReservationsApiController(ApplicationDbContext db)
    {
        _db = db;
    }

    private string? CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier);

    private bool CanManage(Restaurant restaurant) =>
        User.IsInRole("Admin")
        || (User.IsInRole("Owner") && restaurant.OwnerId == CurrentUserId);

    [HttpPost]
    public async Task<ActionResult<ReservationDto>> Create(CreateReservationRequest request)
    {
        var table = await _db.RestaurantTables
            .Include(item => item.Restaurant)
            .FirstOrDefaultAsync(item => item.Id == request.TableId);

        if (table is null || !table.IsActive || table.Restaurant is null || !table.Restaurant.IsActive)
            return NotFound(new { error = "Table not found." });

        var restaurant = table.Restaurant;
        var start = request.Time;
        var end = start.AddHours(DurationHours);

        if (request.Date.ToDateTime(request.Time) < DateTime.Now)
            return BadRequest(new { error = "You can't book a time in the past." });

        if (start < restaurant.OpensAt || start >= restaurant.ClosesAt || end > restaurant.ClosesAt)
        {
            return BadRequest(new
            {
                error = $"{restaurant.Name} takes bookings from {restaurant.OpensAt:HH\\:mm} to {restaurant.ClosesAt:HH\\:mm}."
            });
        }

        if (request.PartySize < 1 || request.PartySize > table.Seats)
            return BadRequest(new { error = $"This table seats {table.Seats} guests at most." });

        var clash = await _db.Reservations.AnyAsync(reservation =>
            reservation.RestaurantTableId == table.Id
            && reservation.Date == request.Date
            && reservation.Status == "Confirmed"
            && reservation.StartTime < end
            && reservation.EndTime > start);

        if (clash)
            return Conflict(new { error = "Sorry, this table was just booked. Please choose another." });

        var reservation = new Reservation
        {
            ReferenceCode = NewReferenceCode(),
            RestaurantTableId = table.Id,
            UserId = CurrentUserId,
            GuestName = request.GuestName,
            GuestPhone = request.GuestPhone,
            Date = request.Date,
            StartTime = start,
            EndTime = end,
            PartySize = request.PartySize,
            SpecialRequests = request.SpecialRequests,
            Status = "Confirmed"
        };

        _db.Reservations.Add(reservation);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: "23P01" })
        {
            return Conflict(new { error = "Sorry, this table was just booked. Please choose another." });
        }

        return CreatedAtAction(nameof(GetOne), new { id = reservation.Id }, ToDto(reservation, table));
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<ReservationDto>>> Mine()
    {
        var list = await _db.Reservations
            .Include(reservation => reservation.RestaurantTable)
            .ThenInclude(table => table!.Restaurant)
            .Where(reservation => reservation.UserId == CurrentUserId)
            .OrderByDescending(reservation => reservation.Date)
            .ThenByDescending(reservation => reservation.StartTime)
            .ToListAsync();

        return list.Select(reservation => ToDto(reservation, reservation.RestaurantTable!)).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ReservationDto>> GetOne(int id)
    {
        var reservation = await _db.Reservations
            .Include(item => item.RestaurantTable)
            .ThenInclude(table => table!.Restaurant)
            .FirstOrDefaultAsync(item => item.Id == id);

        if (reservation is null) return NotFound();
        if (reservation.RestaurantTable?.Restaurant is not { } restaurant) return NotFound();
        if (reservation.UserId != CurrentUserId && !CanManage(restaurant)) return Forbid();

        return ToDto(reservation, reservation.RestaurantTable);
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<ReservationDto>> Cancel(int id)
    {
        var reservation = await _db.Reservations
            .Include(item => item.RestaurantTable)
            .ThenInclude(table => table!.Restaurant)
            .FirstOrDefaultAsync(item => item.Id == id);

        if (reservation is null) return NotFound();
        if (reservation.RestaurantTable?.Restaurant is not { } restaurant) return NotFound();
        if (reservation.UserId != CurrentUserId && !CanManage(restaurant)) return Forbid();

        if (reservation.Status == "Confirmed"
            && reservation.Date.ToDateTime(reservation.StartTime) > DateTime.Now)
        {
            reservation.Status = "Cancelled";
            await _db.SaveChangesAsync();
        }

        return ToDto(reservation, reservation.RestaurantTable);
    }

    private static ReservationDto ToDto(Reservation reservation, RestaurantTable table)
    {
        var isFuture = reservation.Date.ToDateTime(reservation.StartTime) >= DateTime.Now;
        var status = reservation.Status == "Cancelled"
            ? "Cancelled"
            : (isFuture ? "Confirmed" : "Completed");
        var canCancel = reservation.Status == "Confirmed" && isFuture;

        return new ReservationDto(
            reservation.Id,
            reservation.ReferenceCode,
            table.RestaurantId,
            table.Restaurant!.Name,
            table.Number,
            table.Location,
            reservation.Date,
            reservation.StartTime,
            reservation.EndTime,
            reservation.PartySize,
            reservation.GuestName,
            reservation.SpecialRequests,
            status,
            canCancel);
    }

    private static string NewReferenceCode()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        return "TV-" + new string(Enumerable.Range(0, 5)
            .Select(_ => chars[Random.Shared.Next(chars.Length)]).ToArray());
    }
}
