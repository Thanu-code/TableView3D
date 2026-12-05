using System.ComponentModel.DataAnnotations;

namespace TableView3D.Models;

public class Restaurant
{
    public int Id { get; set; }

    [Required, MaxLength(100)]
    public string Name { get; set; } = "";

    [MaxLength(50)]
    public string Cuisine { get; set; } = "";

    [MaxLength(80)]
    public string City { get; set; } = "";

    [MaxLength(200)]
    public string Address { get; set; } = "";

    [MaxLength(1000)]
    public string Description { get; set; } = "";

    public string? ImageUrl { get; set; }

    public string? ModelUrl { get; set; }

    public TimeOnly OpensAt { get; set; } = new(17, 0);
    public TimeOnly ClosesAt { get; set; } = new(22, 0);

    public bool IsActive { get; set; } = true;

    public string? OwnerId { get; set; }

    public List<RestaurantTable> Tables { get; set; } = new();
}
