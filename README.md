# TableView3D

A restaurant reservation app with interactive 3D floor plans. Customers can browse restaurants, check table availability, and make reservations. Restaurant administrators can manage restaurants, tables, and reservations.

## Tech stack

- ASP.NET Core Web API (.NET 10)
- PostgreSQL with Entity Framework Core and ASP.NET Core Identity
- React, TypeScript, and Vite
- Three.js with React Three Fiber for interactive 3D scenes

## Requirements

- .NET 10 SDK
- Node.js and npm
- PostgreSQL
- Entity Framework Core CLI (`dotnet-ef`) for applying migrations

Install the EF CLI once if it is not already installed:

```powershell
dotnet tool install --global dotnet-ef
```

## Local development

1. Create a PostgreSQL database, for example `tableview3d`.
2. Set the backend configuration in PowerShell. Use your own PostgreSQL username and password:

   ```powershell
   $env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5432;Database=tableview3d;Username=postgres;Password=YOUR_DATABASE_PASSWORD"
   $env:Seed__AdminEmail = "admin@example.com"
   $env:Seed__AdminPassword = "YOUR_STRONG_ADMIN_PASSWORD"
   $env:ClientUrl = "http://localhost:5173"
   ```

   The admin email and password are optional. If set, the app creates an Admin account on startup when that email does not already exist. Keep real credentials out of source control.

3. From the repository root, apply the database migrations:

   ```powershell
   dotnet ef database update
   ```

4. Start the API in one terminal:

   ```powershell
   dotnet run --project TableView3D.csproj
   ```

   The development profile listens on `http://localhost:5064`.

5. In another terminal, start the frontend:

   ```powershell
   Set-Location client
   npm ci
   npm run dev
   ```

   Open the Vite URL shown in the terminal (usually `http://localhost:5173`). Vite proxies `/api` requests to the local .NET API.

On first startup, the backend seeds sample restaurants, tables, and application roles if needed.

## Main API routes

- `GET /api/restaurants` and `GET /api/restaurants/{id}` — restaurant listings and details
- `GET /api/tables` and `GET /api/tables/availability` — tables and availability
- `/api/auth` — registration, login, logout, and account endpoints
- `/api/reservations` — reservation creation and customer reservation actions
- `/api/admin` — restaurant, table, and reservation administration

## Production notes

- Configure `ConnectionStrings__DefaultConnection`, `Seed__AdminEmail`, `Seed__AdminPassword`, and `ClientUrl` as environment variables in your hosting provider.
- Apply EF Core migrations to the production database before starting the API.
- The Vite proxy is for local development only. The frontend currently makes relative `/api` requests; when hosting it separately from the API, configure a production API URL, CORS, and cookie credentials.
- Password reset currently uses a console-based email service. Configure a real email provider before relying on password reset in production.

## Screenshots

### Home Page
![Home page](screenshot/Home%20Page.png)

### 3D Floor Plan
![3D floor plan](screenshot/3D%20Floor%20plan.png)

### Book Table
![Book table](screenshot/Book%20Table.png)

## Features

- Multiple restaurants, each with its own interactive 3D floor plan
- Table-level booking with live availability
- Double-booking prevention using PostgreSQL exclusion constraints, even for concurrent requests
- Role-based access for customers, restaurant owners and admins
- 3D tables and restaurant environments modelled in Blender
