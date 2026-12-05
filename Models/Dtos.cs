using System.ComponentModel.DataAnnotations;

namespace TableView3D.Models;

public record TableDto(int Id, int Number, int Seats, string Location);

public record TableAvailabilityDto(
    int Id,
    int Number,
    int Seats,
    string Location,
    bool IsBooked,
    bool FitsParty,
    bool IsAvailable);

public record RestaurantDto(
    int Id,
    string Name,
    string Cuisine,
    string City,
    string Address,
    string Description,
    string? ImageUrl,
    string? ModelUrl,
    TimeOnly OpensAt,
    TimeOnly ClosesAt,
    int TableCount,
    int MaxSeats,
    bool IsActive);

public class RestaurantRequest
{
    [Required, StringLength(100)]
    public string Name { get; set; } = "";

    [StringLength(50)]
    public string Cuisine { get; set; } = "";

    [StringLength(80)]
    public string City { get; set; } = "";

    [StringLength(200)]
    public string Address { get; set; } = "";

    [StringLength(1000)]
    public string Description { get; set; } = "";

    public string? ImageUrl { get; set; }
    public TimeOnly OpensAt { get; set; } = new(17, 0);
    public TimeOnly ClosesAt { get; set; } = new(22, 0);
    public bool IsActive { get; set; } = true;
    public string? ModelUrl { get; set; }
    public string? OwnerEmail { get; set; }
}

public class RegisterRequest
{
    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.EmailAddress]
    public string Email { get; set; } = "";

    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MinLength(8)]
    public string Password { get; set; } = "";
}

public class LoginRequest
{
    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.EmailAddress]
    public string Email { get; set; } = "";

    [System.ComponentModel.DataAnnotations.Required]
    public string Password { get; set; } = "";

    public bool RememberMe { get; set; }
}

public class CreateReservationRequest
{
    public int TableId { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly Time { get; set; }
    public int PartySize { get; set; }

    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(100)]
    public string GuestName { get; set; } = "";

    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.Phone, System.ComponentModel.DataAnnotations.StringLength(20)]
    public string GuestPhone { get; set; } = "";

    [System.ComponentModel.DataAnnotations.StringLength(300)]
    public string? SpecialRequests { get; set; }
}

public record UserDto(string Email, string[] Roles);

public record ReservationDto(
    int Id,
    string ReferenceCode,
    int RestaurantId,
    string RestaurantName,
    int TableNumber,
    string TableLocation,
    DateOnly Date,
    TimeOnly StartTime,
    TimeOnly EndTime,
    int PartySize,
    string GuestName,
    string? SpecialRequests,
    string Status,
    bool CanCancel);

public class ForgotPasswordRequest
{
    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.EmailAddress]
    public string Email { get; set; } = "";
}

public class ResetPasswordRequest
{
    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.EmailAddress]
    public string Email { get; set; } = "";

    [System.ComponentModel.DataAnnotations.Required]
    public string Token { get; set; } = "";

    [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MinLength(8)]
    public string NewPassword { get; set; } = "";
}

public record AdminTableDto(int Id, int Number, int Seats, string Location, bool IsActive);

public class TableRequest
{
    [Range(1, 999)]
    public int Number { get; set; }

    [Range(1, 20)]
    public int Seats { get; set; }

    [Required]
    public string Location { get; set; } = "";

    public bool IsActive { get; set; } = true;
}

public record AdminReservationDto(
    int Id,
    string ReferenceCode,
    int RestaurantId,
    string RestaurantName,
    int TableNumber,
    string TableLocation,
    DateOnly Date,
    TimeOnly StartTime,
    TimeOnly EndTime,
    int PartySize,
    string GuestName,
    string GuestPhone,
    string? SpecialRequests,
    string Status,
    bool CanCancel);
