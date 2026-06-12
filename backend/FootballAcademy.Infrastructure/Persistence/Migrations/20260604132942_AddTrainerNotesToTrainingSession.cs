using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballAcademy.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddTrainerNotesToTrainingSession : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TrainerNotes",
                table: "TrainingSessions",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TrainerNotes",
                table: "TrainingSessions");
        }
    }
}
