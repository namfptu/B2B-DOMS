using System.ComponentModel.DataAnnotations;

namespace DMS.BUSINESS.Dtos.PO
{
    /// <summary>
    /// DTO for approving a PO order with approved quantities per line item
    /// </summary>
    public class PoHhkApproveDto
    {
        [Required(ErrorMessage = "Mã đơn hàng không được để trống.")]
        public string Code { get; set; } = string.Empty;

        public string? Note { get; set; }

        public byte[]? RowVersion { get; set; }

        [Required(ErrorMessage = "Danh sách mặt hàng duyệt không được để trống.")]
        public List<PoHhkApproveItemDto> Items { get; set; } = new List<PoHhkApproveItemDto>();
    }

    public class PoHhkApproveItemDto
    {
        [Required(ErrorMessage = "Mã sản phẩm không được để trống.")]
        public string MaterialCode { get; set; } = string.Empty;

        public int? NumberItem { get; set; }

        public decimal ApproveQuantity { get; set; }
    }

    /// <summary>
    /// DTO for rejecting a PO order with mandatory reason
    /// </summary>
    public class PoHhkRejectDto
    {
        [Required(ErrorMessage = "Mã đơn hàng không được để trống.")]
        public string Code { get; set; } = string.Empty;

        [Required(ErrorMessage = "Lý do từ chối không được để trống.")]
        public string RejectReason { get; set; } = string.Empty;

        public byte[]? RowVersion { get; set; }
    }
}
