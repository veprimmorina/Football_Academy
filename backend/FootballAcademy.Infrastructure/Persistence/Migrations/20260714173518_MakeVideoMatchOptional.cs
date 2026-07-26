using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballAcademy.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class MakeVideoMatchOptional : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Videos_Matches_MatchId",
                table: "Videos");

            migrationBuilder.AlterColumn<int>(
                name: "MatchId",
                table: "Videos",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddForeignKey(
                name: "FK_Videos_Matches_MatchId",
                table: "Videos",
                column: "MatchId",
                principalTable: "Matches",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Videos_Matches_MatchId",
                table: "Videos");

            migrationBuilder.AlterColumn<int>(
                name: "MatchId",
                table: "Videos",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Videos_Matches_MatchId",
                table: "Videos",
                column: "MatchId",
                principalTable: "Matches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
