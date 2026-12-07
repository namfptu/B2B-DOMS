using AutoMapper;
using Common;
using DMS.CORE.Entities.MD;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DMS.BUSINESS.Dtos.MD
{
    public class StoreDto : BaseMdDto, IMapFrom, IDto
    {

        [Key]
        public string? Id { get; set; }
        [Required]
        public string Code { get; set; } = string.Empty;
        [Required]
        public string Text { get; set; } = string.Empty;
        public string OrgCode { get; set; } = string.Empty;
        public string DischardPoint { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;


        public void Mapping(Profile profile)
        {
            profile.CreateMap<TblMdStore, StoreDto>().ReverseMap();
        }
    }
}
