using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddPoApproveRejectFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "APPROVE_BY",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "APPROVE_DATE",
                table: "T_PO_HHK",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "REJECT_BY",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "REJECT_DATE",
                table: "T_PO_HHK",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "REJECT_REASON",
                table: "T_PO_HHK",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "APPROVE_BY",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "APPROVE_DATE",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "REJECT_BY",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "REJECT_DATE",
                table: "T_PO_HHK");

            migrationBuilder.DropColumn(
                name: "REJECT_REASON",
                table: "T_PO_HHK");
        }
    }
}
