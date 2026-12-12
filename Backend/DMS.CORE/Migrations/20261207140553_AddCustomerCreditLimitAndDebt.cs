using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddCustomerCreditLimitAndDebt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "CREDIT_LIMIT",
                table: "T_MD_CUSTOMER",
                type: "decimal(18,2)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "CURRENT_DEBT",
                table: "T_MD_CUSTOMER",
                type: "decimal(18,2)",
                nullable: false,
                defaultValue: 0m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CREDIT_LIMIT",
                table: "T_MD_CUSTOMER");

            migrationBuilder.DropColumn(
                name: "CURRENT_DEBT",
                table: "T_MD_CUSTOMER");
        }
    }
}
