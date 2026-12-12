namespace DMS.BUSINESS.Common.Enum
{
    public enum OrderState
    {
        /// <summary>Khởi tạo / Chờ duyệt</summary>
        KHOI_TAO = 1,

        /// <summary>Chờ duyệt tài chính (vượt hạn mức công nợ)</summary>
        CHO_DUYET_TAI_CHINH = 2,

        /// <summary>Đã xác nhận / Đã duyệt</summary>
        DA_XAC_NHAN = 3,

        /// <summary>Đã hủy</summary>
        DA_HUY = 4,

        /// <summary>Bị từ chối</summary>
        BI_TU_CHOI = 5,

        /// <summary>Hoàn thành / Đã xuất hàng</summary>
        HOAN_THANH = 7
    }
}
