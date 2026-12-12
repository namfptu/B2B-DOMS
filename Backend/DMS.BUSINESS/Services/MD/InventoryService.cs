using AutoMapper;
using Common;
using DMS.BUSINESS.Common;
using DMS.BUSINESS.Dtos.MD;
using DMS.CORE;
using DMS.CORE.Entities.AD;
using DMS.CORE.Entities.MD;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace DMS.BUSINESS.Services.MD
{
    public interface IInventoryService : IGenericService<TblMdInventory, InventoryDto>
    {
        Task<PagedResponseDto> Search(InventorySearchFilter filter);
        Task<InventorySummaryDto> GetSummary();
        Task<InventoryDto?> AdjustStock(InventoryAdjustDto dto, string? actor);
    }

    public class InventoryService : GenericService<TblMdInventory, InventoryDto>, IInventoryService
    {
        public InventoryService(AppDbContext dbContext, IMapper mapper) : base(dbContext, mapper)
        {
        }

        private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

        private T? FailValidation<T>(string message, string code = "400") where T : class
        {
            Status = false;
            MessageObject.Code = code;
            MessageObject.Message = message;
            return null;
        }

        private InventoryDto? FailConcurrencyConflict()
        {
            _dbContext.ChangeTracker.Clear();
            Status = false;
            MessageObject.Code = "409";
            MessageObject.Message = "Dữ liệu tồn kho vừa được người khác cập nhật, vui lòng tải lại dữ liệu mới nhất.";
            return null;
        }

        public async Task<PagedResponseDto> Search(InventorySearchFilter filter)
        {
            Status = true;
            var currentPage = filter.CurrentPage <= 0 ? 1 : filter.CurrentPage;
            var pageSize = filter.PageSize <= 0 ? 20 : filter.PageSize;

            var query = from inv in _dbContext.TblMdInventory.AsNoTracking()
                        join st in _dbContext.TblMdStorage.AsNoTracking()
                            on inv.StorageCode equals st.Code into stGroup
                        from st in stGroup.DefaultIfEmpty()
                        join prod in _dbContext.TblMdProductList.AsNoTracking()
                            on inv.MaterialCode equals prod.Code into prodGroup
                        from prod in prodGroup.DefaultIfEmpty()
                        select new InventoryDto
                        {
                            StorageCode = inv.StorageCode,
                            StorageName = st != null ? st.Name : null,
                            MaterialCode = inv.MaterialCode,
                            MaterialName = prod != null ? prod.Name : null,
                            UnitCode = prod != null ? prod.Unit : null,
                            TotalQuantity = inv.TotalQuantity,
                            HoldQuantity = inv.HoldQuantity,
                            AvailableQuantity = inv.AvailableQuantity,
                            MinStockLevel = inv.MinStockLevel,
                            IsLowStock = inv.MinStockLevel.HasValue && inv.AvailableQuantity <= inv.MinStockLevel.Value,
                            RowVersion = inv.RowVersion,
                            IsActive = inv.IsActive,
                        };

            var storageCode = Clean(filter.StorageCode);
            if (storageCode != null)
            {
                query = query.Where(x => x.StorageCode == storageCode);
            }

            var materialCode = Clean(filter.MaterialCode);
            if (materialCode != null)
            {
                query = query.Where(x => x.MaterialCode == materialCode);
            }

            if (filter.LowStockOnly == true)
            {
                query = query.Where(x => x.IsLowStock);
            }

            var keyword = Clean(filter.KeyWord);
            if (keyword != null)
            {
                query = query.Where(x =>
                    x.StorageCode.Contains(keyword) ||
                    (x.StorageName != null && x.StorageName.Contains(keyword)) ||
                    x.MaterialCode.Contains(keyword) ||
                    (x.MaterialName != null && x.MaterialName.Contains(keyword)));
            }

            var totalRecord = await query.CountAsync();
            var totalPage = totalRecord == 0 ? 0 : (int)Math.Ceiling(totalRecord / (double)pageSize);

            var data = await query
                .OrderBy(x => x.StorageCode)
                .ThenBy(x => x.MaterialCode)
                .Skip((currentPage - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResponseDto
            {
                CurrentPage = currentPage,
                PageSize = pageSize,
                TotalRecord = totalRecord,
                TotalPage = totalPage,
                Data = data,
            };
        }

        public async Task<InventorySummaryDto> GetSummary()
        {
            Status = true;
            var items = await _dbContext.TblMdInventory
                .AsNoTracking()
                .ToListAsync();

            return new InventorySummaryDto
            {
                TotalItems = items.Count,
                LowStockCount = items.Count(x => x.MinStockLevel.HasValue && x.AvailableQuantity <= x.MinStockLevel.Value),
                TotalQuantitySum = items.Sum(x => x.TotalQuantity),
                HoldQuantitySum = items.Sum(x => x.HoldQuantity),
                AvailableQuantitySum = items.Sum(x => x.AvailableQuantity),
            };
        }

        public async Task<InventoryDto?> AdjustStock(InventoryAdjustDto dto, string? actor)
        {
            var storageCode = Clean(dto.StorageCode);
            var materialCode = Clean(dto.MaterialCode);

            if (storageCode == null || materialCode == null)
            {
                return FailValidation<InventoryDto>("Mã kho và mã hàng hóa không được để trống.");
            }

            if (dto.TotalQuantity < 0)
            {
                return FailValidation<InventoryDto>("Tổng tồn kho phải lớn hơn hoặc bằng 0.");
            }

            if (dto.MinStockLevel.HasValue && dto.MinStockLevel.Value < 0)
            {
                return FailValidation<InventoryDto>("Định mức tồn tối thiểu phải lớn hơn hoặc bằng 0.");
            }

            var storage = await _dbContext.TblMdStorage
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Code == storageCode);
            if (storage == null)
            {
                return FailValidation<InventoryDto>($"Không tìm thấy kho '{storageCode}'.", "404");
            }

            var product = await _dbContext.TblMdProductList
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Code == materialCode);
            if (product == null)
            {
                return FailValidation<InventoryDto>($"Không tìm thấy mặt hàng '{materialCode}'.", "404");
            }

            var now = DateTime.UtcNow;
            var actorName = Clean(actor) ?? "SYSTEM";

            await using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                var entity = await _dbContext.TblMdInventory
                    .FirstOrDefaultAsync(x => x.StorageCode == storageCode && x.MaterialCode == materialCode);

                decimal previousTotal = 0m;
                bool isNew = entity == null;

                if (entity == null)
                {
                    entity = new TblMdInventory
                    {
                        StorageCode = storageCode,
                        MaterialCode = materialCode,
                        TotalQuantity = dto.TotalQuantity,
                        HoldQuantity = 0m,
                        AvailableQuantity = dto.TotalQuantity,
                        MinStockLevel = dto.MinStockLevel,
                        IsActive = true,
                        CreateBy = actorName,
                        CreateDate = now,
                    };
                    await _dbContext.TblMdInventory.AddAsync(entity);
                }
                else
                {
                    if (dto.RowVersion != null && dto.RowVersion.Length > 0)
                    {
                        _dbContext.Entry(entity).Property(x => x.RowVersion).OriginalValue = dto.RowVersion;
                    }

                    if (dto.TotalQuantity < entity.HoldQuantity)
                    {
                        await transaction.RollbackAsync();
                        return FailValidation<InventoryDto>(
                            $"Tổng tồn kho ({dto.TotalQuantity:N2}) không được nhỏ hơn số lượng đang giữ hàng ({entity.HoldQuantity:N2}).");
                    }

                    previousTotal = entity.TotalQuantity;
                    entity.TotalQuantity = dto.TotalQuantity;
                    entity.AvailableQuantity = dto.TotalQuantity - entity.HoldQuantity;
                    if (dto.MinStockLevel.HasValue)
                    {
                        entity.MinStockLevel = dto.MinStockLevel.Value;
                    }
                    entity.UpdateBy = actorName;
                    entity.UpdateDate = now;
                }

                var payload = JsonSerializer.Serialize(new
                {
                    StorageCode = storageCode,
                    MaterialCode = materialCode,
                    IsInitial = isNew,
                    PreviousTotal = previousTotal,
                    NewTotal = entity.TotalQuantity,
                    entity.HoldQuantity,
                    entity.AvailableQuantity,
                    entity.MinStockLevel,
                    Note = Clean(dto.Note),
                    Actor = actorName,
                    OccurredOn = now,
                });

                _dbContext.TblSysOutboxMessage.Add(new TblSysOutboxMessage
                {
                    Id = Guid.NewGuid(),
                    EventType = "InventoryAdjusted",
                    AggregateType = "INV",
                    AggregateId = $"{storageCode}:{materialCode}",
                    Payload = payload,
                    OccurredOn = now,
                    RetryCount = 0,
                    Status = "Pending",
                });

                await _dbContext.SaveChangesAsync();
                await transaction.CommitAsync();

                Status = true;
                return new InventoryDto
                {
                    StorageCode = entity.StorageCode,
                    StorageName = storage.Name,
                    MaterialCode = entity.MaterialCode,
                    MaterialName = product.Name,
                    UnitCode = product.Unit,
                    TotalQuantity = entity.TotalQuantity,
                    HoldQuantity = entity.HoldQuantity,
                    AvailableQuantity = entity.AvailableQuantity,
                    MinStockLevel = entity.MinStockLevel,
                    IsLowStock = entity.MinStockLevel.HasValue && entity.AvailableQuantity <= entity.MinStockLevel.Value,
                    RowVersion = entity.RowVersion,
                    IsActive = entity.IsActive,
                };
            }
            catch (DbUpdateConcurrencyException)
            {
                await transaction.RollbackAsync();
                return FailConcurrencyConflict();
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                Status = false;
                MessageObject.Code = "500";
                MessageObject.Message = $"Lỗi khi điều chỉnh tồn kho: {ex.Message}";
                return null;
            }
        }
    }
}
