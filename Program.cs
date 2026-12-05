using Microsoft.AspNetCore.Identity;
using TableView3D.Models;
using Microsoft.EntityFrameworkCore;
using TableView3D.Data;
using TableView3D.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddIdentity<IdentityUser, IdentityRole>(options =>
{
    options.Password.RequiredLength = 8;
    options.Password.RequireNonAlphanumeric = false;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

builder.Services.AddSingleton<IEmailService, ConsoleEmailService>();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

    var first = db.Restaurants.OrderBy(r => r.Id).First();

    if (!db.RestaurantTables.Any())
    {
        db.RestaurantTables.AddRange(
            new RestaurantTable { Number = 1, Seats = 2, Location = "Window", Restaurant = first },
            new RestaurantTable { Number = 2, Seats = 2, Location = "Window", Restaurant = first },
            new RestaurantTable { Number = 3, Seats = 4, Location = "Indoor", Restaurant = first },
            new RestaurantTable { Number = 4, Seats = 4, Location = "Indoor", Restaurant = first },
            new RestaurantTable { Number = 5, Seats = 6, Location = "Indoor", Restaurant = first },
            new RestaurantTable { Number = 6, Seats = 4, Location = "Patio", Restaurant = first },
            new RestaurantTable { Number = 7, Seats = 8, Location = "Patio", Restaurant = first }
        );
    }

    // Sample restaurants use the simple fallback layout because they have no 3D model yet.
    if (db.Restaurants.Count() == 1)
    {
        var spice = new Restaurant
        {
            Name = "Spice Route",
            Cuisine = "Indian",
            City = "Kandy",
            Address = "5 Temple Street, Kandy",
            Description = "Family-style curries and tandoor grills in a lively dining room.",
            OpensAt = new TimeOnly(17, 0),
            ClosesAt = new TimeOnly(22, 30)
        };
        var harbor = new Restaurant
        {
            Name = "Harbor Grill",
            Cuisine = "Seafood",
            City = "Galle",
            Address = "21 Fort Road, Galle",
            Description = "Fresh catch of the day with a breezy patio near the fort.",
            OpensAt = new TimeOnly(17, 30),
            ClosesAt = new TimeOnly(22, 0)
        };

        db.Restaurants.AddRange(spice, harbor);
        db.RestaurantTables.AddRange(
            new RestaurantTable { Number = 1, Seats = 2, Location = "Window", Restaurant = spice },
            new RestaurantTable { Number = 2, Seats = 4, Location = "Indoor", Restaurant = spice },
            new RestaurantTable { Number = 3, Seats = 4, Location = "Indoor", Restaurant = spice },
            new RestaurantTable { Number = 4, Seats = 6, Location = "Indoor", Restaurant = spice },
            new RestaurantTable { Number = 1, Seats = 2, Location = "Patio", Restaurant = harbor },
            new RestaurantTable { Number = 2, Seats = 4, Location = "Patio", Restaurant = harbor },
            new RestaurantTable { Number = 3, Seats = 4, Location = "Window", Restaurant = harbor },
            new RestaurantTable { Number = 4, Seats = 8, Location = "Indoor", Restaurant = harbor }
        );
    }

    db.SaveChanges();
}

using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();

    foreach (var role in new[] { "Admin", "Owner", "Customer" })
    {
        if (!await roleManager.RoleExistsAsync(role))
            await roleManager.CreateAsync(new IdentityRole(role));
    }

    var adminEmail = app.Configuration["Seed:AdminEmail"];
    var adminPassword = app.Configuration["Seed:AdminPassword"];

    if (!string.IsNullOrEmpty(adminEmail) && !string.IsNullOrEmpty(adminPassword)
        && await userManager.FindByEmailAsync(adminEmail) is null)
    {
        var admin = new IdentityUser { UserName = adminEmail, Email = adminEmail, EmailConfirmed = true };
        var created = await userManager.CreateAsync(admin, adminPassword);
        if (created.Succeeded)
            await userManager.AddToRoleAsync(admin, "Admin");
    }
}

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseRouting();

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();


app.Run();
