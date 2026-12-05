using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TableView3D.Migrations
{
    /// <inheritdoc />
    public partial class AddRestaurants : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RestaurantTables_Number",
                table: "RestaurantTables");

            migrationBuilder.AddColumn<int>(
                name: "RestaurantId",
                table: "RestaurantTables",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.CreateTable(
                name: "Restaurants",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Cuisine = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    City = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Address = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ImageUrl = table.Column<string>(type: "text", nullable: true),
                    ModelUrl = table.Column<string>(type: "text", nullable: true),
                    OpensAt = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    ClosesAt = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    OwnerId = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Restaurants", x => x.Id);
                });

            migrationBuilder.Sql(@"
                INSERT INTO ""Restaurants""
                    (""Name"", ""Cuisine"", ""City"", ""Address"", ""Description"",
                     ""ModelUrl"", ""OpensAt"", ""ClosesAt"", ""IsActive"")
                VALUES
                    ('The Amber Table', 'Modern Sri Lankan', 'Colombo',
                     '12 Galle Road, Colombo 03',
                     'Warm candlelit dining with window and patio seating.',
                     '/models/restaurant.glb', '17:00', '22:00', true);");

            migrationBuilder.CreateIndex(
                name: "IX_RestaurantTables_RestaurantId_Number",
                table: "RestaurantTables",
                columns: new[] { "RestaurantId", "Number" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_RestaurantTables_Restaurants_RestaurantId",
                table: "RestaurantTables",
                column: "RestaurantId",
                principalTable: "Restaurants",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RestaurantTables_Restaurants_RestaurantId",
                table: "RestaurantTables");

            migrationBuilder.DropTable(
                name: "Restaurants");

            migrationBuilder.DropIndex(
                name: "IX_RestaurantTables_RestaurantId_Number",
                table: "RestaurantTables");

            migrationBuilder.DropColumn(
                name: "RestaurantId",
                table: "RestaurantTables");

            migrationBuilder.CreateIndex(
                name: "IX_RestaurantTables_Number",
                table: "RestaurantTables",
                column: "Number",
                unique: true);
        }
    }
}
