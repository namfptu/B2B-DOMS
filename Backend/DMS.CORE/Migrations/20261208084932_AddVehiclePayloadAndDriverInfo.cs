using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddVehiclePayloadAndDriverInfo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "DRIVER",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "CAPACITY",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AddColumn<string>(
                name: "DRIVER_ID_CARD",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DRIVER_NAME",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DRIVER_PHONE",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "MAX_PAYLOAD",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "decimal(18,2)",
                nullable: false,
                defaultValue: 0m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DRIVER_ID_CARD",
                table: "T_MD_TRANSPORT_VEHICLE");

            migrationBuilder.DropColumn(
                name: "DRIVER_NAME",
                table: "T_MD_TRANSPORT_VEHICLE");

            migrationBuilder.DropColumn(
                name: "DRIVER_PHONE",
                table: "T_MD_TRANSPORT_VEHICLE");

            migrationBuilder.DropColumn(
                name: "MAX_PAYLOAD",
                table: "T_MD_TRANSPORT_VEHICLE");

            migrationBuilder.AlterColumn<string>(
                name: "DRIVER",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "CAPACITY",
                table: "T_MD_TRANSPORT_VEHICLE",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);
        }
    }
}
