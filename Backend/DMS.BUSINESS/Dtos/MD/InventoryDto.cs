using AutoMapper;
using Common;
using DMS.CORE.Entities.MD;
using System.ComponentModel.DataAnnotations;

namespace DMS.BUSINESS.Dtos.MD
{
    public class InventoryDto : BaseMdDto, IMapFrom, IDto
    {
        public string StorageCode { get; set; } = string.Empty;

        public string? StorageName { get; set; }

        public string MaterialCode { get; set; } = string.Empty;

        public string? MaterialName { get; set; }

        public string? UnitCode { get; set; }

        public decimal TotalQuantity { get; set; }

        public decimal HoldQuantity { get; set; }

        public decimal AvailableQuantity { get; set; }

        public decimal? MinStockLevel { get; set; }

        public bool IsLowStock { get; set; }

        public byte[]? RowVersion { get; set; }

        public void Mapping(Profile profile)
        {
            profile.CreateMap<TblMdInventory, InventoryDto>().ReverseMap();
        }
    }

    public class InventoryAdjustDto
    {
        [Required(ErrorMessage = "Mã kho không được để trống.")]
        public string StorageCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mã hàng hóa không được để trống.")]
        public string MaterialCode { get; set; } = string.Empty;

        [Range(0, double.MaxValue, ErrorMessage = "Tổng tồn kho phải lớn hơn hoặc bằng 0.")]
        public decimal TotalQuantity { get; set; }

        [Range(0, double.MaxValue, ErrorMessage = "Định mức tồn tối thiểu phải lớn hơn hoặc bằng 0.")]
        public decimal? MinStockLevel { get; set; }

        public string? Note { get; set; }

        public byte[]? RowVersion { get; set; }
    }

    public class InventorySearchFilter : BaseFilter
    {
        public string? StorageCode { get; set; }

        public string? MaterialCode { get; set; }

        public bool? LowStockOnly { get; set; }
    }

    public class InventorySummaryDto
    {
        public int TotalItems { get; set; }

        public int LowStockCount { get; set; }

        public decimal TotalQuantitySum { get; set; }

        public decimal HoldQuantitySum { get; set; }

        public decimal AvailableQuantitySum { get; set; }
    }
}
