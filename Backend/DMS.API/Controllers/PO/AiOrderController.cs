using Common;
using DMS.API.AppCode.Attribute;
using DMS.API.AppCode.Enum;
using DMS.BUSINESS.Dtos.PO;
using DMS.BUSINESS.Services.PO;
using DMS.COMMON.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DMS.API.Controllers.PO
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class AiOrderController : ControllerBase
    {
        private readonly IAiOrderParserService _aiOrderParserService;

        public AiOrderController(IAiOrderParserService aiOrderParserService)
        {
            _aiOrderParserService = aiOrderParserService;
        }

        [HttpPost("ParseText")]
        [CustomAuthorize(Right = Rights.PO.Create)]
        public async Task<IActionResult> ParseText([FromBody] ParseOrderTextRequestDto request, CancellationToken cancellationToken)
        {
            var transferObject = new TransferObject();

            if (request == null || string.IsNullOrWhiteSpace(request.RawText))
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Message = "Vui lòng nhập nội dung tin nhắn cần bóc tách.";
                return Ok(transferObject);
            }

            var result = await _aiOrderParserService.ParseOrderTextAsync(request.RawText, cancellationToken);
            if (_aiOrderParserService.Status && result != null)
            {
                transferObject.Status = true;
                transferObject.Data = result;
                transferObject.MessageObject.MessageType = MessageType.Success;
                transferObject.MessageObject.Message = "Bóc tách đơn hàng bằng AI thành công.";
            }
            else
            {
                transferObject.Status = false;
                transferObject.MessageObject.MessageType = MessageType.Error;
                transferObject.MessageObject.Code = _aiOrderParserService.MessageObject.Code;
                transferObject.MessageObject.Message = !string.IsNullOrWhiteSpace(_aiOrderParserService.MessageObject.Message)
                    ? _aiOrderParserService.MessageObject.Message
                    : "Không thể bóc tách đơn hàng từ nội dung đã nhập.";
            }

            return Ok(transferObject);
        }
    }
}
