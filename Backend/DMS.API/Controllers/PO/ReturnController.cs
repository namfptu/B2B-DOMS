using Common;
using DMS.API.AppCode.Attribute;
using DMS.API.AppCode.Enum;
using DMS.API.AppCode.Extensions;
using DMS.BUSINESS.Dtos.PO;
using DMS.BUSINESS.Services.PO;
using DMS.COMMON.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace DMS.API.Controllers.PO
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class ReturnController : ControllerBase
    {
        private readonly IReturnService _service;

        public ReturnController(IReturnService service)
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
                    : "Phiếu trả hàng vừa được người khác cập nhật, vui lòng tải lại dữ liệu mới nhất.";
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
        /// Tạo phiếu yêu cầu trả hàng mới từ đơn hàng gốc đã hoàn thành (Status = 7)
        /// </summary>
        [HttpPost("Create")]
        [CustomAuthorize(Right = Rights.RTN.Create)]
        public async Task<IActionResult> Create([FromBody] PoReturnCreateDto createDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var result = await _service.CreateReturn(createDto);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    return HandleFailure(transferObject, "0101");
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi tạo phiếu trả hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Tìm kiếm danh sách phiếu trả hàng (có phân trang và Customer scope)
        /// </summary>
        [HttpGet("Search")]
        [CustomAuthorize(Right = Rights.RTN.View)]
        public async Task<IActionResult> Search([FromQuery] PoReturnSearchFilter filter)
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
        /// Lấy chi tiết phiếu trả hàng theo mã phiếu
        /// </summary>
        [HttpGet("GetByCode/{code}")]
        [CustomAuthorize(Right = Rights.RTN.View)]
        public async Task<IActionResult> GetByCode([FromRoute] string code)
        {
            var transferObject = new TransferObject();
            var result = await _service.GetByCode(code);

            if (_service.Status && result != null)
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
        /// Hủy phiếu trả hàng (chỉ cho phép khi đang ở trạng thái 1 - Chờ duyệt trả)
        /// </summary>
        [HttpPut("Cancel/{code}")]
        [CustomAuthorize(Right = Rights.RTN.Create)]
        public async Task<IActionResult> Cancel([FromRoute] string code, [FromBody] PoReturnCancelDto cancelDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var cancelBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.CancelReturn(code, cancelDto, cancelBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    return HandleFailure(transferObject, "0101");
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi hủy phiếu trả hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Duyệt nhập kho phiếu trả hàng (Thủ kho kiểm tra & xác nhận số lượng thực nhận nhập lại)
        /// </summary>
        [HttpPost("Approve")]
        [CustomAuthorize(Right = Rights.RTN.Approve)]
        public async Task<IActionResult> Approve([FromBody] PoReturnApproveDto approveDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var approveBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.ApproveReturn(approveDto, approveBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    return HandleFailure(transferObject, "0101");
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi duyệt nhập kho phiếu trả hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Từ chối phiếu trả hàng (bắt buộc nhập lý do)
        /// </summary>
        [HttpPost("Reject")]
        [CustomAuthorize(Right = Rights.RTN.Approve)]
        public async Task<IActionResult> Reject([FromBody] PoReturnRejectDto rejectDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var rejectBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.RejectReturn(rejectDto, rejectBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    return HandleFailure(transferObject, "0101");
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi từ chối phiếu trả hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Lấy danh sách mặt hàng của đơn hàng gốc (trạng thái 7) kèm số lượng đã thực xuất và số lượng còn có thể trả
        /// </summary>
        [HttpGet("GetReturnableItems/{orderCode}")]
        [CustomAuthorize(Right = Rights.RTN.Create)]
        public async Task<IActionResult> GetReturnableItems([FromRoute] string orderCode)
        {
            var transferObject = new TransferObject();
            var result = await _service.GetReturnableItems(orderCode);

            if (_service.Status && result != null)
            {
                transferObject.Data = result;
            }
            else
            {
                return HandleFailure(transferObject, "0001");
            }

            return Ok(transferObject);
        }
    }
}
