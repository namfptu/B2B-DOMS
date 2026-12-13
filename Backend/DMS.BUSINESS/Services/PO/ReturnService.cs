using AutoMapper;
using Common;
using DMS.BUSINESS.Common;
using DMS.BUSINESS.Dtos.PO;
using DMS.CORE;
using DMS.CORE.Entities.AD;
using DMS.CORE.Entities.MD;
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
    public interface IReturnService : IGenericService<TblPoReturn, PoReturnDto>
    {
        Task<PoReturnDto?> CreateReturn(PoReturnCreateDto createDto);
        Task<PoReturnDto?> GetByCode(string code);
        Task<PagedResponseDto> Search(PoReturnSearchFilter filter);
        Task<PoReturnDto?> CancelReturn(string code, PoReturnCancelDto cancelDto, string? cancelBy);
        Task<PoReturnDto?> ApproveReturn(PoReturnApproveDto approveDto, string? approveBy);
        Task<PoReturnDto?> RejectReturn(PoReturnRejectDto rejectDto, string? rejectBy);
        Task<IList<PoReturnableItemDto>?> GetReturnableItems(string orderCode);
    }

    public class ReturnService : GenericService<TblPoReturn, PoReturnDto>, IReturnService
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public ReturnService(
            AppDbContext dbContext,
            IMapper mapper,
            IHttpContextAccessor httpContextAccessor) : base(dbContext, mapper)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

        private T? FailValidation<T>(string message, string code = "400") where T : class
        {
            Status = false;
            MessageObject.Code = code;
            MessageObject.Message = message;
            return null;
        }

        private PoReturnDto? FailConcurrencyConflict()
        {
            _dbContext.ChangeTracker.Clear();
            Status = false;
            MessageObject.Code = "409";
            MessageObject.Message = "Phiếu trả hàng vừa được người khác cập nhật, vui lòng tải lại dữ liệu mới nhất.";
            return null;
        }

        private void ApplyRowVersionIfProvided(TblPoReturn entity, byte[]? rowVersion)
        {
            if (rowVersion != null && rowVersion.Length > 0)
            {
                _dbContext.Entry(entity).Property(x => x.RowVersion).OriginalValue = rowVersion;
            }
        }

        private void AddOutboxEvent(string eventType, TblPoReturn rtn, string? actor, DateTime occurredOn, object? extraData = null)
        {
            var payload = JsonSerializer.Serialize(new
            {
                rtn.Code,
                rtn.OriginalOrderCode,
                rtn.CustomerCode,
                rtn.CustomerName,
                rtn.StorageCode,
                rtn.Status,
                Actor = actor,
                OccurredOn = occurredOn,
                Extra = extraData
            });

            _dbContext.TblSysOutboxMessage.Add(new TblSysOutboxMessage
            {
                Id = Guid.NewGuid(),
                EventType = eventType,
                AggregateType = "RTN",
                AggregateId = rtn.Code,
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

        private async Task<string> GenerateReturnCode()
        {
            var datePrefix = DateTime.Now.ToString("yyyyMMdd");
            var connection = _dbContext.Database.GetDbConnection();
            if (connection.State != ConnectionState.Open)
            {
                await connection.OpenAsync();
            }

            await using var command = connection.CreateCommand();
            command.CommandText = "SELECT NEXT VALUE FOR dbo.RETURN_SEQUENCE";
            if (_dbContext.Database.CurrentTransaction != null)
            {
                command.Transaction = _dbContext.Database.CurrentTransaction.GetDbTransaction();
            }

            var scalar = await command.ExecuteScalarAsync();
            var sequence = Convert.ToInt64(scalar);
            return $"RTN{datePrefix}{sequence:D4}";
        }

        private async Task<Dictionary<string, decimal>> GetPreviousReturnedQuantitiesAsync(string originalOrderCode)
        {
            return await (from d in _dbContext.TblPoReturnDetail.AsNoTracking()
                          join h in _dbContext.TblPoReturn.AsNoTracking() on d.HeaderCode equals h.Code
                          where h.OriginalOrderCode == originalOrderCode
                                && h.Status != "3"
                                && h.Status != "4"
                          group d by d.MaterialCode into g
                          select new
                          {
                              MaterialCode = g.Key,
                              TotalReturned = g.Sum(x => x.ReturnQuantity)
                          })
                          .ToDictionaryAsync(x => x.MaterialCode, x => x.TotalReturned);
        }

        public async Task<PoReturnDto?> CreateReturn(PoReturnCreateDto createDto)
        {
            try
            {
                if (createDto == null)
                {
                    return FailValidation<PoReturnDto>("Dữ liệu tạo phiếu trả hàng không hợp lệ.");
                }

                var originalOrderCode = Clean(createDto.OriginalOrderCode);
                if (string.IsNullOrWhiteSpace(originalOrderCode))
                {
                    return FailValidation<PoReturnDto>("Vui lòng chọn mã đơn hàng gốc.");
                }

                var returnReason = Clean(createDto.ReturnReason);
                if (string.IsNullOrWhiteSpace(returnReason))
                {
                    return FailValidation<PoReturnDto>("Vui lòng nhập lý do trả hàng.");
                }

                if (createDto.Items == null || createDto.Items.Count == 0)
                {
                    return FailValidation<PoReturnDto>("Danh sách mặt hàng trả không được để trống.");
                }

                var originalOrder = await _dbContext.TblPoHhk
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.Code == originalOrderCode);

                if (originalOrder == null)
                {
                    return FailValidation<PoReturnDto>($"Không tìm thấy đơn hàng gốc '{originalOrderCode}'.", "404");
                }

                // Kiểm tra Row-level Scope cho CUSTOMER
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null &&
                    (string.IsNullOrWhiteSpace(originalOrder.CustomerCode) || !scopedCustomers.Contains(originalOrder.CustomerCode)))
                {
                    return FailValidation<PoReturnDto>("Bạn không có quyền lập phiếu trả hàng cho đơn hàng này.", "403");
                }

                // Chỉ cho phép trả hàng từ đơn hàng đã hoàn thành (Status = "7")
                if (originalOrder.Status != "7")
                {
                    return FailValidation<PoReturnDto>(
                        $"Chỉ có thể lập phiếu trả hàng cho đơn hàng đã hoàn thành (trạng thái 7). Đơn '{originalOrderCode}' đang ở trạng thái '{originalOrder.Status}'.");
                }

                var originalDetails = await _dbContext.TblPoHhkDetail
                    .AsNoTracking()
                    .Where(d => d.HeaderCode == originalOrderCode)
                    .ToListAsync();

                if (originalDetails.Count == 0)
                {
                    return FailValidation<PoReturnDto>($"Đơn hàng gốc '{originalOrderCode}' không có chi tiết mặt hàng.");
                }

                var originalDetailMap = originalDetails.ToDictionary(d => d.MaterialCode, StringComparer.OrdinalIgnoreCase);
                var previousReturnedMap = await GetPreviousReturnedQuantitiesAsync(originalOrderCode);
                var seenMaterials = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                var validatedDetails = new List<(TblPoHhkDetail OrigDetail, decimal ReturnQty, int NumberItem, string? ReasonNote)>();

                for (int i = 0; i < createDto.Items.Count; i++)
                {
                    var item = createDto.Items[i];
                    var matCode = Clean(item.MaterialCode);
                    if (string.IsNullOrWhiteSpace(matCode))
                    {
                        return FailValidation<PoReturnDto>($"Dòng {i + 1}: Mã mặt hàng không được để trống.");
                    }

                    if (!seenMaterials.Add(matCode))
                    {
                        return FailValidation<PoReturnDto>($"Mặt hàng '{matCode}' bị trùng lặp trong phiếu trả hàng.");
                    }

                    if (item.ReturnQuantity <= 0)
                    {
                        return FailValidation<PoReturnDto>($"Mặt hàng '{matCode}': Số lượng trả phải lớn hơn 0.");
                    }

                    if (!originalDetailMap.TryGetValue(matCode, out var origDetail))
                    {
                        return FailValidation<PoReturnDto>($"Mặt hàng '{matCode}' không tồn tại trên đơn hàng gốc '{originalOrderCode}'.");
                    }

                    var deliveredQty = origDetail.RealQuantity ?? 0m;
                    var alreadyReturned = previousReturnedMap.GetValueOrDefault(origDetail.MaterialCode, 0m);
                    var maxReturnable = deliveredQty - alreadyReturned;

                    if (item.ReturnQuantity > maxReturnable)
                    {
                        return FailValidation<PoReturnDto>(
                            $"Mặt hàng '{origDetail.MaterialCode}' có số lượng trả ({item.ReturnQuantity}) vượt quá số lượng còn có thể trả ({maxReturnable}: thực xuất {deliveredQty} - đã yêu cầu trả trước đó {alreadyReturned}).");
                    }

                    validatedDetails.Add((
                        origDetail,
                        item.ReturnQuantity,
                        item.NumberItem ?? origDetail.NumberItem ?? (i + 1),
                        Clean(item.ReasonNote)));
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var returnCode = await GenerateReturnCode();
                    var now = DateTime.Now;
                    var actor = Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name) ?? "SYSTEM";

                    var header = new TblPoReturn
                    {
                        Code = returnCode,
                        OriginalOrderCode = originalOrder.Code,
                        CustomerCode = originalOrder.CustomerCode,
                        CustomerName = originalOrder.CustomerName,
                        StorageCode = originalOrder.StorageCode,
                        StorageName = originalOrder.StorageName,
                        ReturnDate = createDto.ReturnDate ?? now,
                        ReturnReason = returnReason,
                        Note = Clean(createDto.Note),
                        Status = "1" // Chờ duyệt trả
                    };

                    _dbContext.TblPoReturn.Add(header);
                    await _dbContext.SaveChangesAsync();

                    var detailEntities = new List<TblPoReturnDetail>();
                    foreach (var v in validatedDetails)
                    {
                        var detail = new TblPoReturnDetail
                        {
                            HeaderCode = returnCode,
                            MaterialCode = v.OrigDetail.MaterialCode,
                            NumberItem = v.NumberItem,
                            UnitCode = v.OrigDetail.UnitCode,
                            DeliveredQuantity = v.OrigDetail.RealQuantity ?? 0m,
                            ReturnQuantity = v.ReturnQty,
                            ApprovedReturnQuantity = null,
                            ReasonNote = v.ReasonNote
                        };
                        detailEntities.Add(detail);
                        _dbContext.TblPoReturnDetail.Add(detail);
                    }

                    AddOutboxEvent("ReturnCreated", header, actor, now, new
                    {
                        header.OriginalOrderCode,
                        ItemCount = detailEntities.Count,
                        TotalReturnQuantity = detailEntities.Sum(x => x.ReturnQuantity)
                    });

                    await _dbContext.SaveChangesAsync();
                    await transaction.CommitAsync();

                    var resultDto = _mapper.Map<PoReturnDto>(header);
                    resultDto.Items = _mapper.Map<List<PoReturnDetailDto>>(detailEntities);
                    return resultDto;
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi tạo phiếu trả hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        public async Task<PoReturnDto?> GetByCode(string code)
        {
            try
            {
                var returnCode = Clean(code);
                if (string.IsNullOrWhiteSpace(returnCode))
                {
                    return null;
                }

                var query = _dbContext.TblPoReturn.AsNoTracking().Where(x => x.Code == returnCode);
                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null)
                {
                    query = query.Where(x => x.CustomerCode != null && scopedCustomers.Contains(x.CustomerCode));
                }

                var entity = await query.FirstOrDefaultAsync();
                if (entity == null)
                {
                    return null;
                }

                var dto = _mapper.Map<PoReturnDto>(entity);

                var details = await (from d in _dbContext.TblPoReturnDetail.AsNoTracking()
                                     join m in _dbContext.TblMdProductList.AsNoTracking()
                                         on d.MaterialCode equals m.Code into mj
                                     from m in mj.DefaultIfEmpty()
                                     where d.HeaderCode == returnCode
                                     orderby d.NumberItem
                                     select new PoReturnDetailDto
                                     {
                                         HeaderCode = d.HeaderCode,
                                         MaterialCode = d.MaterialCode,
                                         MaterialName = m != null ? m.Name : null,
                                         NumberItem = d.NumberItem,
                                         UnitCode = d.UnitCode,
                                         DeliveredQuantity = d.DeliveredQuantity,
                                         ReturnQuantity = d.ReturnQuantity,
                                         ApprovedReturnQuantity = d.ApprovedReturnQuantity,
                                         ReasonNote = d.ReasonNote
                                     }).ToListAsync();

                dto.Items = details;
                return dto;
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        public async Task<PagedResponseDto> Search(PoReturnSearchFilter filter)
        {
            try
            {
                var query = _dbContext.TblPoReturn.AsNoTracking().AsQueryable();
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
                        x.OriginalOrderCode.Contains(kw) ||
                        (x.CustomerName != null && x.CustomerName.Contains(kw)) ||
                        (x.CustomerCode != null && x.CustomerCode.Contains(kw)) ||
                        (x.ReturnReason != null && x.ReturnReason.Contains(kw)));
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

                if (!string.IsNullOrWhiteSpace(filter.OriginalOrderCode))
                {
                    var origCode = filter.OriginalOrderCode.Trim();
                    query = query.Where(x => x.OriginalOrderCode == origCode);
                }

                if (filter.FromDate.HasValue)
                {
                    var fromDate = filter.FromDate.Value.Date;
                    query = query.Where(x => x.ReturnDate >= fromDate);
                }

                if (filter.ToDate.HasValue)
                {
                    var toDateExclusive = filter.ToDate.Value.Date.AddDays(1);
                    query = query.Where(x => x.ReturnDate < toDateExclusive);
                }

                query = query.OrderByDescending(x => x.ReturnDate).ThenByDescending(x => x.CreateDate);
                return await Paging(query, filter);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null!;
            }
        }

        public override async Task<PagedResponseDto> Search(BaseFilter filter)
        {
            return await Search(new PoReturnSearchFilter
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

        public async Task<PoReturnDto?> CancelReturn(string code, PoReturnCancelDto cancelDto, string? cancelBy)
        {
            try
            {
                var returnCode = Clean(code);
                if (string.IsNullOrWhiteSpace(returnCode))
                {
                    return FailValidation<PoReturnDto>("Mã phiếu trả hàng không hợp lệ.");
                }

                var reason = Clean(cancelDto?.CancelReason);
                if (string.IsNullOrWhiteSpace(reason))
                {
                    return FailValidation<PoReturnDto>("Vui lòng nhập lý do hủy phiếu trả hàng.");
                }

                var entity = await _dbContext.TblPoReturn.FirstOrDefaultAsync(x => x.Code == returnCode);
                if (entity == null)
                {
                    return FailValidation<PoReturnDto>($"Không tìm thấy phiếu trả hàng '{returnCode}'.", "404");
                }

                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null &&
                    (string.IsNullOrWhiteSpace(entity.CustomerCode) || !scopedCustomers.Contains(entity.CustomerCode)))
                {
                    return FailValidation<PoReturnDto>("Bạn không có quyền hủy phiếu trả hàng này.", "403");
                }

                if (entity.Status != "1")
                {
                    return FailValidation<PoReturnDto>(
                        $"Không thể hủy phiếu trả hàng đang ở trạng thái '{entity.Status}' (chỉ cho phép hủy khi đang ở trạng thái Chờ duyệt trả).");
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(cancelBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(entity, cancelDto?.RowVersion);
                    entity.Status = "4"; // Đã hủy
                    entity.CancelReason = reason;
                    entity.CancelBy = actor;
                    entity.CancelDate = now;

                    AddOutboxEvent("ReturnCancelled", entity, actor, now, new { CancelReason = reason });
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    return await GetByCode(returnCode);
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi hủy phiếu trả hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        public async Task<PoReturnDto?> ApproveReturn(PoReturnApproveDto approveDto, string? approveBy)
        {
            try
            {
                var returnCode = Clean(approveDto?.Code);
                if (string.IsNullOrWhiteSpace(returnCode))
                {
                    return FailValidation<PoReturnDto>("Mã phiếu trả hàng không hợp lệ.");
                }

                var entity = await _dbContext.TblPoReturn.FirstOrDefaultAsync(x => x.Code == returnCode);
                if (entity == null)
                {
                    return FailValidation<PoReturnDto>($"Không tìm thấy phiếu trả hàng '{returnCode}'.", "404");
                }

                if (entity.Status != "1")
                {
                    return FailValidation<PoReturnDto>(
                        $"Không thể duyệt phiếu trả hàng đang ở trạng thái '{entity.Status}' (chỉ cho phép duyệt khi đang Chờ duyệt trả).");
                }

                var details = await _dbContext.TblPoReturnDetail
                    .Where(d => d.HeaderCode == returnCode)
                    .OrderBy(d => d.NumberItem)
                    .ToListAsync();

                if (details.Count == 0)
                {
                    return FailValidation<PoReturnDto>($"Phiếu trả hàng '{returnCode}' không có chi tiết mặt hàng.");
                }

                var approvedQtyByMaterial = new Dictionary<string, decimal>(StringComparer.OrdinalIgnoreCase);
                if (approveDto?.Items != null && approveDto.Items.Count > 0)
                {
                    var detailMap = details.ToDictionary(d => d.MaterialCode, StringComparer.OrdinalIgnoreCase);
                    foreach (var item in approveDto.Items)
                    {
                        var matCode = Clean(item.MaterialCode);
                        if (string.IsNullOrWhiteSpace(matCode) || !detailMap.TryGetValue(matCode, out var detail))
                        {
                            return FailValidation<PoReturnDto>($"Mặt hàng '{item.MaterialCode}' không tồn tại trong phiếu trả hàng '{returnCode}'.");
                        }

                        if (item.ApprovedReturnQuantity < 0 || item.ApprovedReturnQuantity > detail.ReturnQuantity)
                        {
                            return FailValidation<PoReturnDto>(
                                $"Mặt hàng '{detail.MaterialCode}': Số lượng duyệt nhập kho ({item.ApprovedReturnQuantity}) phải nằm trong khoảng [0 .. {detail.ReturnQuantity}].");
                        }

                        approvedQtyByMaterial[detail.MaterialCode] = item.ApprovedReturnQuantity;
                    }

                    foreach (var d in details)
                    {
                        if (!approvedQtyByMaterial.ContainsKey(d.MaterialCode))
                        {
                            approvedQtyByMaterial[d.MaterialCode] = 0m;
                        }
                    }

                    if (approvedQtyByMaterial.Values.Sum() <= 0)
                    {
                        return FailValidation<PoReturnDto>("Tổng số lượng thực nhận nhập kho phải lớn hơn 0. Nếu từ chối toàn bộ, vui lòng dùng chức năng Từ chối.");
                    }
                }
                else
                {
                    foreach (var d in details)
                    {
                        approvedQtyByMaterial[d.MaterialCode] = d.ReturnQuantity;
                    }
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(approveBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(entity, approveDto?.RowVersion);
                    entity.Status = "2"; // Đã duyệt nhập kho
                    entity.ApproveBy = actor;
                    entity.ApproveDate = now;
                    if (!string.IsNullOrWhiteSpace(approveDto?.Note))
                    {
                        entity.Note = string.IsNullOrWhiteSpace(entity.Note)
                            ? Clean(approveDto.Note)
                            : $"{entity.Note} | Ghi chú nhập kho: {Clean(approveDto.Note)}";
                    }

                    foreach (var d in details)
                    {
                        d.ApprovedReturnQuantity = approvedQtyByMaterial[d.MaterialCode];
                    }

                    // Cộng lại tồn kho vật lý tại kho nhận trả hàng (nếu có StorageCode)
                    var returnStorageCode = Clean(entity.StorageCode);
                    if (!string.IsNullOrWhiteSpace(returnStorageCode))
                    {
                        var returnByMaterial = details
                            .GroupBy(d => d.MaterialCode, StringComparer.OrdinalIgnoreCase)
                            .Select(g => new
                            {
                                MaterialCode = g.Key,
                                ApprovedQty = g.Sum(x => x.ApprovedReturnQuantity ?? 0m)
                            })
                            .Where(x => x.ApprovedQty > 0m)
                            .ToList();

                        if (returnByMaterial.Count > 0)
                        {
                            var matCodes = returnByMaterial.Select(x => x.MaterialCode).ToList();
                            var inventories = await _dbContext.TblMdInventory
                                .Where(x => x.StorageCode == returnStorageCode && matCodes.Contains(x.MaterialCode))
                                .ToListAsync();
                            var inventoryMap = inventories.ToDictionary(x => x.MaterialCode, StringComparer.OrdinalIgnoreCase);

                            foreach (var item in returnByMaterial)
                            {
                                if (!inventoryMap.TryGetValue(item.MaterialCode, out var inventory))
                                {
                                    inventory = new TblMdInventory
                                    {
                                        StorageCode = returnStorageCode,
                                        MaterialCode = item.MaterialCode,
                                        TotalQuantity = item.ApprovedQty,
                                        HoldQuantity = 0m,
                                        AvailableQuantity = item.ApprovedQty,
                                        IsActive = true,
                                        CreateBy = actor,
                                        CreateDate = now,
                                    };
                                    await _dbContext.TblMdInventory.AddAsync(inventory);
                                }
                                else
                                {
                                    inventory.TotalQuantity += item.ApprovedQty;
                                    inventory.AvailableQuantity = inventory.TotalQuantity - inventory.HoldQuantity;
                                    inventory.UpdateBy = actor;
                                    inventory.UpdateDate = now;
                                }

                                var invPayload = JsonSerializer.Serialize(new
                                {
                                    StorageCode = returnStorageCode,
                                    MaterialCode = inventory.MaterialCode,
                                    ReturnCode = returnCode,
                                    entity.OriginalOrderCode,
                                    DeltaTotalQuantity = item.ApprovedQty,
                                    inventory.TotalQuantity,
                                    inventory.HoldQuantity,
                                    inventory.AvailableQuantity,
                                    Actor = actor,
                                    OccurredOn = now
                                });

                                _dbContext.TblSysOutboxMessage.Add(new TblSysOutboxMessage
                                {
                                    Id = Guid.NewGuid(),
                                    EventType = "InventoryReturned",
                                    AggregateType = "INV",
                                    AggregateId = $"{returnStorageCode}:{inventory.MaterialCode}",
                                    Payload = invPayload,
                                    OccurredOn = now,
                                    RetryCount = 0,
                                    Status = "Pending"
                                });
                            }
                        }
                    }

                    AddOutboxEvent("ReturnApproved", entity, actor, now, new
                    {
                        entity.OriginalOrderCode,
                        entity.StorageCode,
                        Items = details.Select(d => new
                        {
                            d.MaterialCode,
                            d.ReturnQuantity,
                            d.ApprovedReturnQuantity
                        })
                    });

                    await _dbContext.SaveChangesAsync();
                    await transaction.CommitAsync();

                    return await GetByCode(returnCode);
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi duyệt nhập kho phiếu trả hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        public async Task<PoReturnDto?> RejectReturn(PoReturnRejectDto rejectDto, string? rejectBy)
        {
            try
            {
                var returnCode = Clean(rejectDto?.Code);
                if (string.IsNullOrWhiteSpace(returnCode))
                {
                    return FailValidation<PoReturnDto>("Mã phiếu trả hàng không hợp lệ.");
                }

                var reason = Clean(rejectDto?.RejectReason);
                if (string.IsNullOrWhiteSpace(reason))
                {
                    return FailValidation<PoReturnDto>("Vui lòng nhập lý do từ chối phiếu trả hàng.");
                }

                var entity = await _dbContext.TblPoReturn.FirstOrDefaultAsync(x => x.Code == returnCode);
                if (entity == null)
                {
                    return FailValidation<PoReturnDto>($"Không tìm thấy phiếu trả hàng '{returnCode}'.", "404");
                }

                if (entity.Status != "1")
                {
                    return FailValidation<PoReturnDto>(
                        $"Không thể từ chối phiếu trả hàng đang ở trạng thái '{entity.Status}' (chỉ cho phép từ chối khi đang Chờ duyệt trả).");
                }

                using var transaction = await _dbContext.Database.BeginTransactionAsync();

                try
                {
                    var now = DateTime.Now;
                    var actor = Clean(rejectBy)
                        ?? Clean(_httpContextAccessor.HttpContext?.User?.Identity?.Name)
                        ?? "SYSTEM";

                    ApplyRowVersionIfProvided(entity, rejectDto?.RowVersion);
                    entity.Status = "3"; // Từ chối trả
                    entity.RejectBy = actor;
                    entity.RejectDate = now;
                    entity.RejectReason = reason;

                    AddOutboxEvent("ReturnRejected", entity, actor, now, new { RejectReason = reason });
                    await _dbContext.SaveChangesAsync();

                    await transaction.CommitAsync();

                    return await GetByCode(returnCode);
                }
                catch (DbUpdateConcurrencyException)
                {
                    await transaction.RollbackAsync();
                    return FailConcurrencyConflict();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    throw new Exception($"Lỗi khi từ chối phiếu trả hàng: {ex.Message}", ex);
                }
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        public async Task<IList<PoReturnableItemDto>?> GetReturnableItems(string orderCode)
        {
            try
            {
                var origCode = Clean(orderCode);
                if (string.IsNullOrWhiteSpace(origCode))
                {
                    return FailValidation<IList<PoReturnableItemDto>>("Mã đơn hàng gốc không hợp lệ.");
                }

                var order = await _dbContext.TblPoHhk
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.Code == origCode);

                if (order == null)
                {
                    return FailValidation<IList<PoReturnableItemDto>>($"Không tìm thấy đơn hàng '{origCode}'.", "404");
                }

                var scopedCustomers = await GetScopedCustomerCodesAsync();
                if (scopedCustomers != null &&
                    (string.IsNullOrWhiteSpace(order.CustomerCode) || !scopedCustomers.Contains(order.CustomerCode)))
                {
                    return FailValidation<IList<PoReturnableItemDto>>("Bạn không có quyền xem thông tin đơn hàng này.", "403");
                }

                if (order.Status != "7")
                {
                    return FailValidation<IList<PoReturnableItemDto>>(
                        $"Đơn hàng '{origCode}' chưa hoàn thành (trạng thái '{order.Status}'), không thể lập phiếu trả.");
                }

                var details = await (from d in _dbContext.TblPoHhkDetail.AsNoTracking()
                                     join m in _dbContext.TblMdProductList.AsNoTracking()
                                         on d.MaterialCode equals m.Code into mj
                                     from m in mj.DefaultIfEmpty()
                                     where d.HeaderCode == origCode
                                     orderby d.NumberItem
                                     select new
                                     {
                                         d.MaterialCode,
                                         MaterialName = m != null ? m.Name : null,
                                         d.NumberItem,
                                         d.UnitCode,
                                         RealQuantity = d.RealQuantity ?? 0m
                                     }).ToListAsync();

                var previousReturnedMap = await GetPreviousReturnedQuantitiesAsync(origCode);

                return details.Select(d =>
                {
                    var returned = previousReturnedMap.GetValueOrDefault(d.MaterialCode, 0m);
                    var maxReturnable = Math.Max(0m, d.RealQuantity - returned);
                    return new PoReturnableItemDto
                    {
                        MaterialCode = d.MaterialCode,
                        MaterialName = d.MaterialName,
                        NumberItem = d.NumberItem,
                        UnitCode = d.UnitCode,
                        RealQuantity = d.RealQuantity,
                        AlreadyReturnedQuantity = returned,
                        MaxReturnableQuantity = maxReturnable
                    };
                }).ToList();
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }
    }
}
