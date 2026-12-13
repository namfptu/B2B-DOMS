using AutoMapper;
using AutoMapper.QueryableExtensions;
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
    public class ProductListFilter : BaseFilter
    {
        public string? Type { get; set; }
    }

    public interface IProductListService : IGenericService<TblMdProductList, ProductListDto>
    {
        Task<PagedResponseDto> Search(ProductListFilter filter);
        Task<IList<ProductListDto>> GetAll(BaseMdFilter filter);
        Task UpdateInfo(ProductListCreateUpdateDto data);
        Task<ProductListCreateUpdateDto> AddCustom(ProductListCreateUpdateDto data);
        Task<List<ProductListDto>> ImportExcel(IFormFile file);


    }
    public class ProductListService(AppDbContext dbContext, IMapper mapper, ICacheService cacheService) : GenericService<TblMdProductList, ProductListDto>(dbContext, mapper), IProductListService
    {
        private const string CachePrefix = "md:product:";
        private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(20);

        public override async Task<PagedResponseDto> Search(BaseFilter filter)
        {
            return await Search(new ProductListFilter
            {
                CurrentPage = filter.CurrentPage,
                PageSize = filter.PageSize,
                KeyWord = filter.KeyWord,
                IsActive = filter.IsActive,
                SortColumn = filter.SortColumn,
                IsDescending = filter.IsDescending,
                Fields = filter.Fields,
            });
        }

        public async Task<PagedResponseDto> Search(ProductListFilter filter)
        {
            try
            {
                var canCache = string.IsNullOrWhiteSpace(filter.KeyWord)
                    && (filter.Fields == null || filter.Fields.Count == 0);
                var cacheKey = $"{CachePrefix}search:p={filter.CurrentPage}:s={filter.PageSize}:active={filter.IsActive?.ToString() ?? "all"}:type={filter.Type?.Trim() ?? "all"}:sort={filter.SortColumn ?? "default"}:desc={filter.IsDescending?.ToString() ?? "false"}";

                if (canCache)
                {
                    var cached = await cacheService.GetAsync<PagedResponseDto>(cacheKey);
                    if (cached != null)
                    {
                        Status = true;
                        return cached;
                    }
                }

                var query = _dbContext.TblMdProductList
                    .Include(p => p.ProductType)
                    .Include(p => p.UnitProduct)
                    .AsQueryable();

                if (!string.IsNullOrWhiteSpace(filter.KeyWord))
                {
                    var kw = filter.KeyWord.Trim();
                    query = query.Where(x => x.Name.Contains(kw) || x.Code.Contains(kw));
                }
                if (!string.IsNullOrWhiteSpace(filter.Type))
                {
                    var typeCode = filter.Type.Trim();
                    query = query.Where(x => x.Type == typeCode);
                }
                if (filter.IsActive.HasValue)
                {
                    query = query.Where(x => x.IsActive == filter.IsActive);
                }
                query = query.OrderByDescending(x => x.CreateDate);
                var result = await Paging(query, filter);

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


        public async Task<IList<ProductListDto>> GetAll(BaseMdFilter filter)
        {
            try
            {
                var canCache = string.IsNullOrWhiteSpace(filter.KeyWord)
                    && (filter.Fields == null || filter.Fields.Count == 0)
                    && string.IsNullOrWhiteSpace(filter.SortColumn);
                var cacheKey = $"{CachePrefix}getall:active={filter.IsActive?.ToString() ?? "all"}";

                if (canCache)
                {
                    var cached = await cacheService.GetAsync<List<ProductListDto>>(cacheKey);
                    if (cached != null)
                    {
                        Status = true;
                        return cached;
                    }
                }

                var query = _dbContext.TblMdProductList.Include(p => p.ProductType).Include(p => p.UnitProduct).AsQueryable();
                if (filter.IsActive.HasValue)
                {
                    query = query.Where(x => x.IsActive == filter.IsActive);
                }
                var result = await query
            .OrderByDescending(x => x.CreateDate)
            .ProjectTo<ProductListDto>(_mapper.ConfigurationProvider)
            .ToListAsync();
                Status = true;

                if (canCache && result != null)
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
        //public override async Task<ProductListCreateUpdateDto> Add(IDto data)
        //{
        //    try
        //    {
        //        var Dto = data as ProductListCreateUpdateDto;
        //        if (Dto == null)
        //            throw new Exception("Dữ liệu không hợp lệ");
        //        Dto.Id = Guid.NewGuid().ToString();

        //        // ✅ Validate dữ liệu
        //        if (string.IsNullOrWhiteSpace(Dto.Code) || string.IsNullOrWhiteSpace(Dto.Name) || string.IsNullOrWhiteSpace(Dto.Type)
        //            || string.IsNullOrWhiteSpace(Dto.Unit) )
        //            throw new ArgumentException("Không được để trống thông tin");

        //        bool exists = await _dbContext.TblMdProductList
        //            .AnyAsync(x => x.Code == Dto.Code);

        //        if (exists)
        //            throw new Exception("Mã code đã tồn tại");

        //        // ✅ Gọi base để lưu
        //        return await base.Add(Dto);
        //    }
        //    catch (Exception ex)
        //    {
        //        Status = false;
        //        Exception = ex;
        //        return null;
        //    }
        //}
        public async Task<ProductListCreateUpdateDto> AddCustom(ProductListCreateUpdateDto data)
        {
            try
            {
                data.Id = Guid.NewGuid().ToString();
                data.Code = data.Code?.Trim() ?? string.Empty;
                data.Name = data.Name?.Trim() ?? string.Empty;
                data.IsActive ??= true;

                if (string.IsNullOrWhiteSpace(data.Code) ||
                    string.IsNullOrWhiteSpace(data.Name) ||
                    string.IsNullOrWhiteSpace(data.Type) ||
                    string.IsNullOrWhiteSpace(data.Unit))
                    throw new ArgumentException("Không được để trống thông tin");

                bool exists = await _dbContext.TblMdProductList.AnyAsync(x => x.Code == data.Code);
                if (exists)
                    throw new Exception("Mã code đã tồn tại");

                var entity = _mapper.Map<TblMdProductList>(data);
                await _dbContext.TblMdProductList.AddAsync(entity);
                await _dbContext.SaveChangesAsync();
                await cacheService.RemoveByPrefixAsync(CachePrefix);

                return _mapper.Map<ProductListCreateUpdateDto>(entity);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
                return null;
            }
        }

        //public async Task UpdateInfo(ProductListCreateUpdateDto data)
        //{
        //    try
        //    {

        //        _dbContext.TblMdProductList.Update(_mapper.Map<TblMdProductList>(data));

        //        await _dbContext.SaveChangesAsync();
        //    }
        //    catch (Exception ex)
        //    {
        //        Status = false;
        //        Exception = ex;
        //    }
        //}
        public async Task UpdateInfo(ProductListCreateUpdateDto data)
        {
            try
            {
                var entity = await _dbContext.TblMdProductList.FirstOrDefaultAsync(x => x.Id == data.Id);
                if (entity == null)
                    throw new Exception("Không tìm thấy bản ghi cần cập nhật");

                data.Code = data.Code?.Trim() ?? string.Empty;
                data.Name = data.Name?.Trim() ?? string.Empty;

                bool duplicateCode = await _dbContext.TblMdProductList
                    .AnyAsync(x => x.Code == data.Code && x.Id != data.Id);
                if (duplicateCode)
                    throw new Exception("Mã code đã tồn tại");

                _mapper.Map(data, entity);
                _dbContext.TblMdProductList.Update(entity);
                await _dbContext.SaveChangesAsync();
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }
            catch (Exception ex)
            {
                Status = false;
                Exception = ex;
            }
        }

        //public async Task DeleteInfo(string id )
        //{
        //    try
        //    {
        //        var entity = await _dbContext.TblMdProductList.FindAsync(id);
        //        if (entity != null)
        //        {
        //            _dbContext.TblMdProductList.Remove(entity);
        //            await _dbContext.SaveChangesAsync();
        //        }
        //        _dbContext.TblMdProductList.Remove(entity);

        //        await _dbContext.SaveChangesAsync();
        //    }
        //    catch (Exception ex)
        //    {
        //        Status = false;
        //        Exception = ex;
        //    }
        //}

        public async Task<List<ProductListDto>> ImportExcel(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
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
            // ✅ B1. Kiểm tra tên cột (header)
            var expectedHeaders = new[] { "Mã hàng hóa", "Tên hàng hóa", "Loại hàng hóa", "Đơn vị tính" }; // các cột hợp lệ
            var actualHeaders = new List<string>();

            for (int col = 1; col <= worksheet.Dimension.End.Column; col++)
            {
                var headerText = worksheet.Cells[1, col].Text?.Trim();
                if (!string.IsNullOrEmpty(headerText))
                {
                    actualHeaders.Add(headerText);
                }
            }

            // ✅ B2. So sánh danh sách cột
            var extraHeaders = actualHeaders.Except(expectedHeaders, StringComparer.OrdinalIgnoreCase).ToList();
            var missingHeaders = expectedHeaders.Except(actualHeaders, StringComparer.OrdinalIgnoreCase).ToList();

            if (extraHeaders.Any())
                throw new ArgumentException($"File Excel chứa cột không hợp lệ: {string.Join(", ", extraHeaders)}");

            if (missingHeaders.Any())
                throw new ArgumentException($"File Excel bị thiếu các cột: {string.Join(", ", missingHeaders)}");

            var rowCount = worksheet.Dimension.End.Row;
            var newProducts = new List<TblMdProductList>();

            for (int row = 2; row <= rowCount; row++) // dòng 1 là tiêu đề
            {
                var code = worksheet.Cells[row, 1].Text?.Trim();   // Cột A: Mã hàng hóa
                var name = worksheet.Cells[row, 2].Text?.Trim();   // Cột B: Tên hàng hóa
                var type = worksheet.Cells[row, 3].Text?.Trim();   // Cột C: Loại hàng hóa
                var unitName = worksheet.Cells[row, 4].Text?.Trim(); // Cột D: Tên đơn vị tính
                if (code == "" ||
                        name == "" ||
                        type == "" ||
                        unitName == "")
                {
                    var missingFields = new List<string>();
                    if (string.IsNullOrEmpty(code)) missingFields.Add("Code");
                    if (string.IsNullOrEmpty(name)) missingFields.Add("Name");
                    if (string.IsNullOrEmpty(type)) missingFields.Add("Type");
                    if (string.IsNullOrEmpty(unitName)) missingFields.Add("UnitName");

                    throw new ArgumentException($"Thiếu giá trị ở các cột: {string.Join(", ", missingFields)}");
                }
                if (string.IsNullOrEmpty(code) && string.IsNullOrEmpty(name))
                    continue;

                // ✅ B1: tìm hoặc tạo đơn vị tính theo unitName
                string unitCode = null;
                if (!string.IsNullOrEmpty(unitName))
                {
                    var unit = await _dbContext.TblMdUnitProduct
                        .FirstOrDefaultAsync(u => u.Name == unitName);

                    if (unit != null)
                    {
                        // ✅ Nếu đã tồn tại, dùng code cũ
                        unitCode = unit.Code;
                    }
                    else
                    {
                        throw new ArgumentException("Đơn vị tính chưa tồn tại");

                    }
                }
                string typeCode = null;
                if (!string.IsNullOrEmpty(type))
                {
                    var Type = await _dbContext.TblMdProductType
                        .FirstOrDefaultAsync(u => u.Name == type);

                    if (Type != null)
                    {
                        // ✅ Nếu đã tồn tại, dùng code cũ
                        typeCode = Type.Code;
                    }
                    else
                    {
                        throw new ArgumentException("Đơn vị tính chưa tồn tại");

                    }
                }

                // ✅ B2: kiểm tra trùng mã sản phẩm
                var existingProduct = await _dbContext.TblMdProductList
                    .FirstOrDefaultAsync(x => x.Code == code);

                if (existingProduct == null)
                {
                    var entity = new TblMdProductList
                    {
                        Id = Guid.NewGuid().ToString(),
                        Code = code,
                        Name = name,
                        Type = typeCode,
                        Unit = unitCode,  // ✅ Unit = code của đơn vị tính
                        IsActive = true,
                        CreateDate = DateTime.Now
                    };
                    newProducts.Add(entity);
                }
                else
                {
                    throw new ArgumentException($"Sản phẩm có mã '{code}' đã tồn tại trong hệ thống.");
                }
            }

            // ✅ B3: lưu tất cả sản phẩm mới
            if (newProducts.Any())
            {
                _dbContext.TblMdProductList.AddRange(newProducts);
                await _dbContext.SaveChangesAsync();
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }

            var dtos = _mapper.Map<List<ProductListDto>>(newProducts);
            return dtos;
        }

        public override async Task<ProductListDto> Add(IDto dto)
        {
            var result = await base.Add(dto);
            if (Status)
            {
                await cacheService.RemoveByPrefixAsync(CachePrefix);
            }
            return result;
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


