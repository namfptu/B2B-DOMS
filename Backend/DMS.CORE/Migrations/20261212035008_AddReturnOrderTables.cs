using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddReturnOrderTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateSequence<int>(
                name: "RETURN_SEQUENCE");

            migrationBuilder.CreateTable(
                name: "T_PO_RETURN",
                columns: table => new
                {
                    CODE = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ORIGINAL_ORDER_CODE = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CUSTOMER_CODE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CUSTOMER_NAME = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    STORAGE_CODE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    STORAGE_NAME = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    RETURN_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RETURN_REASON = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    NOTE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    STATUS = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    APPROVE_BY = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    APPROVE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    REJECT_BY = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    REJECT_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    REJECT_REASON = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CANCEL_BY = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CANCEL_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CANCEL_REASON = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ROW_VERSION = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: true),
                    IS_ACTIVE = table.Column<bool>(type: "bit", nullable: true),
                    CREATE_BY = table.Column<string>(type: "VARCHAR(50)", nullable: true),
                    UPDATE_BY = table.Column<string>(type: "VARCHAR(50)", nullable: true),
                    CREATE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UPDATE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_T_PO_RETURN", x => x.CODE);
                });

            migrationBuilder.CreateTable(
                name: "T_PO_RETURN_DETAIL",
                columns: table => new
                {
                    HEADER_CODE = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    MATERIAL_CODE = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    NUMBER_ITEM = table.Column<int>(type: "int", nullable: true),
                    UNIT_CODE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DELIVERED_QUANTITY = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    RETURN_QUANTITY = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    APPROVED_RETURN_QUANTITY = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    REASON_NOTE = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IS_ACTIVE = table.Column<bool>(type: "bit", nullable: true),
                    CREATE_BY = table.Column<string>(type: "VARCHAR(50)", nullable: true),
                    UPDATE_BY = table.Column<string>(type: "VARCHAR(50)", nullable: true),
                    CREATE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UPDATE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_T_PO_RETURN_DETAIL", x => new { x.HEADER_CODE, x.MATERIAL_CODE });
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "T_PO_RETURN");

            migrationBuilder.DropTable(
                name: "T_PO_RETURN_DETAIL");

            migrationBuilder.DropSequence(
                name: "RETURN_SEQUENCE");
        }
    }
}
