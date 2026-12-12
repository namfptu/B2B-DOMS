using AutoMapper;
using Common;
using DMS.CORE.Entities.PO;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace DMS.BUSINESS.Dtos.PO
{
    public class PoReturnDto : BaseMdDto, IMapFrom, IDto
    {
        [Key]
        public string Code { get; set; } = string.Empty;

        public string OriginalOrderCode { get; set; } = string.Empty;

        public string? CustomerCode { get; set; }

        public string? CustomerName { get; set; }

        public string? StorageCode { get; set; }

        public string? StorageName { get; set; }

        public DateTime? ReturnDate { get; set; }

        public string? ReturnReason { get; set; }

        public string? Note { get; set; }

        public string? Status { get; set; }

        public string? ApproveBy { get; set; }

        public DateTime? ApproveDate { get; set; }

        public string? RejectBy { get; set; }

        public DateTime? RejectDate { get; set; }

        public string? RejectReason { get; set; }

        public string? CancelBy { get; set; }

        public DateTime? CancelDate { get; set; }

        public string? CancelReason { get; set; }

        public byte[]? RowVersion { get; set; }

        public List<PoReturnDetailDto> Items { get; set; } = new List<PoReturnDetailDto>();

        public void Mapping(Profile profile)
        {
            profile.CreateMap<TblPoReturn, PoReturnDto>().ReverseMap();
        }
    }

    public class PoReturnDetailDto : IMapFrom, IDto
    {
        public string HeaderCode { get; set; } = string.Empty;

        public string MaterialCode { get; set; } = string.Empty;

        public string? MaterialName { get; set; }

        public int? NumberItem { get; set; }

        public string? UnitCode { get; set; }

        public decimal? DeliveredQuantity { get; set; }

        public decimal ReturnQuantity { get; set; }

        public decimal? ApprovedReturnQuantity { get; set; }

        public string? ReasonNote { get; set; }

        public void Mapping(Profile profile)
        {
            profile.CreateMap<TblPoReturnDetail, PoReturnDetailDto>().ReverseMap();
        }
    }

    public class PoReturnCreateDto : IDto
    {
        [Required(ErrorMessage = "Vui lòng chọn đơn hàng gốc.")]
        public string OriginalOrderCode { get; set; } = string.Empty;

        public DateTime? ReturnDate { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập lý do trả hàng.")]
        public string ReturnReason { get; set; } = string.Empty;

        public string? Note { get; set; }

        public List<PoReturnCreateItemDto> Items { get; set; } = new List<PoReturnCreateItemDto>();
    }

    public class PoReturnCreateItemDto
    {
        [Required]
        public string MaterialCode { get; set; } = string.Empty;

        public int? NumberItem { get; set; }

        [Required]
        public decimal ReturnQuantity { get; set; }

        public string? ReasonNote { get; set; }
    }

    public class PoReturnCancelDto
    {
        [Required(ErrorMessage = "Vui lòng nhập lý do hủy phiếu trả hàng.")]
        public string CancelReason { get; set; } = string.Empty;

        public byte[]? RowVersion { get; set; }
    }

    public class PoReturnApproveDto
    {
        [Required(ErrorMessage = "Mã phiếu trả hàng không được để trống.")]
        public string Code { get; set; } = string.Empty;

        public string? Note { get; set; }

        public byte[]? RowVersion { get; set; }

        public List<PoReturnApproveItemDto> Items { get; set; } = new List<PoReturnApproveItemDto>();
    }

    public class PoReturnApproveItemDto
    {
        [Required]
        public string MaterialCode { get; set; } = string.Empty;

        public decimal ApprovedReturnQuantity { get; set; }
    }

    public class PoReturnRejectDto
    {
        [Required(ErrorMessage = "Mã phiếu trả hàng không được để trống.")]
        public string Code { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập lý do từ chối phiếu trả hàng.")]
        public string RejectReason { get; set; } = string.Empty;

        public byte[]? RowVersion { get; set; }
    }

    public class PoReturnSearchFilter : BaseFilter
    {
        public string? Status { get; set; }

        public string? CustomerCode { get; set; }

        public string? OriginalOrderCode { get; set; }

        public DateTime? FromDate { get; set; }

        public DateTime? ToDate { get; set; }
    }

    public class PoReturnableItemDto
    {
        public string MaterialCode { get; set; } = string.Empty;

        public string? MaterialName { get; set; }

        public int? NumberItem { get; set; }

        public string? UnitCode { get; set; }

        public decimal RealQuantity { get; set; }

        public decimal AlreadyReturnedQuantity { get; set; }

        public decimal MaxReturnableQuantity { get; set; }
    }
}
