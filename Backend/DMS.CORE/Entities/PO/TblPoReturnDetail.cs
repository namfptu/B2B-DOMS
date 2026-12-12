using DMS.CORE.Common;
using System.ComponentModel.DataAnnotations.Schema;

namespace DMS.CORE.Entities.PO
{
    [Table("T_PO_RETURN_DETAIL")]
    public class TblPoReturnDetail : BaseEntity
    {
        [Column("HEADER_CODE")]
        public string HeaderCode { get; set; } = string.Empty;

        [Column("MATERIAL_CODE")]
        public string MaterialCode { get; set; } = string.Empty;

        [Column("NUMBER_ITEM")]
        public int? NumberItem { get; set; }

        [Column("UNIT_CODE")]
        public string? UnitCode { get; set; }

        /// <summary>
        /// Số lượng đã thực xuất trên đơn gốc tại thời điểm tạo phiếu trả
        /// </summary>
        [Column("DELIVERED_QUANTITY")]
        public decimal? DeliveredQuantity { get; set; }

        /// <summary>
        /// Số lượng khách yêu cầu trả
        /// </summary>
        [Column("RETURN_QUANTITY")]
        public decimal ReturnQuantity { get; set; }

        /// <summary>
        /// Số lượng thực tế thủ kho nhận nhập lại
        /// </summary>
        [Column("APPROVED_RETURN_QUANTITY")]
        public decimal? ApprovedReturnQuantity { get; set; }

        [Column("REASON_NOTE")]
        public string? ReasonNote { get; set; }
    }
}
