using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddPoCancelFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CANCEL_BY",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CANCEL_DATE",
                table: "T_PO_HHK",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CANCEL_REASON",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CANCEL_BY",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "CANCEL_DATE",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "CANCEL_REASON",
                table: "T_PO_HHK");
        }
    }
}
