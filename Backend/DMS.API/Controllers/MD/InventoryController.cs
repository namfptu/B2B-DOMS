using Common;
using DMS.API.AppCode.Attribute;
using DMS.API.AppCode.Enum;
using DMS.API.AppCode.Extensions;
using DMS.BUSINESS.Dtos.MD;
using DMS.BUSINESS.Services.MD;
using DMS.COMMON.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace DMS.API.Controllers.MD
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class InventoryController : ControllerBase
    {
        private readonly IInventoryService _service;

        public InventoryController(IInventoryService service)
        {
            _service = service;
        }

        private IActionResult HandleFailure(TransferObject transferObject, string defaultMessageCode = "0101")
        {
            transferObject.Status = false;
            transferObject.MessageObject.MessageType = MessageType.Error;

            if (string.Equals(_service.MessageObject?.Code, "409", StringComparison.Ordinal))
            {
                transferObject.MessageObject.Code = "409";
                transferObject.MessageObject.Message = !string.IsNullOrWhiteSpace(_service.MessageObject?.Message)
                    ? _service.MessageObject.Message
                    : "Dữ liệu tồn kho vừa được người khác cập nhật, vui lòng tải lại dữ liệu mới nhất.";
                return StatusCode(StatusCodes.Status409Conflict, transferObject);
            }

            transferObject.GetMessage(defaultMessageCode, _service);
            if (!string.IsNullOrWhiteSpace(_service.MessageObject?.Message))
            {
                transferObject.MessageObject.Message = _service.MessageObject.Message;
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Tìm kiếm danh sách tồn kho theo kho, mặt hàng và trạng thái tồn thấp
        /// </summary>
        [HttpGet("Search")]
        [CustomAuthorize(Right = Rights.INV.View)]
        public async Task<IActionResult> Search([FromQuery] InventorySearchFilter filter)
        {
            var transferObject = new TransferObject();
            var result = await _service.Search(filter);

            if (_service.Status)
            {
                transferObject.Data = result;
            }
            else
            {
                return HandleFailure(transferObject, "0001");
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Thống kê KPI tổng quan tồn kho
        /// </summary>
        [HttpGet("Summary")]
        [CustomAuthorize(Right = Rights.INV.View)]
        public async Task<IActionResult> Summary()
        {
            var transferObject = new TransferObject();
            var result = await _service.GetSummary();

            if (_service.Status)
            {
                transferObject.Data = result;
            }
            else
            {
                return HandleFailure(transferObject, "0001");
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Điều chỉnh / Nhập kho đầu kỳ cho cặp (StorageCode, MaterialCode)
        /// </summary>
        [HttpPost("Adjust")]
        [CustomAuthorize(Right = Rights.INV.Manage)]
        public async Task<IActionResult> Adjust([FromBody] InventoryAdjustDto dto)
        {
            var transferObject = new TransferObject();
            var actor = User.FindFirst(ClaimTypes.Name)?.Value ?? User.Identity?.Name;
            var result = await _service.AdjustStock(dto, actor);

            if (_service.Status && result != null)
            {
                transferObject.Status = true;
                transferObject.Data = result;
                transferObject.MessageObject.MessageType = MessageType.Success;
                transferObject.GetMessage("0103", _service);
            }
            else
            {
                return HandleFailure(transferObject, "0104");
            }

            return Ok(transferObject);
        }
    }
}
