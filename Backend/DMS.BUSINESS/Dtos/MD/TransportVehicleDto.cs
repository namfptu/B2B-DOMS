using AutoMapper;
using Common;
using DMS.CORE.Entities.MD;
using DMS.CORE.Entities.MD.Attributes;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DMS.BUSINESS.Dtos.MD
{
    public class TransportVehicleDto : BaseMdDto, IMapFrom, IDto
    {
        [Key]
        public string? Id { get; set; }
        [Required]
        public string Code { get; set; } = string.Empty;
        [Required]
        public string Name { get; set; } = string.Empty;
        [Required]
        public string Type { get; set; } = string.Empty;
        public string? Capacity { get; set; }
        public string? Driver { get; set; }
        public decimal MaxPayload { get; set; }
        public string? DriverName { get; set; }
        public string? DriverPhone { get; set; }
        public string? DriverIdCard { get; set; }
        public string? TransportTypeName { get; set; }

        public void Mapping(Profile profile)
        {
            profile.CreateMap<TblMdTransportVehicle, TransportVehicleDto>()
                .ForMember(dest => dest.TransportTypeName,
                    opt => opt.MapFrom(src => src.TransportType != null ? src.TransportType.Name : null))
                .ReverseMap();
        }
    }
    public class TransportVehicleCreateUpdateDto : BaseMdDto, IMapFrom, IDto
    {
        [Key]
        public string? Id { get; set; }
        [Required]
        public string Code { get; set; } = string.Empty;
        [Required]
        public string Name { get; set; } = string.Empty;
        [Required]
        public string Type { get; set; } = string.Empty;
        public string? Capacity { get; set; }
        public string? Driver { get; set; }
        [Range(0.01, double.MaxValue, ErrorMessage = "Tải trọng tối đa phải lớn hơn 0")]
        public decimal MaxPayload { get; set; }
        public string? DriverName { get; set; }
        public string? DriverPhone { get; set; }
        public string? DriverIdCard { get; set; }

        public void Mapping(Profile profile)
        {
            profile.CreateMap<TblMdTransportVehicle, TransportVehicleCreateUpdateDto>().ReverseMap();
        }
    }
}
