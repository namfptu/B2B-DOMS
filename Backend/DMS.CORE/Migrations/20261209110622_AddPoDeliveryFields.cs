using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddPoDeliveryFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DELIVERY_BY",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DELIVERY_NOTE",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DELIVERY_BY",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "DELIVERY_NOTE",
                table: "T_PO_HHK");
        }
    }
}
