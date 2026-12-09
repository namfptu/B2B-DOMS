using DMS.COMMON.Constants;
using Common;
using DMS.API.AppCode.Attribute;
using DMS.API.AppCode.Enum;
using DMS.API.AppCode.Extensions;
using DMS.BUSINESS.Dtos.PO;
using DMS.BUSINESS.Services.PO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace DMS.API.Controllers.PO
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class PoController : ControllerBase
    {
        private readonly IPoService _service;

        public PoController(IPoService service)
        {
            _service = service;
        }

        /// <summary>
        /// Create a new purchase order with details and initial history
        /// </summary>
        [HttpPost("Create")]
        [CustomAuthorize(Right = Rights.PO.Create)]
        public async Task<IActionResult> CreateOrder([FromBody] PoHhkCreateDto createDto)
        {
            var transferObject = new TransferObject();

            try
            {
                // Get current user from claims (adjust based on your auth setup)
                var currentUser = User?.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "SYSTEM";

                var result = await _service.CreateOrder(createDto);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service); // Success message
                    if (result.IsOverCreditLimit && !string.IsNullOrWhiteSpace(result.CreditWarningMessage))
                    {
                        transferObject.MessageObject.MessageDetail = result.CreditWarningMessage;
                    }
                }
                else
                {
                    transferObject.Status = false;
                    transferObject.MessageObject.MessageType = MessageType.Error;
                    transferObject.GetMessage("0101", _service); // Error message
                    if (!string.IsNullOrWhiteSpace(_service.MessageObject.Message))
                    {
                        transferObject.MessageObject.Message = _service.MessageObject.Message;
                    }
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi tạo đơn hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Update an existing purchase order (only allowed in status 1 or 5)
        /// </summary>
        [HttpPut("Update")]
        [CustomAuthorize(Right = Rights.PO.Update)]
        public async Task<IActionResult> UpdateOrder([FromBody] PoHhkUpdateDto updateDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var result = await _service.UpdateOrder(updateDto);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                    if (result.IsOverCreditLimit && !string.IsNullOrWhiteSpace(result.CreditWarningMessage))
                    {
                        transferObject.MessageObject.MessageDetail = result.CreditWarningMessage;
                    }
                }
                else
                {
                    transferObject.Status = false;
                    transferObject.MessageObject.MessageType = MessageType.Error;
                    transferObject.GetMessage("0101", _service);
                    if (!string.IsNullOrWhiteSpace(_service.MessageObject.Message))
                    {
                        transferObject.MessageObject.Message = _service.MessageObject.Message;
                    }
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi cập nhật đơn hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Cancel a purchase order with mandatory reason
        /// </summary>
        [HttpPut("Cancel/{code}")]
        [CustomAuthorize(Right = Rights.PO.Cancel)]
        public async Task<IActionResult> CancelOrder([FromRoute] string code, [FromBody] PoHhkCancelDto cancelDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var cancelBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.CancelOrder(code, cancelDto, cancelBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    transferObject.Status = false;
                    transferObject.MessageObject.MessageType = MessageType.Error;
                    transferObject.GetMessage("0101", _service);
                    if (!string.IsNullOrWhiteSpace(_service.MessageObject.Message))
                    {
                        transferObject.MessageObject.Message = _service.MessageObject.Message;
                    }
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi hủy đơn hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Approve a purchase order and update approved quantities per item
        /// </summary>
        [HttpPost("Approve")]
        [CustomAuthorize(Right = Rights.PO.Approve)]
        public async Task<IActionResult> ApproveOrder([FromBody] PoHhkApproveDto approveDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var approveBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.ApproveOrder(approveDto, approveBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    transferObject.Status = false;
                    transferObject.MessageObject.MessageType = MessageType.Error;
                    transferObject.GetMessage("0101", _service);
                    if (!string.IsNullOrWhiteSpace(_service.MessageObject.Message))
                    {
                        transferObject.MessageObject.Message = _service.MessageObject.Message;
                    }
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi phê duyệt đơn hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Reject a purchase order with mandatory reason
        /// </summary>
        [HttpPost("Reject")]
        [CustomAuthorize(Right = Rights.PO.Approve)]
        public async Task<IActionResult> RejectOrder([FromBody] PoHhkRejectDto rejectDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var rejectBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.RejectOrder(rejectDto, rejectBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    transferObject.Status = false;
                    transferObject.MessageObject.MessageType = MessageType.Error;
                    transferObject.GetMessage("0101", _service);
                    if (!string.IsNullOrWhiteSpace(_service.MessageObject.Message))
                    {
                        transferObject.MessageObject.Message = _service.MessageObject.Message;
                    }
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi từ chối đơn hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Confirm actual weighed delivery quantities and complete the order
        /// </summary>
        [HttpPost("ConfirmDelivery")]
        [CustomAuthorize(Right = Rights.PO.Delivery)]
        public async Task<IActionResult> ConfirmDelivery([FromBody] PoHhkConfirmDeliveryDto deliveryDto)
        {
            var transferObject = new TransferObject();

            try
            {
                var deliveryBy = User?.Identity?.Name
                    ?? User?.FindFirst(ClaimTypes.Name)?.Value
                    ?? User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? "SYSTEM";

                var result = await _service.ConfirmDelivery(deliveryDto, deliveryBy);

                if (_service.Status && result != null)
                {
                    transferObject.Status = true;
                    transferObject.Data = result;
                    transferObject.MessageObject.MessageType = MessageType.Success;
                    transferObject.GetMessage("0100", _service);
                }
                else
                {
                    transferObject.Status = false;
                    transferObject.MessageObject.MessageType = MessageType.Error;
                    transferObject.GetMessage("0101", _service);
                    if (!string.IsNullOrWhiteSpace(_service.MessageObject.Message))
                    {
                        transferObject.MessageObject.Message = _service.MessageObject.Message;
                    }
                }
            }
            catch (Exception ex)
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = $"Lỗi khi xác nhận thực xuất đơn hàng: {ex.Message}";
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Get order by code
        /// </summary>
        [HttpGet("GetByCode/{code}")]
        [CustomAuthorize(Right = Rights.PO.View)]
        public async Task<IActionResult> GetByCode([FromRoute] string code)
        {
            var transferObject = new TransferObject();

            var result = await _service.GetOrderByCode(code);

            if (_service.Status && result != null)
            {
                transferObject.Data = result;
            }
            else
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.GetMessage("0001", _service);
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Search orders with pagination
        /// </summary>
        [HttpGet("Search")]
        [CustomAuthorize(Right = Rights.PO.View)]
        public async Task<IActionResult> Search([FromQuery] PoSearchFilter filter)
        {
            var transferObject = new TransferObject();
            var result = await _service.Search(filter);

            if (_service.Status)
            {
                transferObject.Data = result;
            }
            else
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.GetMessage("0001", _service);
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Get all orders (simple list without pagination)
        /// </summary>
        [HttpGet("GetAll")]
        [CustomAuthorize(Right = Rights.PO.View)]
        public async Task<IActionResult> GetAll([FromQuery] BaseFilter filter)
        {
            var transferObject = new TransferObject();
            var result = await _service.GetAllOrders(filter);

            if (_service.Status)
            {
                transferObject.Data = result;
            }
            else
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.GetMessage("0001", _service);
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Get order details by header code
        /// </summary>
        [HttpGet("GetDetails/{headerCode}")]
        [CustomAuthorize(Right = Rights.PO.View)]
        public async Task<IActionResult> GetDetails([FromRoute] string headerCode)
        {
            var transferObject = new TransferObject();
            var result = await _service.GetOrderDetails(headerCode);

            if (_service.Status)
            {
                transferObject.Data = result;
            }
            else
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.GetMessage("0001", _service);
            }

            return Ok(transferObject);
        }

        /// <summary>
        /// Get order history by header code
        /// </summary>
        [HttpGet("GetHistory/{headerCode}")]
        [CustomAuthorize(Right = Rights.PO.View)]
        public async Task<IActionResult> GetHistory([FromRoute] string headerCode)
        {
            var transferObject = new TransferObject();
            var result = await _service.GetOrderHistory(headerCode);

            if (_service.Status)
            {
                transferObject.Data = result;
            }
            else
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.GetMessage("0001", _service);
            }

            return Ok(transferObject);
        }
    }
}
