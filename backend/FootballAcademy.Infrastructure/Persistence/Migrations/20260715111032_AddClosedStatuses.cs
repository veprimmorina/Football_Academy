using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballAcademy.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddClosedStatuses : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsClosed",
                table: "TrainingSessions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsClosed",
                table: "Matches",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("""
                UPDATE TrainingSessions
                SET IsClosed = 1
                WHERE ISNULL(LTRIM(RTRIM(TrainerNotes)), '') <> ''
                   OR EXISTS (SELECT 1 FROM AttendanceRecords ar WHERE ar.TrainingSessionId = TrainingSessions.Id)
                """);

            migrationBuilder.Sql("""
                UPDATE Matches
                SET IsClosed = 1
                WHERE Result <> 0
                   OR GoalsFor IS NOT NULL
                   OR GoalsAgainst IS NOT NULL
                   OR ISNULL(LTRIM(RTRIM(Summary)), '') <> ''
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsClosed",
                table: "TrainingSessions");

            migrationBuilder.DropColumn(
                name: "IsClosed",
                table: "Matches");
        }
    }
}
