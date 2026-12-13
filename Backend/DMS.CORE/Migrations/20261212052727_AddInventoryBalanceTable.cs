using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddInventoryBalanceTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "T_MD_INVENTORY",
                columns: table => new
                {
                    STORAGE_CODE = table.Column<string>(type: "VARCHAR(50)", nullable: false),
                    MATERIAL_CODE = table.Column<string>(type: "VARCHAR(50)", nullable: false),
                    TOTAL_QUANTITY = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    HOLD_QUANTITY = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    AVAILABLE_QUANTITY = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    MIN_STOCK_LEVEL = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    ROW_VERSION = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: true),
                    IS_ACTIVE = table.Column<bool>(type: "bit", nullable: true),
                    CREATE_BY = table.Column<string>(type: "VARCHAR(50)", nullable: true),
                    UPDATE_BY = table.Column<string>(type: "VARCHAR(50)", nullable: true),
                    CREATE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UPDATE_DATE = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_T_MD_INVENTORY", x => new { x.STORAGE_CODE, x.MATERIAL_CODE });
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "T_MD_INVENTORY");
        }
    }
}
