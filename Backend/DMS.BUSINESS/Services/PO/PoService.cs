using AutoMapper;
using Common;
using DMS.BUSINESS.Common;
using DMS.BUSINESS.Dtos.PO;
using DMS.BUSINESS.Services.MD;
using DMS.CORE;
using DMS.CORE.Entities.AD;
using DMS.CORE.Entities.MD;
using DMS.CORE.Entities.MD.Attributes;
using DMS.CORE.Entities.PO;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Security.Claims;
using System.Text.Json;
using System.Threading.Tasks;

namespace DMS.BUSINESS.Services.PO
{
    public interface IPoService : IGenericService<TblPoHhk, PoHhkDto>
    {
        Task<PoHhkDto> CreateOrder(PoHhkCreateDto createDto);
        Task<PoHhkDto?> UpdateOrder(PoHhkUpdateDto updateDto);
        Task<PoHhkDto?> CancelOrder(string code, PoHhkCancelDto cancelDto, string? cancelBy);
        Task<PoHhkDto?> ApproveOrder(PoHhkApproveDto approveDto, string? approveBy);
        Task<PoHhkDto?> RejectOrder(PoHhkRejectDto rejectDto, string? rejectBy);
        Task<PoHhkDto?> ConfirmDelivery(PoHhkConfirmDeliveryDto deliveryDto, string? deliveryBy);
        Task<PoHhkDto> GetOrderByCode(string code);
        Task<IList<PoHhkDto>> GetAllOrders(BaseFilter filter);
        Task<IList<PoHhkDetailDto>> GetOrderDetails(string headerCode);
        Task<IList<PoHhkHistoryDto>> GetOrderHistory(string headerCode);
        Task<PagedResponseDto> Search(PoSearchFilter filter);
    }

    public class PoService : GenericService<TblPoHhk, PoHhkDto>, IPoService
    {
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ITransportVehicleService _transportVehicleService;

        public PoService(
            AppDbContext dbContext,
            IMapper mapper,
            IHttpContextAccessor httpContextAccessor,
            ITransportVehicleService transportVehicleService) : base(dbContext, mapper)
        {
            _httpContextAccessor = httpContextAccessor;
            _transportVehicleService = transportVehicleService;
        }

        private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

        private PoHhkDto? FailValidation(string message, string code = "400")
        {
            Status = false;
            MessageObject.Code = code;
            MessageObject.Message = message;
            return null;
        }

        private PoHhkDto? FailConcurrencyConflict()
        {
            _dbContext.ChangeTracker.Clear();
            Status = false;
            MessageObject.Code = "409";
            MessageObject.Message = "Dữ liệu đơn hàng hoặc tồn kho vừa được người khác cập nhật, vui lòng tải lại dữ liệu mới nhất.";
            return null;
        }

        private void ApplyRowVersionIfProvided(TblPoHhk order, byte[]? rowVersion)
        {
            if (rowVersion != null && rowVersion.Length > 0)
            {
                _dbContext.Entry(order).Property(x => x.RowVersion).OriginalValue = rowVersion;
            }
        }

        private void AddInventoryOutboxEvent(
            string eventType,
            string storageCode,
            string materialCode,
            string orderCode,
            decimal deltaTotal,
            decimal deltaHold,
            TblMdInventory inventory,
            string? actor,
            DateTime occurredOn)
        {
            var payload = JsonSerializer.Serialize(new
            {
                StorageCode = storageCode,
                MaterialCode = materialCode,
                OrderCode = orderCode,
                DeltaTotalQuantity = deltaTotal,
                DeltaHoldQuantity = deltaHold,
                inventory.TotalQuantity,
                inventory.HoldQuantity,
                inventory.AvailableQuantity,
                Actor = actor,
                OccurredOn = occurredOn
            });

            _dbContext.TblSysOutboxMessage.Add(new TblSysOutboxMessage
            {
                Id = Guid.NewGuid(),
                EventType = eventType,
                AggregateType = "INV",
                AggregateId = $"{storageCode}:{materialCode}",
                Payload = payload,
                OccurredOn = occurredOn,
                RetryCount = 0,
                Status = "Pending"
            });
        }

        private void AddOutboxEvent(string eventType, TblPoHhk order, string? actor, DateTime occurredOn, object? extraData = null)
        {
            var payload = JsonSerializer.Serialize(new
            {
                order.Code,
                order.CustomerCode,
                order.CustomerName,
                order.Status,
                order.StorageCode,
                order.VehicleCode,
                Actor = actor,
                OccurredOn = occurredOn,
                Extra = extraData
            });

            _dbContext.TblSysOutboxMessage.Add(new TblSysOutboxMessage
            {
                Id = Guid.NewGuid(),
                EventType = eventType,
                AggregateType = "PO",
                AggregateId = order.Code,
                Payload = payload,
                OccurredOn = occurredOn,
                RetryCount = 0,
                Status = "Pending"
            });
        }

        /// <summary>
        /// Trả về danh sách CustomerCode được phép truy cập nếu tài khoản thuộc nhóm CUSTOMER; null nếu là nhân viên nội bộ/admin.
        /// </summary>
        private async Task<List<string>?> GetScopedCustomerCodesAsync()
        {
            var userName = _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Name)?.Value;
            if (string.IsNullOrWhiteSpace(userName))
            {
                return null;
            }

            var account = await _dbContext.TblAdAccount
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.UserName == userName);

