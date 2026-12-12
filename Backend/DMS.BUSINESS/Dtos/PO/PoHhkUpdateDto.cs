using System.ComponentModel.DataAnnotations;

namespace DMS.BUSINESS.Dtos.PO
{
    /// <summary>
    /// DTO for updating an existing PO order (allowed when status is 1 or 5)
    /// </summary>
    public class PoHhkUpdateDto
    {
        [Required(ErrorMessage = "Mã đơn hàng không được để trống.")]
        public string Code { get; set; } = string.Empty;

        public string? CustomerCode { get; set; }

        public string? CustomerName { get; set; }

        public DateTime? OrderDate { get; set; }

        public DateTime? DeliveryDate { get; set; }

        public DateTime? ReceiptDate { get; set; }

        public string? TransportType { get; set; }

        public string? VehicleCode { get; set; }

        public string? VehicleInfo { get; set; }

        public string? VehicleUnit { get; set; }

        public string? StorageCode { get; set; }

        public string? StorageName { get; set; }

        public string? Representative { get; set; }

        public string? Email { get; set; }

        public string? Phone { get; set; }

        public string? Note { get; set; }

        public byte[]? RowVersion { get; set; }

        public List<PoHhkDetailItemDto> Items { get; set; } = new List<PoHhkDetailItemDto>();
    }

    /// <summary>
    /// DTO for cancelling a PO order with mandatory reason
    /// </summary>
    public class PoHhkCancelDto
    {
        [Required(ErrorMessage = "Lý do hủy đơn không được để trống.")]
        public string CancelReason { get; set; } = string.Empty;

        public byte[]? RowVersion { get; set; }
    }
}
