using AutoMapper;
using Common;
using DMS.BUSINESS.Common;
using DMS.BUSINESS.Common.Cache;
using DMS.BUSINESS.Dtos.MD;
using DMS.CORE;
using DMS.CORE.Entities.MD;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using OfficeOpenXml;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DMS.BUSINESS.Services.MD
{
    public interface IStorageService : IGenericService<TblMdStorage, StorageDto>
    {
        Task<IList<StorageDto>> GetAll(BaseMdFilter filter);

        Task<List<StorageDto>> ImportExcel(IFormFile file);
        Task UpdateInfo(StorageDto data);
            //Task CreateInfo(StorageDto data);
            Task DeleteInfo(string id );
    }
    public class StorageService(AppDbContext dbContext, IMapper mapper, ICacheService cacheService) : GenericService<TblMdStorage, StorageDto>(dbContext, mapper), IStorageService
    {
        private const string CachePrefix = "md:storage:";
        private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(20);

        public override async Task<PagedResponseDto> Search(BaseFilter filter)
        {
            try
            {
                var query = _dbContext.TblMdStorage.AsQueryable();
                if (!string.IsNullOrWhiteSpace(filter.KeyWord))
                {
                    var kw = filter.KeyWord.Trim();
                    query = query.Where(x => x.Code.Contains(kw) || x.Name.Contains(kw));
                }
                if (filter.IsActive.HasValue)
                {
                    query = query.Where(x => x.IsActive == filter.IsActive);
                }
                query = query.OrderByDescending(x => x.CreateDate);
                return await Paging(query, filter);

            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }


        public async Task<IList<StorageDto>> GetAll(BaseMdFilter filter)
        {
            try
            {
                var canCache = string.IsNullOrWhiteSpace(filter.KeyWord)
                    && (filter.Fields == null || filter.Fields.Count == 0)
                    && string.IsNullOrWhiteSpace(filter.SortColumn);
                var cacheKey = $"{CachePrefix}getall:active={filter.IsActive?.ToString() ?? "all"}";

                if (canCache)
                {
                    var cached = await cacheService.GetAsync<List<StorageDto>>(cacheKey);
                    if (cached != null)
                    {
                        Status = true;
                        return cached;
                    }
                }

                var query = _dbContext.TblMdStorage.AsQueryable();
                if (filter.IsActive.HasValue)
                {
                    query = query.Where(x => x.IsActive == filter.IsActive);
                }
                var result = await base.GetAllMd(query, filter);

                if (canCache && Status && result != null)
                {
                    await cacheService.SetAsync(cacheKey, result, CacheTtl);
                }

                return result;
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }
        //public async Task CreateInfo(StorageDto data)
        //{
        //    try
        //    {
        //        var code = Guid.NewGuid().ToString();
                
        //        data.ID = code;
        //        _dbContext.TblMdStorage.Add(_mapper.Map<TblMdStorage>(data));
        //        await _dbContext.SaveChangesAsync();
        //    }
        //    catch (Exception ex)
        //    {
        //        Status = false;
        //        Exception = ex;
        //    }
        //}
        public async Task UpdateInfo(StorageDto data)
        {
            try
            {
                if (data == null || string.IsNullOrWhiteSpace(data.Id))
                    throw new ArgumentException("Không tìm thấy Id kho cần cập nhật");

                var code = data.Code?.Trim() ?? string.Empty;
                var name = data.Name?.Trim() ?? string.Empty;

                if (string.IsNullOrWhiteSpace(code))
                    throw new ArgumentException("Mã kho không được để trống");

                if (string.IsNullOrWhiteSpace(name))
                    throw new ArgumentException("Tên kho không được để trống");

                var entity = await _dbContext.TblMdStorage.FirstOrDefaultAsync(x => x.ID == data.Id);
                if (entity == null)
                    throw new InvalidOperationException("Không tìm thấy kho cần cập nhật");

                bool exists = await _dbContext.TblMdStorage
                    .AnyAsync(x => x.Code == code && x.ID != data.Id);
                if (exists)
                    throw new InvalidOperationException($"Mã kho '{code}' đã tồn tại");

                entity.Code = code;
                entity.Name = name;
                entity.IsActive = data.IsActive;

                await _dbContext.SaveChangesAsync();
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
            }
        }
        public async Task DeleteInfo(string id)
        {
            try
            {
                var entity = await _dbContext.TblMdStorage.FindAsync(id);
                if (entity != null)
                {
                    _dbContext.TblMdStorage.Remove(entity);
                    await _dbContext.SaveChangesAsync();
                    await cacheService.RemoveByPrefixAsync(CachePrefix);
                }

            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
            }
        }
        public async Task<List<StorageDto>> ImportExcel(IFormFile file)
        {

            if (file == null || file.Length == 0)
            {
                // Nếu file rỗng thì ném exception hoặc trả null
                throw new ArgumentException("File rỗng");
            }


            ExcelPackage.LicenseContext = LicenseContext.NonCommercial;

            using var memStream = new MemoryStream();
            await file.CopyToAsync(memStream);
            memStream.Position = 0;


            using var package = new ExcelPackage(memStream);
            var worksheet = package.Workbook.Worksheets.FirstOrDefault();
            if (worksheet == null)
            {
                throw new Exception("Không tìm thấy sheet trong file Excel");
            }

            // 5. Xác định số dòng dữ liệu
            var rowCount = worksheet.Dimension.End.Row;

            // 6. Danh sách để chứa các bản ghi mới
            var newProducts = new List<TblMdStorage>();

            // 7. Vòng lặp đọc từng dòng trong file Excel (bỏ dòng tiêu đề)
            for (int row = 2; row <= rowCount; row++) // giả sử dòng 1 là tiêu đề
            {
                // Đọc từng cột trong file Excel theo thứ tự
                var code = worksheet.Cells[row, 1].Text?.Trim(); // Cột A: Mã hàng hóa
                var name = worksheet.Cells[row, 2].Text?.Trim(); // Cột B: Tên hàng hóa
                

                // Nếu tất cả đều rỗng => bỏ qua dòng đó
                if (string.IsNullOrEmpty(code) && string.IsNullOrEmpty(name))
                {
                    continue;
                }
                // Kiểm tra xem sản phẩm đã tồn tại chưa (theo Code)
                var existingStorage = await _dbContext.TblMdStorage
                    .FirstOrDefaultAsync(x => x.Code == code);

                if (existingStorage == null)
                {
                    this.Status = true;
                    var entity = new TblMdStorage
                    {
                        ID = Guid.NewGuid().ToString(),
                        Code = code,
                        Name = name,
                   
                        IsActive = true, // mặc định active
                    };
                    newProducts.Add(entity);
                }
                else
                {
                    this.Status = false;
                    return null;
                    //throw new Exception($"Đã có đơn vị tồn tại trong hệ thống");
                }
            }

            // Thêm danh sách bản ghi mới vào DB
            if (newProducts.Any())
            {
                _dbContext.TblMdStorage.AddRange(newProducts);
                await _dbContext.SaveChangesAsync();
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }
            var dtos = _mapper.Map<List<StorageDto>>(newProducts);

            return dtos;
        }
        public override async Task<StorageDto> Add(IDto data)
        {
            try
            {
                var Dto = data as StorageDto;
                if (Dto == null)
                    throw new Exception("Dữ liệu không hợp lệ");
                Dto.Id = Guid.NewGuid().ToString();
                Dto.Code = Dto.Code?.Trim() ?? string.Empty;
                Dto.Name = Dto.Name?.Trim() ?? string.Empty;
                Dto.IsActive ??= true;

                // ✅ Validate
                if (string.IsNullOrWhiteSpace(Dto.Code))
                    throw new Exception("Mã kho không được để trống");

                if (string.IsNullOrWhiteSpace(Dto.Name))
                    throw new Exception("Tên kho không được để trống");

                bool exists = await _dbContext.TblMdStorage
                    .AnyAsync(x => x.Code == Dto.Code);

                if (exists)
                    throw new Exception($"Mã kho '{Dto.Code}' đã tồn tại");

                // ✅ Gọi base để lưu
                var result = await base.Add(Dto);
                if (Status)
                {
                    await cacheService.RemoveByPrefixAsync(CachePrefix);
                }
                return result;
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        public override async Task Update(IDto dto)
        {
            await base.Update(dto);
            if (Status)
            {
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }
        }

        public override async Task Delete(object code)
        {
            await base.Delete(code);
            if (Status)
            {
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }
        }

    }

}