            if (account == null || !string.Equals(account.AccountType, "CUSTOMER", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            return await _dbContext.TblAdAccountCustomer
                .AsNoTracking()
                .Where(x => x.UserName == userName && x.IsActive != false)
                .Select(x => x.CustomerCode)
                .Distinct()
                .ToListAsync();
        }

        private sealed record ValidatedOrderContext(
            TblMdCustomer Customer,
            string? VehicleCode,
            bool IsOverCreditLimit,
            string? CreditWarningMessage);

        private async Task<ValidatedOrderContext?> ValidateOrderPayloadAsync(
            string? rawCustomerCode,
            DateTime? deliveryDate,
            string? rawVehicleCode,
            IList<PoHhkDetailItemDto>? items,
            string scopeErrorMessage)
        {
            var customerCode = Clean(rawCustomerCode);
            var scopedCustomers = await GetScopedCustomerCodesAsync();
            if (scopedCustomers != null &&
                (string.IsNullOrWhiteSpace(customerCode) || !scopedCustomers.Contains(customerCode)))
            {
                FailValidation(scopeErrorMessage, "403");
                return null;
            }

            if (string.IsNullOrWhiteSpace(customerCode))
            {
                FailValidation("Vui lòng chọn khách hàng.");
                return null;
            }

            var customer = await _dbContext.TblMdCustomer
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.CustomerCode == customerCode);

            if (customer == null || customer.IsActive == false)
            {
                FailValidation($"Khách hàng '{customerCode}' không tồn tại hoặc đã ngưng hoạt động.");
                return null;
            }

            if (items == null || items.Count == 0)
            {
                FailValidation("Danh sách mặt hàng chi tiết không được để trống.");
                return null;
            }

            var seenMaterials = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var item in items)
            {
                var matCode = Clean(item.MaterialCode);
                var unitCode = Clean(item.UnitCode);
                if (string.IsNullOrWhiteSpace(matCode))
                {
                    FailValidation("Mã sản phẩm trong danh sách chi tiết không được để trống.");
                    return null;
                }
                if (string.IsNullOrWhiteSpace(unitCode))
                {
                    FailValidation($"Đơn vị tính của sản phẩm '{matCode}' không được để trống.");
                    return null;
                }
                if (item.Quantity <= 0)
                {
                    FailValidation($"Số lượng đặt của sản phẩm '{matCode}' phải lớn hơn 0.");
                    return null;
                }
                if (!seenMaterials.Add(matCode))
                {
                    FailValidation($"Sản phẩm '{matCode}' bị trùng lặp trong danh sách chi tiết.");
                    return null;
                }
            }

            var requestedMaterialCodes = seenMaterials.ToList();
            var activeMaterials = await _dbContext.TblMdProductList
                .AsNoTracking()
                .Where(p => requestedMaterialCodes.Contains(p.Code) && p.IsActive != false)
                .Select(p => p.Code)
                .ToListAsync();

            var missingOrInactive = requestedMaterialCodes
                .FirstOrDefault(code => !activeMaterials.Contains(code, StringComparer.OrdinalIgnoreCase));
            if (missingOrInactive != null)
            {
                FailValidation($"Sản phẩm '{missingOrInactive}' không tồn tại hoặc đang ngưng hoạt động.");
                return null;
            }

            if (!deliveryDate.HasValue)
            {
                FailValidation("Vui lòng chọn ngày hẹn giao.");
                return null;
            }

            if (deliveryDate.Value.Date < DateTime.Today)
            {
                FailValidation("Ngày hẹn giao không được nhỏ hơn ngày hiện tại.");
                return null;
            }

            var totalWeight = items.Sum(x => x.Quantity);
            var vehicleCode = Clean(rawVehicleCode);
            if (!string.IsNullOrWhiteSpace(vehicleCode))
            {
                var payloadResult = await _transportVehicleService.ValidatePayload(vehicleCode, totalWeight);
                if (!payloadResult.IsValid)
                {
                    FailValidation(payloadResult.Message);
                    return null;
                }
            }

            var orderAmount = items.Sum(x => x.Quantity * (x.UnitPrice ?? 0m));
            var projectedDebt = customer.CurrentDebt + orderAmount;
            var isOverCreditLimit = customer.CreditLimit > 0 && projectedDebt > customer.CreditLimit;
            string? creditWarningMessage = null;
            if (isOverCreditLimit)
            {
                creditWarningMessage =
                    $"Khách hàng {customer.CustomerCode} vượt hạn mức công nợ (Nợ hiện tại: {customer.CurrentDebt:N0}, Giá trị đơn: {orderAmount:N0}, Hạn mức: {customer.CreditLimit:N0}).";
            }

