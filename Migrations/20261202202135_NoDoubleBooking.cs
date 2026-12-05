using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TableView3D.Migrations
{
    /// <inheritdoc />
    public partial class NoDoubleBooking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"CREATE EXTENSION IF NOT EXISTS btree_gist;");

            migrationBuilder.Sql(@"
                ALTER TABLE ""Reservations""
                ADD CONSTRAINT no_double_booking
                EXCLUDE USING gist (
                    ""RestaurantTableId"" WITH =,
                    tsrange((""Date"" + ""StartTime""), (""Date"" + ""EndTime"")) WITH &&
                )
                WHERE (""Status"" = 'Confirmed');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"ALTER TABLE ""Reservations"" DROP CONSTRAINT no_double_booking;");
        }
    }
}
