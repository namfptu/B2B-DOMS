using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DMS.CORE.Migrations
{
    /// <inheritdoc />
    public partial class AddPoRowVersionAndOutbox : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "ROW_VERSION",
                table: "T_PO_HHK",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "T_SYS_OUTBOX_MESSAGE",
                columns: table => new
                {
                    ID = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    EVENT_TYPE = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    AGGREGATE_TYPE = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    AGGREGATE_ID = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PAYLOAD = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    OCCURRED_ON = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PROCESSED_ON = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RETRY_COUNT = table.Column<int>(type: "int", nullable: false),
                    ERROR = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    STATUS = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_T_SYS_OUTBOX_MESSAGE", x => x.ID);
                });

            migrationBuilder.CreateIndex(
                name: "IX_T_SYS_OUTBOX_MESSAGE_STATUS_OCCURRED_ON",
                table: "T_SYS_OUTBOX_MESSAGE",
                columns: new[] { "STATUS", "OCCURRED_ON" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "T_SYS_OUTBOX_MESSAGE");

            migrationBuilder.DropColumn(
                name: "ROW_VERSION",
                table: "T_PO_HHK");
        }
    }
}