            return new ValidatedOrderContext(customer, vehicleCode, isOverCreditLimit, creditWarningMessage);
        }

        private async Task<(string? TransportTypeCode, string? VehicleInfo, string VehicleUnit)> ResolveVehicleAndTransportAsync(
            string? vehicleCode,
            string? rawTransportType,
            string? rawVehicleInfo,
            string? rawVehicleUnit)
        {
            var transportTypeCode = Clean(rawTransportType);
            var vehicleInfo = Clean(rawVehicleInfo);
            TblMdTransportType? transportType = null;

            if (!string.IsNullOrEmpty(vehicleCode) && (string.IsNullOrEmpty(transportTypeCode) || string.IsNullOrEmpty(vehicleInfo)))
            {
                var vehicle = await _dbContext.TblMdTransportVehicle
                    .AsNoTracking()
                    .FirstOrDefaultAsync(v => v.Code == vehicleCode);
                if (vehicle != null)
                {
                    transportTypeCode ??= Clean(vehicle.Type);
                    vehicleInfo ??= Clean(vehicle.Name);
                }
            }

            if (!string.IsNullOrEmpty(transportTypeCode))
            {
                transportType = await _dbContext.TblMdTransportType
                    .AsNoTracking()
                    .FirstOrDefaultAsync(t => t.Code == transportTypeCode);
            }

            var vehicleUnit = string.IsNullOrEmpty(Clean(rawVehicleUnit))
                ? (transportType?.Name ?? string.Empty)
                : Clean(rawVehicleUnit)!;

            return (transportTypeCode, vehicleInfo, vehicleUnit);
        }

        /// <summary>
        /// Create a new order with details and initial history record
        /// </summary>
        public async Task<PoHhkDto> CreateOrder(PoHhkCreateDto createDto)
        {
            try
            {
                if (createDto == null)
                {
                    return FailValidation("Dữ liệu tạo đơn hàng không hợp lệ.");
                }

                var ctx = await ValidateOrderPayloadAsync(
                    createDto.CustomerCode,
                    createDto.DeliveryDate,
                    createDto.VehicleCode,
                    createDto.Items,
                    "Bạn không có quyền tạo đơn hàng cho khách hàng này.");
                if (ctx == null)
                {
                    return null;
                }

                var customer = ctx.Customer;
                var vehicleCode = ctx.VehicleCode;
                var isOverCreditLimit = ctx.IsOverCreditLimit;
                var creditWarningMessage = ctx.CreditWarningMessage;

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    // Generate unique order code using SQL Sequence (thread-safe)
                    var orderCode = await GenerateOrderCode();
                    var now = DateTime.Now;

                    var (transportTypeCode, vehicleInfo, vehicleUnit) = await ResolveVehicleAndTransportAsync(
                        vehicleCode,
                        createDto.TransportType,
                        createDto.VehicleInfo,
                        createDto.VehicleUnit);

                    var header = new TblPoHhk
                    {
                        Code = orderCode,
                        CustomerCode = customer.CustomerCode,
                        CustomerName = Clean(createDto.CustomerName) ?? customer.FullName,
                        OrderDate = createDto.OrderDate ?? now,
                        DeliveryDate = createDto.DeliveryDate!.Value,
                        ReceiptDate = createDto.ReceiptDate,
                        TransportType = transportTypeCode,
                        VehicleCode = vehicleCode,
                        VehicleInfo = vehicleInfo,
                        VehicleUnit = vehicleUnit,
                        StorageCode = Clean(createDto.StorageCode),
                        StorageName = Clean(createDto.StorageName),
                        Representative = Clean(createDto.Representative),
                        Email = Clean(createDto.Email) ?? customer.Email,
                        Phone = Clean(createDto.Phone) ?? customer.Phone,
                        Note = Clean(createDto.Note),
                        Status = "1", // Khởi tạo
                    };

                    _dbContext.TblPoHhk.Add(header);
                    await _dbContext.SaveChangesAsync();

                    // 2. Create detail records (T_PO_HHK_DETAIL)
                    var createdItems = new List<PoHhkDetailItemDto>();
                    var indexedItems = createDto.Items.Select((it, i) => new { it, idx = i + 1 });
                    foreach (var entry in indexedItems)
                    {
                        var item = entry.it;
                        var matCode = Clean(item.MaterialCode)!;
                        var unitCode = Clean(item.UnitCode)!;
                        var numberItem = item.NumberItem ?? entry.idx;

                        var detail = new TblPoHhkDetail
                        {
                            HeaderCode = orderCode,
                            MaterialCode = matCode,
                            NumberItem = numberItem,
                            Quantity = item.Quantity,
                            ApproveQuantity = 0,
                            RealQuantity = 0,
                            UnitCode = unitCode,
                        };

                        _dbContext.TblPoHhkDetail.Add(detail);
                        createdItems.Add(new PoHhkDetailItemDto
                        {
                            MaterialCode = matCode,
                            NumberItem = numberItem,
                            Quantity = item.Quantity,
                            UnitCode = unitCode,
                            UnitPrice = item.UnitPrice
                        });
                    }

                    await _dbContext.SaveChangesAsync();

                    // 3. Create initial history record (T_PO_HHK_HISTORY)
                    var history = new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = orderCode,
                        Status = "1", // Khởi tạo
                        Notes = isOverCreditLimit
                            ? $"Đơn hàng được tạo mới. Cảnh báo công nợ: {creditWarningMessage}"
                            : "Đơn hàng được tạo mới",
                        StatusDate = now,
                    };

                    var actor = Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name) ?? "SYSTEM";
                    _dbContext.TblPoHhkHistory.Add(history);
                    AddOutboxEvent("OrderCreated", header, actor, now);
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoHhkDto>(header);
                    resultDto.Items = createdItems;
                    resultDto.IsOverCreditLimit = isOverCreditLimit;
                    resultDto.CreditWarningMessage = creditWarningMessage;
                    return resultDto;
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi tạo đơn hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Update an existing order (only allowed when status is 1: Khởi tạo or 5: Bị từ chối)
        /// </summary>
        public async Task<PoHhkDto?> UpdateOrder(PoHhkUpdateDto updateDto)
        {
            try
            {
                var code = Clean(updateDto?.Code);
                if (updateDto == null || string.IsNullOrWhiteSpace(code))
                {
                    return FailValidation("Mã đơn hàng cần cập nhật không hợp lệ.");
                }

                var order = await _dbContext.TblPoHhk.FirstOrDefaultAsync(x => x.Code == code);
                if (order == null)
                {
                    return FailValidation($"Không tìm thấy đơn hàng '{code}'.", "404");
                }

                // Kiểm tra Row-level Scope trên đơn hàng hiện tại
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null &&
                    (string.IsNullOrWhiteSpace(order.CustomerCode) || !scopedCustomers.Contains(order.CustomerCode)))
                {
                    return FailValidation("Bạn không có quyền cập nhật đơn hàng này.", "403");
                }

                if (order.Status != "1" && order.Status != "5")
                {
                    return FailValidation(
                        $"Chỉ được phép chỉnh sửa đơn hàng ở trạng thái Khởi tạo hoặc Bị từ chối (trạng thái hiện tại: {order.Status}).");
                }

                var ctx = await ValidateOrderPayloadAsync(
                    Clean(updateDto.CustomerCode) ?? order.CustomerCode,
                    updateDto.DeliveryDate,
                    updateDto.VehicleCode,
                    updateDto.Items,
                    "Bạn không có quyền gán đơn hàng cho khách hàng này.");
                if (ctx == null)
                {
                    return null;
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name) ?? "SYSTEM";
                    ApplyRowVersionIfProvided(order, updateDto.RowVersion);
                    var (transportTypeCode, vehicleInfo, vehicleUnit) = await ResolveVehicleAndTransportAsync(
                        ctx.VehicleCode,
                        updateDto.TransportType,
                        updateDto.VehicleInfo,
                        updateDto.VehicleUnit);

                    order.CustomerCode = ctx.Customer.CustomerCode;
                    order.CustomerName = Clean(updateDto.CustomerName) ?? ctx.Customer.FullName;
                    order.OrderDate = updateDto.OrderDate ?? order.OrderDate;
                    order.DeliveryDate = updateDto.DeliveryDate!.Value;
                    order.ReceiptDate = updateDto.ReceiptDate;
                    order.TransportType = transportTypeCode;
                    order.VehicleCode = ctx.VehicleCode;
                    order.VehicleInfo = vehicleInfo;
                    order.VehicleUnit = vehicleUnit;
                    order.StorageCode = Clean(updateDto.StorageCode);
                    order.StorageName = Clean(updateDto.StorageName);
                    order.Representative = Clean(updateDto.Representative);
                    order.Email = Clean(updateDto.Email) ?? ctx.Customer.Email;
                    order.Phone = Clean(updateDto.Phone) ?? ctx.Customer.Phone;
                    order.Note = Clean(updateDto.Note);

                    var wasRejected = order.Status == "5";
                    if (wasRejected)
                    {
                        order.Status = "1"; // Đưa về Khởi tạo để có thể gửi/duyệt lại
                    }

                    // Đồng bộ lại danh sách chi tiết T_PO_HHK_DETAIL
                    var existingDetails = await _dbContext.TblPoHhkDetail
                        .Where(d => d.HeaderCode == code)
                        .ToListAsync();
                    if (existingDetails.Count > 0)
                    {
                        _dbContext.TblPoHhkDetail.RemoveRange(existingDetails);
                        await _dbContext.SaveChangesAsync();
                    }

                    var updatedItems = new List<PoHhkDetailItemDto>();
                    var indexedItems = updateDto.Items.Select((it, i) => new { it, idx = i + 1 });
                    foreach (var entry in indexedItems)
                    {
                        var item = entry.it;
                        var matCode = Clean(item.MaterialCode)!;
                        var unitCode = Clean(item.UnitCode)!;
                        var numberItem = item.NumberItem ?? entry.idx;

                        var detail = new TblPoHhkDetail
                        {
                            HeaderCode = code,
                            MaterialCode = matCode,
                            NumberItem = numberItem,
                            Quantity = item.Quantity,
                            ApproveQuantity = 0,
                            RealQuantity = 0,
                            UnitCode = unitCode,
                        };

                        _dbContext.TblPoHhkDetail.Add(detail);
                        updatedItems.Add(new PoHhkDetailItemDto
                        {
                            MaterialCode = matCode,
                            NumberItem = numberItem,
                            Quantity = item.Quantity,
                            UnitCode = unitCode,
                            UnitPrice = item.UnitPrice
                        });
                    }

                    await _dbContext.SaveChangesAsync();

                    // Ghi lịch sử cập nhật vào T_PO_HHK_HISTORY
                    var baseNote = wasRejected
                        ? "Cập nhật lại đơn hàng sau khi bị từ chối"
                        : "Cập nhật thông tin đơn hàng";
                    var history = new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = code,
                        Status = order.Status ?? "1",
                        Notes = ctx.IsOverCreditLimit
                            ? $"{baseNote}. Cảnh báo công nợ: {ctx.CreditWarningMessage}"
                            : baseNote,
                        StatusDate = now,
                    };

                    _dbContext.TblPoHhkHistory.Add(history);
                    AddOutboxEvent("OrderUpdated", order, Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name) ?? "SYSTEM", now);
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoHhkDto>(order);
                    resultDto.Items = updatedItems;
                    resultDto.IsOverCreditLimit = ctx.IsOverCreditLimit;
                    resultDto.CreditWarningMessage = ctx.CreditWarningMessage;
                    return resultDto;
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi cập nhật đơn hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Cancel an order (allowed when status is 1, 2, 3, or 5) with mandatory cancel reason
        /// </summary>
        public async Task<PoHhkDto?> CancelOrder(string code, PoHhkCancelDto cancelDto, string? cancelBy)
        {
            try
            {
                var orderCode = Clean(code);
                if (string.IsNullOrWhiteSpace(orderCode))
                {
                    return FailValidation("Mã đơn hàng không hợp lệ.");
                }

                var reason = Clean(cancelDto?.CancelReason);
                if (string.IsNullOrWhiteSpace(reason))
                {
                    return FailValidation("Vui lòng nhập lý do hủy đơn hàng.");
                }

                var order = await _dbContext.TblPoHhk.FirstOrDefaultAsync(x => x.Code == orderCode);
                if (order == null)
                {
                    return FailValidation($"Không tìm thấy đơn hàng '{orderCode}'.", "404");
                }

                // Kiểm tra Row-level Scope cho CUSTOMER
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null &&
                    (string.IsNullOrWhiteSpace(order.CustomerCode) || !scopedCustomers.Contains(order.CustomerCode)))
                {
                    return FailValidation("Bạn không có quyền hủy đơn hàng này.", "403");
                }

                // Chỉ cho phép hủy khi đơn chưa giao / chưa hủy / chưa hoàn thành
                if (order.Status != "1" && order.Status != "2" && order.Status != "3" && order.Status != "5")
                {
                    return FailValidation(
                        $"Không thể hủy đơn hàng đang ở trạng thái '{order.Status}' (chỉ cho phép hủy khi đơn chưa giao và chưa hoàn thành).");
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(cancelBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(order, cancelDto?.RowVersion);
                    var previousStatus = order.Status;
                    order.Status = "4"; // Đã hủy
                    order.CancelReason = reason;
                    order.CancelBy = actor;
                    order.CancelDate = now;

                    // Giải phóng giữ hàng nếu đơn đã được duyệt trước đó (Status = 3)
                    if (previousStatus == "3")
                    {
                        var storageCode = Clean(order.StorageCode);
                        if (!string.IsNullOrWhiteSpace(storageCode))
                        {
                            var approvedDetails = await _dbContext.TblPoHhkDetail
                                .Where(d => d.HeaderCode == orderCode && (d.ApproveQuantity ?? 0m) > 0m)
                                .ToListAsync();

                            var releaseByMaterial = approvedDetails
                                .GroupBy(d => d.MaterialCode, StringComparer.OrdinalIgnoreCase)
                                .Select(g => new
                                {
                                    MaterialCode = g.Key,
                                    ApprovedQty = g.Sum(x => x.ApproveQuantity ?? 0m)
                                })
                                .Where(x => x.ApprovedQty > 0m)
                                .ToList();

                            if (releaseByMaterial.Count > 0)
                            {
                                var matCodes = releaseByMaterial.Select(x => x.MaterialCode).ToList();
                                var inventories = await _dbContext.TblMdInventory
                                    .Where(x => x.StorageCode == storageCode && matCodes.Contains(x.MaterialCode))
                                    .ToListAsync();
                                var inventoryMap = inventories.ToDictionary(x => x.MaterialCode, StringComparer.OrdinalIgnoreCase);

                                foreach (var item in releaseByMaterial)
                                {
                                    if (inventoryMap.TryGetValue(item.MaterialCode, out var inventory))
                                    {
                                        var newHold = Math.Max(0m, inventory.HoldQuantity - item.ApprovedQty);
                                        var deltaHold = newHold - inventory.HoldQuantity;
                                        inventory.HoldQuantity = newHold;
                                        inventory.AvailableQuantity = inventory.TotalQuantity - newHold;
                                        inventory.UpdateBy = actor;
                                        inventory.UpdateDate = now;

                                        AddInventoryOutboxEvent(
                                            "InventoryReleased",
                                            storageCode,
                                            inventory.MaterialCode,
                                            orderCode,
                                            0m,
                                            deltaHold,
                                            inventory,
                                            actor,
                                            now);
                                    }
                                }
                            }
                        }
                    }

                    var history = new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = orderCode,
                        Status = "4",
                        Notes = reason,
                        StatusDate = now,
                    };

                    _dbContext.TblPoHhkHistory.Add(history);
                    AddOutboxEvent("OrderCancelled", order, actor, now, new { CancelReason = reason });
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoHhkDto>(order);
                    var details = await _dbContext.TblPoHhkDetail
                        .AsNoTracking()
                        .Where(d => d.HeaderCode == orderCode)
                        .OrderBy(d => d.NumberItem)
                        .ToListAsync();

                    resultDto.Items = details.Select(d => new PoHhkDetailItemDto
                    {
                        MaterialCode = d.MaterialCode,
                        NumberItem = d.NumberItem,
                        Quantity = d.Quantity ?? 0m,
                        ApproveQuantity = d.ApproveQuantity,
                        RealQuantity = d.RealQuantity,
                        UnitCode = d.UnitCode
                    }).ToList();

                    return resultDto;
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi hủy đơn hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Approve an order (allowed when status is 1: Khởi tạo or 2: Chờ duyệt) and set ApproveQuantity per item
        /// </summary>
        public async Task<PoHhkDto?> ApproveOrder(PoHhkApproveDto approveDto, string? approveBy)
        {
            try
            {
                var orderCode = Clean(approveDto?.Code);
                if (approveDto == null || string.IsNullOrWhiteSpace(orderCode))
                {
                    return FailValidation("Mã đơn hàng không hợp lệ.");
                }

                var order = await _dbContext.TblPoHhk.FirstOrDefaultAsync(x => x.Code == orderCode);
                if (order == null)
                {
                    return FailValidation($"Không tìm thấy đơn hàng '{orderCode}'.", "404");
                }

                if (order.Status != "1" && order.Status != "2")
                {
                    return FailValidation(
                        $"Chỉ được phép phê duyệt đơn hàng ở trạng thái Khởi tạo hoặc Chờ duyệt (trạng thái hiện tại: {order.Status}).");
                }

                if (approveDto.Items == null || approveDto.Items.Count == 0)
                {
                    return FailValidation("Danh sách mặt hàng duyệt không được để trống.");
                }

                var details = await _dbContext.TblPoHhkDetail
                    .Where(d => d.HeaderCode == orderCode)
                    .OrderBy(d => d.NumberItem)
                    .ToListAsync();

                if (details.Count == 0)
                {
                    return FailValidation("Đơn hàng không có dòng hàng chi tiết để phê duyệt.");
                }

                var seenKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var matchedUpdates = new List<(TblPoHhkDetail Detail, decimal ApproveQty)>();

                foreach (var item in approveDto.Items)
                {
                    var matCode = Clean(item.MaterialCode);
                    if (string.IsNullOrWhiteSpace(matCode))
                    {
                        return FailValidation("Mã sản phẩm trong danh sách duyệt không được để trống.");
                    }

                    var key = item.NumberItem.HasValue ? $"{matCode}#{item.NumberItem.Value}" : matCode;
                    if (!seenKeys.Add(key))
                    {
                        return FailValidation($"Sản phẩm '{matCode}' bị trùng lặp trong danh sách duyệt.");
                    }

                    var detail = item.NumberItem.HasValue
                        ? details.FirstOrDefault(d =>
                            string.Equals(d.MaterialCode, matCode, StringComparison.OrdinalIgnoreCase) &&
                            d.NumberItem == item.NumberItem.Value)
                        : details.FirstOrDefault(d =>
                            string.Equals(d.MaterialCode, matCode, StringComparison.OrdinalIgnoreCase));

                    if (detail == null)
                    {
                        return FailValidation($"Sản phẩm '{matCode}' không thuộc đơn hàng '{orderCode}'.");
                    }

                    var orderedQty = detail.Quantity ?? 0m;
                    if (item.ApproveQuantity < 0 || item.ApproveQuantity > orderedQty)
                    {
                        return FailValidation(
                            $"Số lượng duyệt của sản phẩm '{matCode}' phải nằm trong khoảng 0 đến {orderedQty:N2}.");
                    }

                    matchedUpdates.Add((detail, item.ApproveQuantity));
                }

                var totalApproveQty = matchedUpdates.Sum(x => x.ApproveQty);
                if (totalApproveQty <= 0)
                {
                    return FailValidation("Tổng số lượng duyệt của đơn hàng phải lớn hơn 0.");
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(approveBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(order, approveDto.RowVersion);

                    // Đặt mặc định 0 trước khi gán lại cho các dòng được duyệt
                    foreach (var d in details)
                    {
                        d.ApproveQuantity = 0m;
                    }
                    foreach (var (detail, approveQty) in matchedUpdates)
                    {
                        detail.ApproveQuantity = approveQty;
                    }

                    // Kiểm tra & giữ hàng (Stock Reservation) trong cùng DB Transaction
                    var storageCode = Clean(order.StorageCode);
                    if (string.IsNullOrWhiteSpace(storageCode))
                    {
                        await transaction.RollbackAsync();
                        return FailValidation("Đơn hàng chưa có mã kho xuất (StorageCode) để kiểm tra và giữ tồn kho.");
                    }

                    var qtyByMaterial = matchedUpdates
                        .Where(x => x.ApproveQty > 0m)
                        .GroupBy(x => x.Detail.MaterialCode, StringComparer.OrdinalIgnoreCase)
                        .Select(g => new
                        {
                            MaterialCode = g.Key,
                            ApproveQty = g.Sum(x => x.ApproveQty)
                        })
                        .ToList();

                    if (qtyByMaterial.Count > 0)
                    {
                        var matCodes = qtyByMaterial.Select(x => x.MaterialCode).ToList();
                        var inventories = await _dbContext.TblMdInventory
                            .Where(x => x.StorageCode == storageCode && matCodes.Contains(x.MaterialCode))
                            .ToListAsync();
                        var inventoryMap = inventories.ToDictionary(x => x.MaterialCode, StringComparer.OrdinalIgnoreCase);

                        var productNames = await _dbContext.TblMdProductList
                            .AsNoTracking()
                            .Where(p => matCodes.Contains(p.Code))
                            .ToDictionaryAsync(p => p.Code, p => p.Name, StringComparer.OrdinalIgnoreCase);

                        foreach (var item in qtyByMaterial)
                        {
                            productNames.TryGetValue(item.MaterialCode, out var matName);
                            var matLabel = string.IsNullOrWhiteSpace(matName)
                                ? item.MaterialCode
                                : $"{matName} ({item.MaterialCode})";

                            if (!inventoryMap.TryGetValue(item.MaterialCode, out var inventory))
                            {
                                await transaction.RollbackAsync();
                                return FailValidation(
                                    $"Kho '{storageCode}' chưa có dữ liệu tồn kho cho mặt hàng {matLabel}.");
                            }

                            if (item.ApproveQty > inventory.AvailableQuantity)
                            {
                                await transaction.RollbackAsync();
                                return FailValidation(
                                    $"Mặt hàng {matLabel} tại kho '{storageCode}' không đủ tồn khả dụng (cần duyệt: {item.ApproveQty:N2}, khả dụng hiện tại: {inventory.AvailableQuantity:N2}).");
                            }

                            inventory.HoldQuantity += item.ApproveQty;
                            inventory.AvailableQuantity = inventory.TotalQuantity - inventory.HoldQuantity;
                            inventory.UpdateBy = actor;
                            inventory.UpdateDate = now;

                            AddInventoryOutboxEvent(
                                "InventoryReserved",
                                storageCode,
                                inventory.MaterialCode,
                                orderCode,
                                0m,
                                item.ApproveQty,
                                inventory,
                                actor,
                                now);
                        }
                    }

                    order.Status = "3"; // Đã duyệt
                    order.ApproveBy = actor;
                    order.ApproveDate = now;

                    var customNote = Clean(approveDto.Note);
                    var history = new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = orderCode,
                        Status = "3",
                        Notes = string.IsNullOrWhiteSpace(customNote)
                            ? $"Phê duyệt đơn hàng (tổng duyệt: {totalApproveQty:N2})"
                            : customNote,
                        StatusDate = now,
                    };

                    _dbContext.TblPoHhkHistory.Add(history);
                    AddOutboxEvent("OrderApproved", order, actor, now, new { TotalApproveQuantity = totalApproveQty });
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoHhkDto>(order);
                    resultDto.Items = details.Select(d => new PoHhkDetailItemDto
                    {
                        MaterialCode = d.MaterialCode,
                        NumberItem = d.NumberItem,
                        Quantity = d.Quantity ?? 0m,
                        ApproveQuantity = d.ApproveQuantity,
                        RealQuantity = d.RealQuantity,
                        UnitCode = d.UnitCode
                    }).ToList();

                    return resultDto;
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi phê duyệt đơn hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>
        /// Confirm actual weighed delivery quantities (allowed when status is 3: Đã duyệt or 4: Đang giao) and complete order (status 7)
        /// </summary>
        public async Task<PoHhkDto?> ConfirmDelivery(PoHhkConfirmDeliveryDto deliveryDto, string? deliveryBy)
        {
            try
            {
                var orderCode = Clean(deliveryDto?.Code);
                if (deliveryDto == null || string.IsNullOrWhiteSpace(orderCode))
                {
                    return FailValidation("Mã đơn hàng không hợp lệ.");
                }

                var order = await _dbContext.TblPoHhk.FirstOrDefaultAsync(x => x.Code == orderCode);
                if (order == null)
                {
                    return FailValidation($"Không tìm thấy đơn hàng '{orderCode}'.", "404");
                }

                if (order.Status != "3")
                {
                    return FailValidation(
                        $"Chỉ được phép xác nhận thực xuất cho đơn hàng ở trạng thái 3: Đã xác nhận / Đã duyệt (trạng thái hiện tại: {order.Status}).");
                }

                if (deliveryDto.Items == null || deliveryDto.Items.Count == 0)
                {
                    return FailValidation("Danh sách mặt hàng thực xuất không được để trống.");
                }

                var details = await _dbContext.TblPoHhkDetail
                    .Where(d => d.HeaderCode == orderCode)
                    .OrderBy(d => d.NumberItem)
                    .ToListAsync();

                if (details.Count == 0)
                {
                    return FailValidation("Đơn hàng không có dòng hàng chi tiết để xác nhận thực xuất.");
                }

                const decimal toleranceRatio = 1.10m; // Dung sai cân trạm cho phép tối đa +10% so với số lượng duyệt
                var seenKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                var matchedUpdates = new List<(TblPoHhkDetail Detail, decimal RealQty)>();

                foreach (var item in deliveryDto.Items)
                {
                    var matCode = Clean(item.MaterialCode);
                    if (string.IsNullOrWhiteSpace(matCode))
                    {
                        return FailValidation("Mã sản phẩm trong danh sách thực xuất không được để trống.");
                    }

                    var key = item.NumberItem.HasValue ? $"{matCode}#{item.NumberItem.Value}" : matCode;
                    if (!seenKeys.Add(key))
                    {
                        return FailValidation($"Sản phẩm '{matCode}' bị trùng lặp trong danh sách thực xuất.");
                    }

                    var detail = item.NumberItem.HasValue
                        ? details.FirstOrDefault(d =>
                            string.Equals(d.MaterialCode, matCode, StringComparison.OrdinalIgnoreCase) &&
                            d.NumberItem == item.NumberItem.Value)
                        : details.FirstOrDefault(d =>
                            string.Equals(d.MaterialCode, matCode, StringComparison.OrdinalIgnoreCase));

                    if (detail == null)
                    {
                        return FailValidation($"Sản phẩm '{matCode}' không thuộc đơn hàng '{orderCode}'.");
                    }

                    if (item.RealQuantity < 0)
                    {
                        return FailValidation($"Số lượng thực xuất của sản phẩm '{matCode}' không được nhỏ hơn 0.");
                    }

                    var approvedQty = detail.ApproveQuantity ?? detail.Quantity ?? 0m;
                    var maxAllowedQty = Math.Round(approvedQty * toleranceRatio, 2, MidpointRounding.AwayFromZero);
                    if (item.RealQuantity > maxAllowedQty)
                    {
                        return FailValidation(
                            $"Số lượng thực xuất của sản phẩm '{matCode}' ({item.RealQuantity:N2}) vượt quá giới hạn dung sai cho phép (+10% so với số lượng duyệt {approvedQty:N2}).");
                    }

                    matchedUpdates.Add((detail, item.RealQuantity));
                }

                var totalRealQty = matchedUpdates.Sum(x => x.RealQty);
                if (totalRealQty <= 0)
                {
                    return FailValidation("Tổng số lượng thực xuất của đơn hàng phải lớn hơn 0.");
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(deliveryBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(order, deliveryDto.RowVersion);

                    foreach (var d in details)
                    {
                        d.RealQuantity = 0m;
                    }
                    foreach (var (detail, realQty) in matchedUpdates)
                    {
                        detail.RealQuantity = realQty;
                    }

                    // Trừ tồn kho vật lý & giải phóng giữ hàng trong cùng DB Transaction
                    var storageCode = Clean(order.StorageCode);
                    if (string.IsNullOrWhiteSpace(storageCode))
                    {
                        await transaction.RollbackAsync();
                        return FailValidation("Đơn hàng chưa có mã kho xuất (StorageCode) để trừ tồn kho.");
                    }

                    var deliveryByMaterial = details
                        .GroupBy(d => d.MaterialCode, StringComparer.OrdinalIgnoreCase)
                        .Select(g => new
                        {
                            MaterialCode = g.Key,
                            ApprovedQty = g.Sum(x => x.ApproveQuantity ?? 0m),
                            RealQty = g.Sum(x => x.RealQuantity ?? 0m)
                        })
                        .Where(x => x.ApprovedQty > 0m || x.RealQty > 0m)
                        .ToList();

                    if (deliveryByMaterial.Count > 0)
                    {
                        var matCodes = deliveryByMaterial.Select(x => x.MaterialCode).ToList();
                        var inventories = await _dbContext.TblMdInventory
                            .Where(x => x.StorageCode == storageCode && matCodes.Contains(x.MaterialCode))
                            .ToListAsync();
                        var inventoryMap = inventories.ToDictionary(x => x.MaterialCode, StringComparer.OrdinalIgnoreCase);

                        var productNames = await _dbContext.TblMdProductList
                            .AsNoTracking()
                            .Where(p => matCodes.Contains(p.Code))
                            .ToDictionaryAsync(p => p.Code, p => p.Name, StringComparer.OrdinalIgnoreCase);

                        foreach (var item in deliveryByMaterial)
                        {
                            productNames.TryGetValue(item.MaterialCode, out var matName);
                            var matLabel = string.IsNullOrWhiteSpace(matName)
                                ? item.MaterialCode
                                : $"{matName} ({item.MaterialCode})";

                            if (!inventoryMap.TryGetValue(item.MaterialCode, out var inventory))
                            {
                                await transaction.RollbackAsync();
                                return FailValidation(
                                    $"Kho '{storageCode}' chưa có dữ liệu tồn kho cho mặt hàng {matLabel}.");
                            }

                            if (inventory.TotalQuantity < item.RealQty)
                            {
                                await transaction.RollbackAsync();
                                return FailValidation(
                                    $"Mặt hàng {matLabel} tại kho '{storageCode}' không đủ tồn kho vật lý để thực xuất (thực xuất: {item.RealQty:N2}, tồn vật lý hiện tại: {inventory.TotalQuantity:N2}).");
                            }

                            var newTotal = inventory.TotalQuantity - item.RealQty;
                            var newHold = Math.Max(0m, inventory.HoldQuantity - item.ApprovedQty);
                            if (newTotal < newHold)
                            {
                                await transaction.RollbackAsync();
                                return FailValidation(
                                    $"Mặt hàng {matLabel} tại kho '{storageCode}' sau khi xuất ({item.RealQty:N2}) có tồn vật lý ({newTotal:N2}) nhỏ hơn lượng đang giữ cho đơn khác ({newHold:N2}).");
                            }

                            var deltaHold = newHold - inventory.HoldQuantity;
                            inventory.TotalQuantity = newTotal;
                            inventory.HoldQuantity = newHold;
                            inventory.AvailableQuantity = newTotal - newHold;
                            inventory.UpdateBy = actor;
                            inventory.UpdateDate = now;

                            AddInventoryOutboxEvent(
                                "InventoryDeducted",
                                storageCode,
                                inventory.MaterialCode,
                                orderCode,
                                -item.RealQty,
                                deltaHold,
                                inventory,
                                actor,
                                now);
                        }
                    }

                    var customNote = Clean(deliveryDto.Note);
                    order.Status = "7"; // Hoàn thành
                    order.DeliveryBy = actor;
                    order.ReceiptDate = now;
                    order.DeliveryNote = customNote;

                    var history = new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = orderCode,
                        Status = "7",
                        Notes = string.IsNullOrWhiteSpace(customNote)
                            ? $"Xác nhận thực xuất cân trạm (tổng thực xuất: {totalRealQty:N2})"
                            : customNote,
                        StatusDate = now,
                    };

                    _dbContext.TblPoHhkHistory.Add(history);
                    AddOutboxEvent("OrderDelivered", order, actor, now, new { TotalRealQuantity = totalRealQty });
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoHhkDto>(order);
                    resultDto.Items = details.Select(d => new PoHhkDetailItemDto
                    {
                        MaterialCode = d.MaterialCode,
                        NumberItem = d.NumberItem,
                        Quantity = d.Quantity ?? 0m,
                        ApproveQuantity = d.ApproveQuantity,
                        RealQuantity = d.RealQuantity,
                        UnitCode = d.UnitCode
                    }).ToList();

                    return resultDto;
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi xác nhận thực xuất đơn hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>
        /// Reject an order (allowed when status is 1: Khởi tạo or 2: Chờ duyệt) with mandatory reason
        /// </summary>
        public async Task<PoHhkDto?> RejectOrder(PoHhkRejectDto rejectDto, string? rejectBy)
        {
            try
            {
                var orderCode = Clean(rejectDto?.Code);
                if (rejectDto == null || string.IsNullOrWhiteSpace(orderCode))
                {
                    return FailValidation("Mã đơn hàng không hợp lệ.");
                }

                var reason = Clean(rejectDto.RejectReason);
                if (string.IsNullOrWhiteSpace(reason))
                {
                    return FailValidation("Vui lòng nhập lý do từ chối đơn hàng.");
                }

                var order = await _dbContext.TblPoHhk.FirstOrDefaultAsync(x => x.Code == orderCode);
                if (order == null)
                {
                    return FailValidation($"Không tìm thấy đơn hàng '{orderCode}'.", "404");
                }

                if (order.Status != "1" && order.Status != "2")
                {
                    return FailValidation(
                        $"Chỉ được phép từ chối đơn hàng ở trạng thái Khởi tạo hoặc Chờ duyệt (trạng thái hiện tại: {order.Status}).");
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(rejectBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(order, rejectDto.RowVersion);
                    order.Status = "5"; // Bị từ chối
                    order.RejectReason = reason;
                    order.RejectBy = actor;
                    order.RejectDate = now;

                    var history = new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = orderCode,
                        Status = "5",
                        Notes = reason,
                        StatusDate = now,
                    };

                    _dbContext.TblPoHhkHistory.Add(history);
                    AddOutboxEvent("OrderRejected", order, actor, now, new { RejectReason = reason });
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoHhkDto>(order);
                    var details = await _dbContext.TblPoHhkDetail
                        .AsNoTracking()
                        .Where(d => d.HeaderCode == orderCode)
                        .OrderBy(d => d.NumberItem)
                        .ToListAsync();

                    resultDto.Items = details.Select(d => new PoHhkDetailItemDto
                    {
                        MaterialCode = d.MaterialCode,
                        NumberItem = d.NumberItem,
                        Quantity = d.Quantity ?? 0m,
                        ApproveQuantity = d.ApproveQuantity,
                        RealQuantity = d.RealQuantity,
                        UnitCode = d.UnitCode
                    }).ToList();

                    return resultDto;
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi từ chối đơn hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Generate unique order code using SQL Server ORDER_SEQUENCE (format: PO + yyyyMMdd + Sequence)
        /// </summary>
        private async Task<string> GenerateOrderCode()
        {
            var datePrefix = DateTime.Now.ToString("yyyyMMdd");
            var connection = _dbContext.Database.GetDbConnection();
            if (connection.State != ConnectionState.Open)
            {
                await connection.OpenAsync();
            }

            await using var command = connection.CreateCommand();
            command.CommandText = "SELECT NEXT VALUE FOR dbo.ORDER_SEQUENCE";
            if (_dbContext.Database.CurrentTransaction != null)
            {
                command.Transaction = _dbContext.Database.CurrentTransaction.GetDbTransaction();
            }

            var scalar = await command.ExecuteScalarAsync();
            var sequence = Convert.ToInt64(scalar);
            return $"PO{datePrefix}{sequence:D4}";
        }

        /// <summary>
        /// Get order by code
        /// </summary>
        public async Task<PoHhkDto> GetOrderByCode(string code)
        {
            try
            {
                var query = _dbContext.TblPoHhk.Where(x => x.Code == code);
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null)
                {
                    query = query.Where(x => x.CustomerCode != null && scopedCustomers.Contains(x.CustomerCode));
                }

                var order = await query.FirstOrDefaultAsync();
                if (order == null)
                {
                    return null;
                }

                var dto = _mapper.Map<PoHhkDto>(order);
                var details = await _dbContext.TblPoHhkDetail
                    .AsNoTracking()
                    .Where(d => d.HeaderCode == code)
                    .OrderBy(d => d.NumberItem)
                    .ToListAsync();

                dto.Items = details.Select(d => new PoHhkDetailItemDto
                {
                    MaterialCode = d.MaterialCode,
                    NumberItem = d.NumberItem,
                    Quantity = d.Quantity ?? 0m,
                    ApproveQuantity = d.ApproveQuantity,
                    RealQuantity = d.RealQuantity,
                    UnitCode = d.UnitCode
                }).ToList();

                return dto;
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Get all orders with filter
        /// </summary>
        public async Task<IList<PoHhkDto>> GetAllOrders(BaseFilter filter)
        {
            try
            {
                var query = _dbContext.TblPoHhk.AsQueryable();
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null)
                {
                    query = query.Where(x => x.CustomerCode != null && scopedCustomers.Contains(x.CustomerCode));
                }

                if (!string.IsNullOrWhiteSpace(filter.KeyWord))
                {
                    query = query.Where(x =>
                        x.Code.Contains(filter.KeyWord) ||
                        x.CustomerName.Contains(filter.KeyWord) ||
                        x.CustomerCode.Contains(filter.KeyWord));
                }

                query = query.OrderByDescending(x => x.CreateDate);

                var result = await query.ToListAsync();
                return _mapper.Map<IList<PoHhkDto>>(result);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Get order details by header code
        /// </summary>
        public async Task<IList<PoHhkDetailDto>> GetOrderDetails(string headerCode)
        {
            try
            {
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null)
                {
                    var allowed = await _dbContext.TblPoHhk
                        .AnyAsync(x => x.Code == headerCode && x.CustomerCode != null && scopedCustomers.Contains(x.CustomerCode));
                    if (!allowed)
                    {
                        return new List<PoHhkDetailDto>();
                    }
                }

                var details = await _dbContext.TblPoHhkDetail
                    .Where(x => x.HeaderCode == headerCode)
                    .OrderBy(x => x.NumberItem)
                    .ToListAsync();

                return _mapper.Map<IList<PoHhkDetailDto>>(details);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        /// <summary>
        /// Get order history by header code
        /// </summary>
        public async Task<IList<PoHhkHistoryDto>> GetOrderHistory(string headerCode)
        {
            try
            {
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null)
                {
                    var allowed = await _dbContext.TblPoHhk
                        .AnyAsync(x => x.Code == headerCode && x.CustomerCode != null && scopedCustomers.Contains(x.CustomerCode));
                    if (!allowed)
                    {
                        return new List<PoHhkHistoryDto>();
                    }
                }

                var history = await _dbContext.TblPoHhkHistory
                    .Where(x => x.HeaderCode == headerCode)
                    .OrderByDescending(x => x.StatusDate)
                    .ToListAsync();

                return _mapper.Map<IList<PoHhkHistoryDto>>(history);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        public async Task<PagedResponseDto> Search(PoSearchFilter filter)
        {
            try
            {
                var query = _dbContext.TblPoHhk.AsQueryable();
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null)
                {
                    query = query.Where(x => x.CustomerCode != null && scopedCustomers.Contains(x.CustomerCode));
                }

                if (!string.IsNullOrWhiteSpace(filter.KeyWord))
                {
                    var kw = filter.KeyWord.Trim();
                    query = query.Where(x =>
                        x.Code.Contains(kw) ||
                        (x.CustomerName != null && x.CustomerName.Contains(kw)) ||
                        (x.CustomerCode != null && x.CustomerCode.Contains(kw)) ||
                        (x.VehicleCode != null && x.VehicleCode.Contains(kw)));
                }

                if (!string.IsNullOrWhiteSpace(filter.Status))
                {
                    var status = filter.Status.Trim();
                    query = query.Where(x => x.Status == status);
                }

                if (!string.IsNullOrWhiteSpace(filter.CustomerCode))
                {
                    var customerCode = filter.CustomerCode.Trim();
                    query = query.Where(x => x.CustomerCode == customerCode);
                }

                if (filter.FromDate.HasValue)
                {
                    var fromDate = filter.FromDate.Value.Date;
                    query = query.Where(x => x.OrderDate >= fromDate);
                }

                if (filter.ToDate.HasValue)
                {
                    var toDateExclusive = filter.ToDate.Value.Date.AddDays(1);
                    query = query.Where(x => x.OrderDate < toDateExclusive);
                }

                query = query.OrderByDescending(x => x.OrderDate).ThenByDescending(x => x.CreateDate);
                return await Paging(query, filter);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        /// <summary>

        public override async Task<PagedResponseDto> Search(BaseFilter filter)
        {
            return await Search(new PoSearchFilter
            {
                CurrentPage = filter.CurrentPage,
                PageSize = filter.PageSize,
                KeyWord = filter.KeyWord,
                IsActive = filter.IsActive,
                SortColumn = filter.SortColumn,
                IsDescending = filter.IsDescending,
                Fields = filter.Fields
            });
        }
    }
}
