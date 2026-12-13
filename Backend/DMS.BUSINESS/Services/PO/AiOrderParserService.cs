using Common;
using DMS.BUSINESS.Common;
using DMS.BUSINESS.Common.Helpers;
using DMS.BUSINESS.Dtos.PO;
using DMS.BUSINESS.Services.MD;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace DMS.BUSINESS.Services.PO
{
    public interface IAiOrderParserService
    {
        bool Status { get; }
        MessageObject MessageObject { get; }
        Task<ParsedOrderResultDto?> ParseOrderTextAsync(string rawText, CancellationToken cancellationToken = default);
    }

    public partial class AiOrderParserService : IAiOrderParserService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AiOrderParserService> _logger;
        private readonly ICustomerService _customerService;
        private readonly IStorageService _storageService;
        private readonly IProductListService _productListService;
        private readonly IUnLoadPointService _unLoadPointService;
        private readonly ITransportVehicleService _transportVehicleService;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
            NumberHandling = JsonNumberHandling.AllowReadingFromString
        };

        public bool Status { get; private set; } = true;
        public MessageObject MessageObject { get; } = new();

        public AiOrderParserService(
            IHttpClientFactory httpClientFactory,
            IConfiguration configuration,
            ILogger<AiOrderParserService> logger,
            ICustomerService customerService,
            IStorageService storageService,
            IProductListService productListService,
            IUnLoadPointService unLoadPointService,
            ITransportVehicleService transportVehicleService)
        {
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
            _logger = logger;
            _customerService = customerService;
            _storageService = storageService;
            _productListService = productListService;
            _unLoadPointService = unLoadPointService;
            _transportVehicleService = transportVehicleService;
        }

        public async Task<ParsedOrderResultDto?> ParseOrderTextAsync(string rawText, CancellationToken cancellationToken = default)
        {
            Status = true;
            MessageObject.Code = string.Empty;
            MessageObject.Message = string.Empty;
            MessageObject.MessageDetail = string.Empty;

            if (string.IsNullOrWhiteSpace(rawText))
            {
                return Fail("Vui lòng nhập nội dung tin nhắn đặt hàng cần bóc tách.");
            }

            var apiKey = _configuration["OpenRouter:ApiKey"]?.Trim();
            if (string.IsNullOrWhiteSpace(apiKey))
            {
                return Fail("Chưa cấu hình OpenRouter:ApiKey. Vui lòng thiết lập API Key trong User Secrets hoặc biến môi trường OpenRouter__ApiKey.");
            }

            var baseUrl = (_configuration["OpenRouter:BaseUrl"] ?? "https://openrouter.ai/api/v1").TrimEnd('/');
            var model = _configuration["OpenRouter:Model"] ?? "deepseek/deepseek-chat";
            var timeoutSeconds = int.TryParse(_configuration["OpenRouter:TimeoutSeconds"], out var ts) && ts > 0 ? ts : 30;

            AiExtractedOrderDto? extracted;
            try
            {
                extracted = await CallOpenRouterAsync(baseUrl, apiKey, model, timeoutSeconds, rawText.Trim(), cancellationToken);
            }
            catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                return Fail($"Kết nối tới AI OpenRouter bị quá thời gian ({timeoutSeconds}s). Vui lòng thử lại.");
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(ex, "HTTP error calling OpenRouter");
                return Fail("Không thể kết nối tới dịch vụ AI OpenRouter. Vui lòng kiểm tra mạng hoặc cấu hình.");
            }
            catch (InvalidOperationException ex)
            {
                return Fail(ex.Message);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error in AiOrderParserService");
                return Fail("Có lỗi xảy ra khi AI phân tích đơn hàng. Vui lòng thử lại.");
            }

            if (extracted == null)
            {
                return Fail("AI không trả về dữ liệu hợp lệ.");
            }

            return await ResolveMasterDataAsync(extracted);
        }

        private async Task<AiExtractedOrderDto?> CallOpenRouterAsync(
            string baseUrl,
            string apiKey,
            string model,
            int timeoutSeconds,
            string rawText,
            CancellationToken cancellationToken)
        {
            using var client = _httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(timeoutSeconds);

            var today = DateTime.Now.ToString("yyyy-MM-dd");
            var systemPrompt =
                $"Bạn là trợ lý AI bóc tách đơn đặt hàng B2B (khí gas LPG, xi măng, vật liệu xây dựng) tại Việt Nam. Ngày hiện tại là {today}. " +
                "Hãy trích xuất thông tin từ tin nhắn chat tự do và trả về DUY NHẤT một JSON object hợp lệ với cấu trúc chính xác sau:\n" +
                "{\n" +
                "  \"customerName\": string | null,\n" +
                "  \"unloadPointName\": string | null, // địa điểm/bãi dỡ hàng/công trình nếu có\n" +
                "  \"storageName\": string | null, // kho xuất hàng nếu có\n" +
                "  \"vehicleName\": string | null, // biển số hoặc tên/loại xe vận tải (ví dụ 'xe bồn Hino 18 tấn') nếu có\n" +
                "  \"deliveryDate\": string | null, // định dạng YYYY-MM-DD nếu có đề cập ngày giao (ví dụ 'mai' -> ngày mai, 'hôm nay' -> hôm nay), ngược lại null\n" +
                "  \"representative\": string | null, // tên người đại diện nhận hàng nếu có\n" +
                "  \"phone\": string | null, // số điện thoại liên hệ nếu có\n" +
                "  \"note\": string | null,\n" +
                "  \"items\": [\n" +
                "    { \"productName\": string, \"quantity\": number, \"unit\": string | null }\n" +
                "  ]\n" +
                "}\n" +
                "Quy tắc:\n" +
                "- Chỉ trả về JSON object, không thêm giải thích hay văn bản ngoài JSON.\n" +
                "- Nếu không tìm thấy thông tin trường nào thì để null (hoặc [] cho items).\n" +
                "- Số lượng phải là kiểu số (number).";

            var requestBody = new
            {
                model,
                temperature = 0.1,
                response_format = new { type = "json_object" },
                messages = new[]
                {
                    new { role = "system", content = systemPrompt },
                    new { role = "user", content = rawText }
                }
            };

            using var request = new HttpRequestMessage(HttpMethod.Post, $"{baseUrl}/chat/completions");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
            request.Headers.TryAddWithoutValidation("HTTP-Referer", "https://smo-enterprise-system.local");
            request.Headers.TryAddWithoutValidation("X-Title", "B2B-DOMS AI Order Parser");
            request.Content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");

            using var response = await client.SendAsync(request, cancellationToken);
            var responseText = await response.Content.ReadAsStringAsync(cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("OpenRouter returned {StatusCode}: {Body}", (int)response.StatusCode, responseText);
                var errorDetail = TryExtractOpenRouterError(responseText);
                throw new InvalidOperationException(
                    $"OpenRouter trả về lỗi ({(int)response.StatusCode}){(string.IsNullOrWhiteSpace(errorDetail) ? "" : $": {errorDetail}")}.");
            }

            using var doc = JsonDocument.Parse(responseText);
            if (!doc.RootElement.TryGetProperty("choices", out var choices) || choices.GetArrayLength() == 0)
            {
                throw new InvalidOperationException("Phản hồi từ AI không chứa kết quả choices.");
            }

            var content = choices[0].GetProperty("message").GetProperty("content").GetString();
            if (string.IsNullOrWhiteSpace(content))
            {
                throw new InvalidOperationException("Nội dung phản hồi từ AI bị rỗng.");
            }

            var cleanedJson = StripMarkdownJsonFence(content);
            try
            {
                return JsonSerializer.Deserialize<AiExtractedOrderDto>(cleanedJson, JsonOptions);
            }
            catch (JsonException ex)
            {
                _logger.LogWarning(ex, "Failed to parse AI JSON content: {Content}", content);
                throw new InvalidOperationException("AI trả về định dạng JSON không hợp lệ. Vui lòng thử lại.");
            }
        }

        private async Task<ParsedOrderResultDto> ResolveMasterDataAsync(AiExtractedOrderDto extracted)
        {
            var result = MapExtractedToResult(extracted);

            var activeFilter = new BaseMdFilter { IsActive = true };
            var customers = await _customerService.GetAll(activeFilter) ?? [];
            var storages = await _storageService.GetAll(activeFilter) ?? [];
            var products = await _productListService.GetAll(activeFilter) ?? [];
            var vehicles = await _transportVehicleService.GetAll(activeFilter) ?? [];

            if (!string.IsNullOrWhiteSpace(result.RawCustomerName))
            {
                var (customerMatch, customerConf) = VietnameseFuzzyMatcher.FindBestMatch(
                    result.RawCustomerName,
                    customers,
                    c => [c.CustomerCode, c.ShortName, c.FullName],
                    minThreshold: 0.45);

                result.CustomerConfidence = customerConf;
                if (customerMatch != null)
                {
                    result.CustomerCode = customerMatch.CustomerCode;
                    result.CustomerName = customerMatch.FullName ?? customerMatch.ShortName ?? result.RawCustomerName;
                    if (customerConf < 0.7)
                    {
                        result.Warnings.Add($"Khách hàng '{result.RawCustomerName}' khớp với '{result.CustomerName}' ở mức trung bình ({customerConf:P0}), vui lòng kiểm tra lại.");
                    }
                }
                else
                {
                    result.Warnings.Add($"Không tìm thấy khách hàng phù hợp với '{result.RawCustomerName}' trong danh mục.");
                }
            }

            if (!string.IsNullOrWhiteSpace(result.RawUnloadPointName))
            {
                var unloadPoints = await _unLoadPointService.GetAll(new UnLoadPointMdFilter
                {
                    IsActive = true,
                    CustomerId = result.CustomerCode
                }) ?? [];

                var (unloadMatch, unloadConf) = VietnameseFuzzyMatcher.FindBestMatch(
                    result.RawUnloadPointName,
                    unloadPoints,
                    u => [u.Code, u.Name],
                    minThreshold: 0.45);

                result.UnloadPointConfidence = unloadConf;
                if (unloadMatch != null)
                {
                    result.UnloadPointCode = unloadMatch.Code;
                    result.UnloadPointName = unloadMatch.Name;
                    if (unloadConf < 0.7)
                    {
                        result.Warnings.Add($"Điểm dỡ hàng '{result.RawUnloadPointName}' khớp với '{result.UnloadPointName}' ({unloadConf:P0}), vui lòng kiểm tra lại.");
                    }
                }
                else
                {
                    result.Warnings.Add($"Không tìm thấy điểm dỡ hàng phù hợp với '{result.RawUnloadPointName}'.");
                }
            }

            if (!string.IsNullOrWhiteSpace(result.RawStorageName))
            {
                var (storageMatch, storageConf) = VietnameseFuzzyMatcher.FindBestMatch(
                    result.RawStorageName,
                    storages,
                    s => [s.Code, s.Name],
                    minThreshold: 0.45);

                result.StorageConfidence = storageConf;
                if (storageMatch != null)
                {
                    result.StorageCode = storageMatch.Code;
                    result.StorageName = storageMatch.Name;
                    if (storageConf < 0.7)
                    {
                        result.Warnings.Add($"Kho '{result.RawStorageName}' khớp với '{result.StorageName}' ở mức trung bình ({storageConf:P0}), vui lòng kiểm tra lại.");
                    }
                }
                else
                {
                    result.Warnings.Add($"Không tìm thấy kho xuất hàng phù hợp với '{result.RawStorageName}'.");
                }
            }

            if (!string.IsNullOrWhiteSpace(result.RawVehicleName))
            {
                var (vehicleMatch, vehicleConf) = VietnameseFuzzyMatcher.FindBestMatch(
                    result.RawVehicleName,
                    vehicles,
                    v => [v.Code, v.Name, v.TransportTypeName],
                    minThreshold: 0.45);

                result.VehicleConfidence = vehicleConf;
                if (vehicleMatch != null)
                {
                    result.VehicleCode = vehicleMatch.Code;
                    result.VehicleName = vehicleMatch.Name;
                    if (vehicleConf < 0.7)
                    {
                        result.Warnings.Add($"Phương tiện '{result.RawVehicleName}' khớp với '{result.VehicleName}' ({vehicleConf:P0}), vui lòng kiểm tra lại.");
                    }
                }
                else
                {
                    result.Warnings.Add($"Không tìm thấy phương tiện vận tải phù hợp với '{result.RawVehicleName}'.");
                }
            }

            foreach (var item in result.Items)
            {
                var (productMatch, productConf) = VietnameseFuzzyMatcher.FindBestMatch(
                    item.RawProductName,
                    products,
                    p => [p.Code, p.Name],
                    minThreshold: 0.45);

                item.Confidence = productConf;
                if (productMatch != null)
                {
                    item.MaterialCode = productMatch.Code;
                    item.MaterialName = productMatch.Name;
                    item.UnitCode = productMatch.Unit;
                    item.UnitName = productMatch.UnitProductName ?? productMatch.Unit;
                    item.IsMatched = true;

                    if (productConf < 0.7)
                    {
                        result.Warnings.Add($"Mặt hàng '{item.RawProductName}' khớp với '{item.MaterialName}' ({productConf:P0}), vui lòng kiểm tra lại.");
                    }
                }
                else
                {
                    item.IsMatched = false;
                    result.UnmatchedItems.Add(item.RawProductName);
                    result.Warnings.Add($"Không tìm thấy mặt hàng '{item.RawProductName}' trong danh mục sản phẩm.");
                }
            }

            return result;
        }

        protected virtual ParsedOrderResultDto MapExtractedToResult(AiExtractedOrderDto extracted)
        {
            var result = new ParsedOrderResultDto
            {
                RawCustomerName = extracted.CustomerName?.Trim(),
                CustomerName = extracted.CustomerName?.Trim(),
                RawUnloadPointName = extracted.UnloadPointName?.Trim(),
                UnloadPointName = extracted.UnloadPointName?.Trim(),
                RawStorageName = extracted.StorageName?.Trim(),
                StorageName = extracted.StorageName?.Trim(),
                RawVehicleName = extracted.VehicleName?.Trim(),
                VehicleName = extracted.VehicleName?.Trim(),
                DeliveryDate = extracted.DeliveryDate?.Trim(),
                Representative = extracted.Representative?.Trim(),
                Phone = extracted.Phone?.Trim(),
                Note = extracted.Note?.Trim(),
                Items = extracted.Items
                    .Where(i => !string.IsNullOrWhiteSpace(i.ProductName) && i.Quantity > 0)
                    .Select(i => new ParsedOrderItemDto
                    {
                        RawProductName = i.ProductName.Trim(),
                        MaterialName = i.ProductName.Trim(),
                        UnitName = i.Unit?.Trim(),
                        Quantity = i.Quantity,
                        IsMatched = false
                    })
                    .ToList()
            };

            return result;
        }

        private static string StripMarkdownJsonFence(string content)
        {
            var trimmed = content.Trim();
            var match = MarkdownFenceRegex().Match(trimmed);
            if (match.Success)
            {
                return match.Groups[1].Value.Trim();
            }

            var firstBrace = trimmed.IndexOf('{');
            var lastBrace = trimmed.LastIndexOf('}');
            if (firstBrace >= 0 && lastBrace > firstBrace)
            {
                return trimmed[firstBrace..(lastBrace + 1)];
            }

            return trimmed;
        }

        private static string? TryExtractOpenRouterError(string body)
        {
            try
            {
                using var doc = JsonDocument.Parse(body);
                if (doc.RootElement.TryGetProperty("error", out var err) &&
                    err.TryGetProperty("message", out var msg))
                {
                    return msg.GetString();
                }
            }
            catch
            {
                // Ignore non-JSON error body
            }
            return null;
        }

        private ParsedOrderResultDto? Fail(string message)
        {
            Status = false;
            MessageObject.Code = "400";
            MessageObject.Message = message;
            return null;
        }

        [GeneratedRegex(@"^```(?:json)?\s*([\s\S]*?)\s*```$", RegexOptions.IgnoreCase)]
        private static partial Regex MarkdownFenceRegex();
    }
}
