using DMS.CORE.Common;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DMS.CORE.Entities.PO
{
    [Table("T_PO_RETURN")]
    public class TblPoReturn : BaseEntity
    {
        [Key]
        [Column("CODE")]
        public string Code { get; set; } = string.Empty;

        [Column("ORIGINAL_ORDER_CODE")]
        public string OriginalOrderCode { get; set; } = string.Empty;

        [Column("CUSTOMER_CODE")]
        public string? CustomerCode { get; set; }

        [Column("CUSTOMER_NAME")]
        public string? CustomerName { get; set; }

        [Column("STORAGE_CODE")]
        public string? StorageCode { get; set; }

        [Column("STORAGE_NAME")]
        public string? StorageName { get; set; }

        [Column("RETURN_DATE")]
        public DateTime? ReturnDate { get; set; }

        [Column("RETURN_REASON")]
        public string? ReturnReason { get; set; }

        [Column("NOTE")]
        public string? Note { get; set; }

        /// <summary>
        /// 1: Chờ duyệt trả | 2: Đã duyệt nhập kho | 3: Từ chối trả | 4: Đã hủy
        /// </summary>
        [Column("STATUS")]
        public string? Status { get; set; }

        [Column("APPROVE_BY")]
        public string? ApproveBy { get; set; }

        [Column("APPROVE_DATE")]
        public DateTime? ApproveDate { get; set; }

        [Column("REJECT_BY")]
        public string? RejectBy { get; set; }

        [Column("REJECT_DATE")]
        public DateTime? RejectDate { get; set; }

        [Column("REJECT_REASON")]
        public string? RejectReason { get; set; }

        [Column("CANCEL_BY")]
        public string? CancelBy { get; set; }

        [Column("CANCEL_DATE")]
        public DateTime? CancelDate { get; set; }

        [Column("CANCEL_REASON")]
        public string? CancelReason { get; set; }

        [Timestamp]
        [Column("ROW_VERSION")]
        public byte[]? RowVersion { get; set; }
    }
}
