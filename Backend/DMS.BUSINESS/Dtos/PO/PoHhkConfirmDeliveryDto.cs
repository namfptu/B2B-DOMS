using System.ComponentModel.DataAnnotations;

namespace DMS.BUSINESS.Dtos.PO
{
    /// <summary>
    /// DTO for confirming actual weighed delivery quantities at the weighbridge
    /// </summary>
    public class PoHhkConfirmDeliveryDto
    {
        [Required(ErrorMessage = "Mã đơn hàng không được để trống.")]
        public string Code { get; set; } = string.Empty;

        public string? Note { get; set; }

        public byte[]? RowVersion { get; set; }

        [Required(ErrorMessage = "Danh sách mặt hàng thực xuất không được để trống.")]
        public List<PoHhkDeliveryItemDto> Items { get; set; } = new List<PoHhkDeliveryItemDto>();
    }

    public class PoHhkDeliveryItemDto
    {
        [Required(ErrorMessage = "Mã sản phẩm không được để trống.")]
        public string MaterialCode { get; set; } = string.Empty;

        public int? NumberItem { get; set; }

        public decimal RealQuantity { get; set; }
    }
}
