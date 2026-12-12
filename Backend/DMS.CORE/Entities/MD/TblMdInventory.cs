using DMS.CORE.Common;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DMS.CORE.Entities.MD
{
    [Table("T_MD_INVENTORY")]
    public class TblMdInventory : BaseEntity
    {
        [Column("STORAGE_CODE", TypeName = "VARCHAR(50)")]
        public string StorageCode { get; set; } = string.Empty;

        [Column("MATERIAL_CODE", TypeName = "VARCHAR(50)")]
        public string MaterialCode { get; set; } = string.Empty;

        [Column("TOTAL_QUANTITY", TypeName = "decimal(18,2)")]
        public decimal TotalQuantity { get; set; }

        [Column("HOLD_QUANTITY", TypeName = "decimal(18,2)")]
        public decimal HoldQuantity { get; set; }

        [Column("AVAILABLE_QUANTITY", TypeName = "decimal(18,2)")]
        public decimal AvailableQuantity { get; set; }

        [Column("MIN_STOCK_LEVEL", TypeName = "decimal(18,2)")]
        public decimal? MinStockLevel { get; set; }

        [Timestamp]
        [Column("ROW_VERSION")]
        public byte[]? RowVersion { get; set; }
    }
}
