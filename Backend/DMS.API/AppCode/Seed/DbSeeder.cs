using Common.Util;
using DMS.CORE;
using DMS.CORE.Entities.AD;
using Microsoft.EntityFrameworkCore;

namespace DMS.API.AppCode.Seed
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(IServiceProvider services)
        {
            using var scope = services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            // Đảm bảo DB sẵn sàng (không throw nếu chưa migrate, chỉ log)
            if (!await db.Database.CanConnectAsync())
            {
                return;
            }

            var now = DateTime.UtcNow;
            var defaultPasswordHash = Utils.CryptographyMD5("123456");

            // 1. Seed Rights (Quyền cơ bản)
            var rights = new List<TblAdRight>
            {
                new() { Id = "R.IAM.ADMIN", Name = "Quản trị hệ thống", OrderNumber = 1, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = "R.PO.VIEW", Name = "Xem đơn hàng", OrderNumber = 2, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = "R.PO.CREATE", Name = "Tạo đơn hàng", OrderNumber = 3, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = "R.PO.APPROVE", Name = "Phê duyệt đơn hàng", OrderNumber = 4, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = "R.PO.WEIGH", Name = "Ghi nhận cân trạm", OrderNumber = 5, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = "R.INV.VIEW", Name = "Xem tồn kho", OrderNumber = 6, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = "R.MDM.VIEW", Name = "Xem danh mục", OrderNumber = 7, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var right in rights)
            {
                if (!await db.TblAdRight.AnyAsync(r => r.Id == right.Id))
                {
                    await db.TblAdRight.AddAsync(right);
                }
            }
            await db.SaveChangesAsync();

            // 2. Seed Account Groups (Roles)
            var roleConfigs = new[]
            {
                new
                {
                    RoleCode = "ADMIN",
                    Name = "Quản trị hệ thống",
                    Notes = "Toàn quyền quản trị hệ thống SMO-DOMS",
                    Rights = new[] { "R.IAM.ADMIN", "R.PO.VIEW", "R.PO.CREATE", "R.PO.APPROVE", "R.PO.WEIGH", "R.INV.VIEW", "R.MDM.VIEW" }
                },
                new
                {
                    RoleCode = "MANAGER",
                    Name = "Ban Giám đốc / Quản lý",
                    Notes = "Phê duyệt đơn hàng và xem báo cáo điều hành",
                    Rights = new[] { "R.PO.VIEW", "R.PO.APPROVE", "R.INV.VIEW", "R.MDM.VIEW" }
                },
                new
                {
                    RoleCode = "DISPATCHER",
                    Name = "Điều phối viên",
                    Notes = "Tạo đơn, điều phối xe và kiểm tra tải trọng",
                    Rights = new[] { "R.PO.VIEW", "R.PO.CREATE", "R.INV.VIEW", "R.MDM.VIEW" }
                },
                new
                {
                    RoleCode = "WAREHOUSE",
                    Name = "Thủ kho / Trạm cân",
                    Notes = "Ghi nhận cân trạm thực xuất và giám sát tồn kho",
                    Rights = new[] { "R.PO.VIEW", "R.PO.WEIGH", "R.INV.VIEW" }
                },
                new
                {
                    RoleCode = "CUSTOMER",
                    Name = "Khách hàng / Đại lý B2B",
                    Notes = "Đặt đơn hàng và theo dõi trạng thái đơn của đại lý",
                    Rights = new[] { "R.PO.VIEW", "R.PO.CREATE" }
                },
            };

            var groupMap = new Dictionary<string, Guid>();

            foreach (var rc in roleConfigs)
            {
                var group = await db.TblAdAccountGroup.FirstOrDefaultAsync(g => g.RoleCode == rc.RoleCode);
                if (group == null)
                {
                    group = new TblAdAccountGroup
                    {
                        Id = Guid.NewGuid(),
                        Name = rc.Name,
                        RoleCode = rc.RoleCode,
                        Notes = rc.Notes,
                        IsActive = true,
                        IsDeleted = false,
                        CreateBy = "SYSTEM",
                        CreateDate = now,
                    };
                    await db.TblAdAccountGroup.AddAsync(group);
                    await db.SaveChangesAsync();
                }
                groupMap[rc.RoleCode] = group.Id;

                foreach (var rightId in rc.Rights)
                {
                    var hasGroupRight = await db.TblAdAccountGroupRight
                        .AnyAsync(gr => gr.GroupId == group.Id && gr.RightId == rightId);
                    if (!hasGroupRight)
                    {
                        await db.TblAdAccountGroupRight.AddAsync(new TblAdAccountGroupRight
                        {
                            Id = Guid.NewGuid(),
                            GroupId = group.Id,
                            RightId = rightId,
                            IsActive = true,
                            IsDeleted = false,
                            CreateBy = "SYSTEM",
                            CreateDate = now,
                        });
                    }
                }
            }
            await db.SaveChangesAsync();

            // 3. Seed Accounts theo từng Role (mật khẩu mặc định: 123456)
            var accounts = new[]
            {
                new { UserName = "admin", FullName = "Quản trị viên Hệ thống", AccountType = "ADMIN", Email = "admin@smo-doms.vn", Phone = "0901000001", RoleCode = "ADMIN" },
                new { UserName = "quanly", FullName = "Nguyễn Văn Quản Lý", AccountType = "STAFF", Email = "quanly@smo-doms.vn", Phone = "0901000002", RoleCode = "MANAGER" },
                new { UserName = "dieuphoi", FullName = "Trần Thị Điều Phối", AccountType = "STAFF", Email = "dieuphoi@smo-doms.vn", Phone = "0901000003", RoleCode = "DISPATCHER" },
                new { UserName = "thukho", FullName = "Lê Văn Thủ Kho", AccountType = "STAFF", Email = "thukho@smo-doms.vn", Phone = "0901000004", RoleCode = "WAREHOUSE" },
                new { UserName = "khachhang", FullName = "Đại lý VLXD Tuấn Phát", AccountType = "CUSTOMER", Email = "daily@tuanphat.vn", Phone = "0901000005", RoleCode = "CUSTOMER" },
            };

            foreach (var acc in accounts)
            {
                var existing = await db.TblAdAccount.FirstOrDefaultAsync(a => a.UserName == acc.UserName);
                if (existing == null)
                {
                    await db.TblAdAccount.AddAsync(new TblAdAccount
                    {
                        UserName = acc.UserName,
                        FullName = acc.FullName,
                        Password = defaultPasswordHash,
                        AccountType = acc.AccountType,
                        Email = acc.Email,
                        PhoneNumber = acc.Phone,
                        IsActive = true,
                        IsDeleted = false,
                        CreateBy = "SYSTEM",
                        CreateDate = now,
                    });
                    await db.SaveChangesAsync();
                }

                var groupId = groupMap[acc.RoleCode];
                var hasLink = await db.TblAdAccount_AccountGroup
                    .AnyAsync(ag => ag.UserName == acc.UserName && ag.GroupId == groupId);
                if (!hasLink)
                {
                    await db.TblAdAccount_AccountGroup.AddAsync(new TblAdAccount_AccountGroup
                    {
                        UserName = acc.UserName,
                        GroupId = groupId,
                        IsActive = true,
                        CreateBy = "SYSTEM",
                        CreateDate = now,
                    });
                }
            }

            await db.SaveChangesAsync();
        }
    }
}
