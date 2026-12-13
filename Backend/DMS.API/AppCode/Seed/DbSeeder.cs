using Common;
using Common.Util;
using DMS.API.AppCode.Util;
using DMS.COMMON.Constants;
using DMS.CORE;
using DMS.CORE.Entities.AD;
using DMS.CORE.Entities.MD;
using DMS.CORE.Entities.MD.Attributes;
using DMS.CORE.Entities.PO;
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

            // 1. Seed Rights (Cây quyền đồng bộ 1:1 với Rights.cs)
            var rights = new List<TblAdRight>
            {
                // Nhóm cha (PId = "R")
                new() { Id = Rights.IAM.GroupRoot, PId = "R", Name = "Quản trị & Phân quyền (IAM)", OrderNumber = 1, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.AccountView, PId = Rights.IAM.GroupRoot, Name = "Xem danh sách tài khoản", OrderNumber = 2, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.AccountCreate, PId = Rights.IAM.GroupRoot, Name = "Tạo mới tài khoản", OrderNumber = 3, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.AccountUpdate, PId = Rights.IAM.GroupRoot, Name = "Cập nhật tài khoản", OrderNumber = 4, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.GroupView, PId = Rights.IAM.GroupRoot, Name = "Xem nhóm quyền", OrderNumber = 5, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.GroupCreate, PId = Rights.IAM.GroupRoot, Name = "Tạo nhóm quyền", OrderNumber = 6, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.GroupUpdate, PId = Rights.IAM.GroupRoot, Name = "Cập nhật nhóm quyền", OrderNumber = 7, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.RightView, PId = Rights.IAM.GroupRoot, Name = "Xem danh sách quyền", OrderNumber = 8, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.RightManage, PId = Rights.IAM.GroupRoot, Name = "Quản lý cây quyền", OrderNumber = 9, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.IAM.OrganizeView, PId = Rights.IAM.GroupRoot, Name = "Xem cơ cấu tổ chức", OrderNumber = 10, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },

                new() { Id = Rights.MDM.GroupRoot, PId = "R", Name = "Danh mục dùng chung (MDM)", OrderNumber = 11, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.MDM.View, PId = Rights.MDM.GroupRoot, Name = "Xem danh mục", OrderNumber = 12, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.MDM.Create, PId = Rights.MDM.GroupRoot, Name = "Thêm danh mục", OrderNumber = 13, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.MDM.Update, PId = Rights.MDM.GroupRoot, Name = "Cập nhật danh mục", OrderNumber = 14, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.MDM.Delete, PId = Rights.MDM.GroupRoot, Name = "Xóa danh mục", OrderNumber = 15, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },

                new() { Id = Rights.PO.GroupRoot, PId = "R", Name = "Quản lý đơn hàng (PO)", OrderNumber = 16, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.PO.View, PId = Rights.PO.GroupRoot, Name = "Xem đơn hàng", OrderNumber = 17, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.PO.Create, PId = Rights.PO.GroupRoot, Name = "Tạo đơn hàng", OrderNumber = 18, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.PO.Update, PId = Rights.PO.GroupRoot, Name = "Cập nhật đơn hàng", OrderNumber = 19, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.PO.Approve, PId = Rights.PO.GroupRoot, Name = "Phê duyệt / Từ chối đơn", OrderNumber = 20, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.PO.Cancel, PId = Rights.PO.GroupRoot, Name = "Hủy đơn hàng", OrderNumber = 21, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.PO.Delivery, PId = Rights.PO.GroupRoot, Name = "Ghi nhận cân trạm thực xuất", OrderNumber = 22, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },

                new() { Id = Rights.RTN.GroupRoot, PId = "R", Name = "Quản lý trả hàng (RTN)", OrderNumber = 23, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.RTN.View, PId = Rights.RTN.GroupRoot, Name = "Xem phiếu trả hàng", OrderNumber = 24, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.RTN.Create, PId = Rights.RTN.GroupRoot, Name = "Tạo phiếu trả hàng", OrderNumber = 25, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.RTN.Approve, PId = Rights.RTN.GroupRoot, Name = "Duyệt nhập kho trả hàng", OrderNumber = 26, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },

                new() { Id = Rights.INV.GroupRoot, PId = "R", Name = "Kiểm soát tồn kho (INV)", OrderNumber = 27, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.INV.View, PId = Rights.INV.GroupRoot, Name = "Xem tồn kho khả dụng", OrderNumber = 28, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.INV.Manage, PId = Rights.INV.GroupRoot, Name = "Điều chỉnh tồn kho", OrderNumber = 29, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },

                new() { Id = Rights.SYS.GroupRoot, PId = "R", Name = "Hệ thống & Nhật ký (SYS)", OrderNumber = 30, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Rights.SYS.LogView, PId = Rights.SYS.GroupRoot, Name = "Xem nhật ký hệ thống", OrderNumber = 31, IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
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
            var allLeafRights = rights
                .Where(r => r.PId != "R")
                .Select(r => r.Id)
                .ToArray();

            var roleConfigs = new[]
            {
                new
                {
                    RoleCode = "ADMIN",
                    Name = "Quản trị hệ thống",
                    Notes = "Toàn quyền quản trị hệ thống",
                    Rights = allLeafRights
                },
                new
                {
                    RoleCode = "MANAGER",
                    Name = "Ban Giám đốc / Quản lý",
                    Notes = "Phê duyệt đơn hàng và xem báo cáo điều hành",
                    Rights = new[] { Rights.PO.View, Rights.PO.Approve, Rights.PO.Cancel, Rights.RTN.View, Rights.INV.View, Rights.MDM.View, Rights.SYS.LogView }
                },
                new
                {
                    RoleCode = "DISPATCHER",
                    Name = "Điều phối viên",
                    Notes = "Tạo đơn, điều phối xe và kiểm tra tải trọng",
                    Rights = new[] { Rights.PO.View, Rights.PO.Create, Rights.PO.Update, Rights.PO.Cancel, Rights.RTN.View, Rights.RTN.Create, Rights.INV.View, Rights.MDM.View, Rights.MDM.Create, Rights.MDM.Update }
                },
                new
                {
                    RoleCode = "WAREHOUSE",
                    Name = "Thủ kho / Trạm cân",
                    Notes = "Ghi nhận cân trạm thực xuất và giám sát tồn kho",
                    Rights = new[] { Rights.PO.View, Rights.PO.Delivery, Rights.RTN.View, Rights.RTN.Approve, Rights.INV.View, Rights.INV.Manage }
                },
                new
                {
                    RoleCode = "CUSTOMER",
                    Name = "Khách hàng / Đại lý B2B",
                    Notes = "Đặt đơn hàng và theo dõi trạng thái đơn của đại lý",
                    Rights = new[] { Rights.PO.View, Rights.PO.Create, Rights.PO.Update, Rights.PO.Cancel, Rights.RTN.View, Rights.RTN.Create }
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
                new { UserName = "admin", FullName = "Quản trị viên Hệ thống", AccountType = "ADMIN", Email = "admin@B2B-DOMS.vn", Phone = "0901000001", RoleCode = "ADMIN" },
                new { UserName = "quanly", FullName = "Nguyễn Văn Quản Lý", AccountType = "STAFF", Email = "quanly@B2B-DOMS.vn", Phone = "0901000002", RoleCode = "MANAGER" },
                new { UserName = "dieuphoi", FullName = "Trần Thị Điều Phối", AccountType = "STAFF", Email = "dieuphoi@B2B-DOMS.vn", Phone = "0901000003", RoleCode = "DISPATCHER" },
                new { UserName = "thukho", FullName = "Lê Văn Thủ Kho", AccountType = "STAFF", Email = "thukho@B2B-DOMS.vn", Phone = "0901000004", RoleCode = "WAREHOUSE" },
                new { UserName = "khachhang", FullName = "Đại lý VLXD Tuấn Phát", AccountType = "CUSTOMER", Email = "daily@tuanphat.vn", Phone = "0901000005", RoleCode = "CUSTOMER" },
                new { UserName = "khachhang2", FullName = "Công ty CP Thương mại Hoàng Long", AccountType = "CUSTOMER", Email = "hoanglong@B2B-DOMS.vn", Phone = "0901000006", RoleCode = "CUSTOMER" },
                new { UserName = "khachhang3", FullName = "Đại lý Xăng dầu & Gas Minh Anh", AccountType = "CUSTOMER", Email = "minhanh@B2B-DOMS.vn", Phone = "0901000007", RoleCode = "CUSTOMER" },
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

            // 4. Seed System & Auth Messages vào T_AD_MESSAGE + nạp vào Cache
            var messages = new List<TblAdMessage>
            {
                new() { Code = "0001", Lang = "vi", Value = "Có lỗi hệ thống xảy ra, vui lòng thử lại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "0100", Lang = "vi", Value = "Thêm mới dữ liệu thành công.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "0101", Lang = "vi", Value = "Thêm mới dữ liệu thất bại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "0103", Lang = "vi", Value = "Cập nhật dữ liệu thành công.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "0104", Lang = "vi", Value = "Cập nhật dữ liệu thất bại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "0105", Lang = "vi", Value = "Xóa dữ liệu thành công.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "0106", Lang = "vi", Value = "Xóa dữ liệu thất bại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "1000", Lang = "vi", Value = "Đăng nhập thất bại, vui lòng thử lại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "1001", Lang = "vi", Value = "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "1002", Lang = "vi", Value = "Tên đăng nhập hoặc mật khẩu không đúng.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "1003", Lang = "vi", Value = "Tài khoản của bạn đã bị khóa.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "1004", Lang = "vi", Value = "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "1005", Lang = "vi", Value = "Refresh token không hợp lệ hoặc đã hết hạn.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
                new() { Code = "2000", Lang = "vi", Value = "Không thể tải dữ liệu, vui lòng thử lại.", IsActive = true, IsDeleted = false, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var m in messages)
            {
                if (!await db.TblAdMessage.AnyAsync(x => x.Code == m.Code))
                {
                    await db.TblAdMessage.AddAsync(m);
                }
            }
            await db.SaveChangesAsync();

            var allMessages = await db.TblAdMessage
                .AsNoTracking()
                .Where(x => x.IsDeleted != true)
                .ToListAsync();
            foreach (var m in allMessages)
            {
                MessageUtil.AddToCache(new MessageObject
                {
                    Code = m.Code,
                    Language = m.Lang,
                    Message = m.Value,
                });
            }

            // 5. Seed Khách hàng & Công nợ B2B (MDM-01)
            var customers = new List<TblMdCustomer>
            {
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    CustomerCode = "CUST001",
                    FullName = "Công ty TNHH VLXD Tuấn Phát",
                    ShortName = "Tuấn Phát",
                    Address = "Số 125 Đường Nguyễn Văn Linh, Q.7, TP.HCM",
                    VatNumber = "0312456789",
                    Email = "daily@tuanphat.vn",
                    Phone = "0901000005",
                    CreditLimit = 500_000_000m,
                    CurrentDebt = 120_000_000m,
                    IsSendOnlyReject = false,
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    CustomerCode = "CUST002",
                    FullName = "Công ty CP Thương mại Hoàng Long",
                    ShortName = "Hoàng Long",
                    Address = "KCN Sóng Thần 2, TP. Dĩ An, Bình Dương",
                    VatNumber = "3701987654",
                    Email = "muahang@hoanglong.vn",
                    Phone = "0902345678",
                    CreditLimit = 300_000_000m,
                    CurrentDebt = 255_000_000m,
                    IsSendOnlyReject = false,
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    CustomerCode = "CUST003",
                    FullName = "Đại lý Xăng dầu & Gas Minh Anh",
                    ShortName = "Minh Anh Gas",
                    Address = "45 Quốc lộ 1A, H. Bình Chánh, TP.HCM",
                    VatNumber = "0309876543",
                    Email = "minhanh.gas@gmail.com",
                    Phone = "0903456789",
                    CreditLimit = 200_000_000m,
                    CurrentDebt = 215_000_000m,
                    IsSendOnlyReject = true,
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    CustomerCode = "CUST004",
                    FullName = "Công ty TNHH Xây dựng Thành Công",
                    ShortName = "Thành Công",
                    Address = "88 Lê Lợi, Q. Hải Châu, TP. Đà Nẵng",
                    VatNumber = "0401122334",
                    Email = "ketoan@thanhcong.vn",
                    Phone = "0905112233",
                    CreditLimit = 1_000_000_000m,
                    CurrentDebt = 0m,
                    IsSendOnlyReject = false,
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    CustomerCode = "CUST005",
                    FullName = "Cửa hàng VLXD Phú Quý",
                    ShortName = "Phú Quý",
                    Address = "12 Trần Hưng Đạo, TP. Biên Hòa, Đồng Nai",
                    VatNumber = "3602233445",
                    Email = "phuquy.vlxd@gmail.com",
                    Phone = "0908998877",
                    CreditLimit = 100_000_000m,
                    CurrentDebt = 0m,
                    IsSendOnlyReject = false,
                    IsActive = false,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
            };

            foreach (var cust in customers)
            {
                if (!await db.TblMdCustomer.AnyAsync(c => c.CustomerCode == cust.CustomerCode))
                {
                    await db.TblMdCustomer.AddAsync(cust);
                }
            }
            await db.SaveChangesAsync();

            // 5b. Gắn tài khoản CUSTOMER với CustomerCode tương ứng (Row-level Security Scope)
            var accountCustomerLinks = new[]
            {
                new { UserName = "khachhang", CustomerCode = "CUST001" },
                new { UserName = "khachhang2", CustomerCode = "CUST002" },
                new { UserName = "khachhang3", CustomerCode = "CUST003" },
            };

            foreach (var link in accountCustomerLinks)
            {
                var exists = await db.TblAdAccountCustomer
                    .AnyAsync(ac => ac.UserName == link.UserName && ac.CustomerCode == link.CustomerCode);
                if (!exists)
                {
                    await db.TblAdAccountCustomer.AddAsync(new TblAdAccountCustomer
                    {
                        Id = Guid.NewGuid().ToString(),
                        UserName = link.UserName,
                        CustomerCode = link.CustomerCode,
                        IsActive = true,
                        CreateBy = "SYSTEM",
                        CreateDate = now,
                    });
                }
            }
            await db.SaveChangesAsync();

            // 6. Seed Nhóm sản phẩm, Đơn vị tính & Danh mục Sản phẩm (MDM-02)
            var productTypes = new List<TblMdProductType>
            {
                new() { Id = Guid.NewGuid().ToString(), Code = "PT_GAS_BINH", Name = "Gas bình dân dụng & công nghiệp", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "PT_GAS_BON", Name = "Gas bồn / LPG rời", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "PT_DUNG_MOI", Name = "Dung môi & Hóa chất công nghiệp", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "PT_PHU_KIEN", Name = "Phụ kiện & Vật tư ngành Gas", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var pt in productTypes)
            {
                if (!await db.TblMdProductType.AnyAsync(x => x.Code == pt.Code))
                {
                    await db.TblMdProductType.AddAsync(pt);
                }
            }

            var unitProducts = new List<TblMdUnitProduct>
            {
                new() { Id = Guid.NewGuid().ToString(), Code = "BINH", Name = "Bình", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TAN", Name = "Tấn", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "KG", Name = "Kilogram", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "LIT", Name = "Lít", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "CAI", Name = "Cái", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var unit in unitProducts)
            {
                if (!await db.TblMdUnitProduct.AnyAsync(x => x.Code == unit.Code))
                {
                    await db.TblMdUnitProduct.AddAsync(unit);
                }
            }
            await db.SaveChangesAsync();

            var products = new List<TblMdProductList>
            {
                new() { Id = Guid.NewGuid().ToString(), Code = "LPG-12KG", Name = "Gas bình dân dụng 12kg", Type = "PT_GAS_BINH", Unit = "BINH", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "LPG-45KG", Name = "Gas bình công nghiệp 45kg", Type = "PT_GAS_BINH", Unit = "BINH", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "LPG-BULK", Name = "Gas bồn công nghiệp LPG", Type = "PT_GAS_BON", Unit = "TAN", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "SOL-HEX", Name = "Dung môi Hexane công nghiệp", Type = "PT_DUNG_MOI", Unit = "LIT", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "ACC-VAN", Name = "Van điều áp công nghiệp", Type = "PT_PHU_KIEN", Unit = "CAI", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "LPG-06KG", Name = "Gas bình mini 6kg", Type = "PT_GAS_BINH", Unit = "BINH", IsActive = false, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var prod in products)
            {
                if (!await db.TblMdProductList.AnyAsync(x => x.Code == prod.Code))
                {
                    await db.TblMdProductList.AddAsync(prod);
                }
            }
            await db.SaveChangesAsync();

            // 7. Seed Kho xuất hàng, Cửa hàng & Điểm dỡ hàng (MDM-03, LOG-02)
            var storages = new List<TblMdStorage>
            {
                new() { ID = Guid.NewGuid().ToString(), Code = "KHO-HCM", Name = "Kho tổng Nhà Bè - TP.HCM", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "KHO-BD", Name = "Kho trung chuyển Sóng Thần - Bình Dương", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "KHO-DN", Name = "Kho miền Trung - Liên Chiểu, Đà Nẵng", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "KHO-CT", Name = "Kho Cần Thơ (Đang bảo trì)", IsActive = false, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var st in storages)
            {
                if (!await db.TblMdStorage.AnyAsync(x => x.Code == st.Code))
                {
                    await db.TblMdStorage.AddAsync(st);
                }
            }

            var stores = new List<TblMdStore>
            {
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "STR-HCM01",
                    Text = "Cửa hàng Gas & VLXD Quận 7",
                    OrgCode = "ORG-MN",
                    DischardPoint = "UDP-TP01",
                    Email = "cuahangq7@B2B-DOMS.vn",
                    Phone = "02838123456",
                    Description = "Điểm phân phối bán lẻ khu vực Nam Sài Gòn",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "STR-BD01",
                    Text = "Trạm chiết nạp & Cửa hàng Dĩ An",
                    OrgCode = "ORG-MN",
                    DischardPoint = "UDP-HL01",
                    Email = "dian.store@B2B-DOMS.vn",
                    Phone = "02743899001",
                    Description = "Điểm giao nhận KCN Sóng Thần 2",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "STR-DN01",
                    Text = "Cửa hàng phân phối Hải Châu",
                    OrgCode = "ORG-MT",
                    DischardPoint = "UDP-TC01",
                    Email = "danang.store@B2B-DOMS.vn",
                    Phone = "02363555666",
                    Description = "Điểm bán khu vực trung tâm Đà Nẵng",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "STR-OLD01",
                    Text = "Điểm bán tạm ngưng Thủ Đức",
                    OrgCode = "ORG-MN",
                    DischardPoint = "",
                    Email = "thuduc.old@B2B-DOMS.vn",
                    Phone = "02837111222",
                    Description = "Tạm ngưng hoạt động để nâng cấp kho bãi",
                    IsActive = false,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
            };

            foreach (var store in stores)
            {
                if (!await db.TblMdStore.AnyAsync(x => x.Code == store.Code))
                {
                    await db.TblMdStore.AddAsync(store);
                }
            }

            var unloadPoints = new List<TblMdUnLoadPoint>
            {
                new() { ID = Guid.NewGuid().ToString(), Code = "UDP-TP01", Name = "Kho Tuấn Phát - Quận 7, TP.HCM", CustomerId = "CUST001", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "UDP-TP02", Name = "Bãi vật tư Tuấn Phát - Cảng Hiệp Phước", CustomerId = "CUST001", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "UDP-HL01", Name = "Nhà máy Hoàng Long - KCN Sóng Thần 2", CustomerId = "CUST002", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "UDP-MA01", Name = "Trạm Gas Minh Anh - Quốc lộ 1A Bình Chánh", CustomerId = "CUST003", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { ID = Guid.NewGuid().ToString(), Code = "UDP-TC01", Name = "Công trình Thành Công - Hải Châu, Đà Nẵng", CustomerId = "CUST004", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var up in unloadPoints)
            {
                if (!await db.TblMdUnLoadPoint.AnyAsync(x => x.Code == up.Code))
                {
                    await db.TblMdUnLoadPoint.AddAsync(up);
                }
            }
            await db.SaveChangesAsync();

            // 8. Seed Loại phương tiện, Đơn vị vận tải & Đội xe (LOG-01)
            var transportTypes = new List<TblMdTransportType>
            {
                new() { Id = Guid.NewGuid().ToString(), Code = "TT_BON_LPG", Name = "Xe bồn chuyên dụng LPG", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TT_TAI_BINH", Name = "Xe tải chở bình Gas", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TT_DAU_KEO", Name = "Xe đầu kéo Container / Mooc bồn", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TT_TAI_NHE", Name = "Xe tải nhẹ giao hàng nội đô", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var tt in transportTypes)
            {
                if (!await db.TblMdTransportType.AnyAsync(x => x.Code == tt.Code))
                {
                    await db.TblMdTransportType.AddAsync(tt);
                }
            }

            var transportUnits = new List<TblMdTransportUnit>
            {
                new() { Id = Guid.NewGuid().ToString(), Code = "TU_NOIBO", Name = "Đội xe vận tải nội bộ B2B-DOMS", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TU_VIETGAS", Name = "Công ty Vận tải Chuyên dùng Việt Gas", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TU_SAIGON_LOG", Name = "CP Logistics Miền Nam", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { Id = Guid.NewGuid().ToString(), Code = "TU_MIENTRUNG", Name = "Vận tải Trường Sơn - Chi nhánh Đà Nẵng", IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var tu in transportUnits)
            {
                if (!await db.TblMdTransportUnit.AnyAsync(x => x.Code == tu.Code))
                {
                    await db.TblMdTransportUnit.AddAsync(tu);
                }
            }
            await db.SaveChangesAsync();

            var vehicles = new List<TblMdTransportVehicle>
            {
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "51D-123.45",
                    Name = "Xe bồn Hino 18 Tấn (Bồn LPG)",
                    Type = "TT_BON_LPG",
                    Capacity = "18 Tấn",
                    MaxPayload = 18.00m,
                    Driver = "Nguyễn Văn Hùng",
                    DriverName = "Nguyễn Văn Hùng",
                    DriverPhone = "0909112233",
                    DriverIdCard = "079085001234",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "51C-678.90",
                    Name = "Xe tải Isuzu 8 Tấn (Chở bình 12kg/45kg)",
                    Type = "TT_TAI_BINH",
                    Capacity = "8 Tấn",
                    MaxPayload = 8.00m,
                    Driver = "Trần Minh Tuấn",
                    DriverName = "Trần Minh Tuấn",
                    DriverPhone = "0918223344",
                    DriverIdCard = "079090005678",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "61H-004.56",
                    Name = "Đầu kéo Hyundai HD1000 (Mooc bồn 30 Tấn)",
                    Type = "TT_DAU_KEO",
                    Capacity = "30 Tấn",
                    MaxPayload = 30.00m,
                    Driver = "Lê Hoàng Nam",
                    DriverName = "Lê Hoàng Nam",
                    DriverPhone = "0937334455",
                    DriverIdCard = "074088009012",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "43C-234.56",
                    Name = "Xe tải Hyundai 3.5 Tấn (Nội đô Đà Nẵng)",
                    Type = "TT_TAI_NHE",
                    Capacity = "3.5 Tấn",
                    MaxPayload = 3.50m,
                    Driver = "Phạm Quốc Bảo",
                    DriverName = "Phạm Quốc Bảo",
                    DriverPhone = "0905445566",
                    DriverIdCard = "048092003456",
                    IsActive = true,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
                new()
                {
                    Id = Guid.NewGuid().ToString(),
                    Code = "51C-999.01",
                    Name = "Xe tải Kia 2.5 Tấn (Đang đăng kiểm)",
                    Type = "TT_TAI_NHE",
                    Capacity = "2.5 Tấn",
                    MaxPayload = 2.50m,
                    Driver = "Võ Thanh Tùng",
                    DriverName = "Võ Thanh Tùng",
                    DriverPhone = "0988556677",
                    DriverIdCard = "079094007890",
                    IsActive = false,
                    CreateBy = "SYSTEM",
                    CreateDate = now,
                },
            };

            foreach (var v in vehicles)
            {
                if (!await db.TblMdTransportVehicle.AnyAsync(x => x.Code == v.Code))
                {
                    await db.TblMdTransportVehicle.AddAsync(v);
                }
            }
            await db.SaveChangesAsync();

            // 9. Seed Đơn hàng mẫu (ORD-01)
            var sampleOrders = new[]
            {
                new
                {
                    Header = new TblPoHhk
                    {
                        Code = "PO202612080001",
                        CustomerCode = "CUST001",
                        CustomerName = "Công ty TNHH VLXD Tuấn Phát",
                        OrderDate = now.AddHours(-3),
                        DeliveryDate = now.Date.AddDays(1),
                        TransportType = "TT_BON_LPG",
                        VehicleCode = "51D-123.45",
                        VehicleInfo = "Xe bồn Hino 18 Tấn (Bồn LPG)",
                        VehicleUnit = "Xe bồn chuyên dụng LPG",
                        StorageCode = "KHO-HCM",
                        StorageName = "Kho tổng Nhà Bè - TP.HCM",
                        Representative = "Anh Tuấn",
                        Phone = "0901000005",
                        Email = "daily@tuanphat.vn",
                        Note = "Giao hàng giờ hành chính tại điểm dỡ UDP-TP01",
                        Status = "1",
                        IsActive = true,
                        CreateBy = "khachhang",
                        CreateDate = now.AddHours(-3),
                    },
                    Details = new[]
                    {
                        new TblPoHhkDetail
                        {
                            HeaderCode = "PO202612080001",
                            MaterialCode = "LPG-BULK",
                            NumberItem = 1,
                            Quantity = 12.50m,
                            ApproveQuantity = 0m,
                            RealQuantity = 0m,
                            UnitCode = "TAN",
                            IsActive = true,
                            CreateBy = "khachhang",
                            CreateDate = now.AddHours(-3),
                        }
                    },
                    HistoryNote = "Đơn hàng được tạo mới",
                },
                new
                {
                    Header = new TblPoHhk
                    {
                        Code = "PO202612080002",
                        CustomerCode = "CUST002",
                        CustomerName = "Công ty CP Thương mại Hoàng Long",
                        OrderDate = now.AddDays(-1),
                        DeliveryDate = now.Date.AddDays(2),
                        TransportType = "TT_TAI_BINH",
                        VehicleCode = "51C-678.90",
                        VehicleInfo = "Xe tải Isuzu 8 Tấn (Chở bình 12kg/45kg)",
                        VehicleUnit = "Xe tải chở bình Gas",
                        StorageCode = "KHO-BD",
                        StorageName = "Kho trung chuyển Sóng Thần - Bình Dương",
                        Representative = "Chị Lan",
                        Phone = "0902345678",
                        Email = "muahang@hoanglong.vn",
                        Note = "Kiểm tra niêm phong van trước khi xuất kho",
                        Status = "3",
                        IsActive = true,
                        CreateBy = "dieuphoi",
                        CreateDate = now.AddDays(-1),
                    },
                    Details = new[]
                    {
                        new TblPoHhkDetail
                        {
                            HeaderCode = "PO202612080002",
                            MaterialCode = "LPG-12KG",
                            NumberItem = 1,
                            Quantity = 5.00m,
                            ApproveQuantity = 5.00m,
                            RealQuantity = 0m,
                            UnitCode = "BINH",
                            IsActive = true,
                            CreateBy = "dieuphoi",
                            CreateDate = now.AddDays(-1),
                        },
                        new TblPoHhkDetail
                        {
                            HeaderCode = "PO202612080002",
                            MaterialCode = "LPG-45KG",
                            NumberItem = 2,
                            Quantity = 2.00m,
                            ApproveQuantity = 2.00m,
                            RealQuantity = 0m,
                            UnitCode = "BINH",
                            IsActive = true,
                            CreateBy = "dieuphoi",
                            CreateDate = now.AddDays(-1),
                        }
                    },
                    HistoryNote = "Đơn hàng đã được phê duyệt số lượng xuất",
                },
                new
                {
                    Header = new TblPoHhk
                    {
                        Code = "PO202612080003",
                        CustomerCode = "CUST003",
                        CustomerName = "Đại lý Xăng dầu & Gas Minh Anh",
                        OrderDate = now.AddHours(-5),
                        DeliveryDate = now.Date.AddDays(1),
                        TransportType = "TT_DAU_KEO",
                        VehicleCode = "61H-004.56",
                        VehicleInfo = "Đầu kéo Hyundai HD1000 (Mooc bồn 30 Tấn)",
                        VehicleUnit = "Xe đầu kéo Container / Mooc bồn",
                        StorageCode = "KHO-HCM",
                        StorageName = "Kho tổng Nhà Bè - TP.HCM",
                        Representative = "Anh Minh",
                        Phone = "0903456789",
                        Email = "minhanh.gas@gmail.com",
                        Note = "Khách hàng vượt hạn mức công nợ, chờ duyệt tài chính",
                        Status = "2",
                        IsActive = true,
                        CreateBy = "dieuphoi",
                        CreateDate = now.AddHours(-5),
                    },
                    Details = new[]
                    {
                        new TblPoHhkDetail
                        {
                            HeaderCode = "PO202612080003",
                            MaterialCode = "LPG-BULK",
                            NumberItem = 1,
                            Quantity = 22.00m,
                            ApproveQuantity = 0m,
                            RealQuantity = 0m,
                            UnitCode = "TAN",
                            IsActive = true,
                            CreateBy = "dieuphoi",
                            CreateDate = now.AddHours(-5),
                        }
                    },
                    HistoryNote = "Đơn hàng được tạo mới. Cảnh báo công nợ: Khách hàng CUST003 vượt hạn mức công nợ.",
                },
                new
                {
                    Header = new TblPoHhk
                    {
                        Code = "PO202612080004",
                        CustomerCode = "CUST001",
                        CustomerName = "Công ty TNHH VLXD Tuấn Phát",
                        OrderDate = now.AddDays(-2),
                        DeliveryDate = now.Date,
                        TransportType = "TT_TAI_NHE",
                        VehicleCode = "43C-234.56",
                        VehicleInfo = "Xe tải Hyundai 3.5 Tấn (Nội đô Đà Nẵng)",
                        VehicleUnit = "Xe tải nhẹ giao hàng nội đô",
                        StorageCode = "KHO-DN",
                        StorageName = "Kho miền Trung - Liên Chiểu, Đà Nẵng",
                        Representative = "Anh Tuấn",
                        Phone = "0901000005",
                        Email = "daily@tuanphat.vn",
                        Note = "Đã hoàn tất cân xuất kho",
                        Status = "7",
                        IsActive = true,
                        CreateBy = "thukho",
                        CreateDate = now.AddDays(-2),
                    },
                    Details = new[]
                    {
                        new TblPoHhkDetail
                        {
                            HeaderCode = "PO202612080004",
                            MaterialCode = "ACC-VAN",
                            NumberItem = 1,
                            Quantity = 3.00m,
                            ApproveQuantity = 3.00m,
                            RealQuantity = 3.00m,
                            UnitCode = "CAI",
                            IsActive = true,
                            CreateBy = "thukho",
                            CreateDate = now.AddDays(-2),
                        }
                    },
                    HistoryNote = "Đơn hàng đã hoàn thành giao nhận",
                },
            };

            foreach (var sample in sampleOrders)
            {
                if (!await db.TblPoHhk.AnyAsync(x => x.Code == sample.Header.Code))
                {
                    await db.TblPoHhk.AddAsync(sample.Header);
                    await db.TblPoHhkDetail.AddRangeAsync(sample.Details);
                    await db.TblPoHhkHistory.AddAsync(new TblPoHhkHistory
                    {
                        Pkid = Guid.NewGuid().ToString(),
                        HeaderCode = sample.Header.Code,
                        Status = sample.Header.Status ?? "1",
                        Notes = sample.HistoryNote,
                        StatusDate = sample.Header.OrderDate ?? now,
                        IsActive = true,
                        CreateBy = sample.Header.CreateBy ?? "SYSTEM",
                        CreateDate = sample.Header.OrderDate ?? now,
                    });
                }
            }
            await db.SaveChangesAsync();

            // 9. Seed Tồn kho khả dụng ban đầu (INV-01)
            var inventorySeeds = new List<TblMdInventory>
            {
                // Kho tổng Nhà Bè - TP.HCM
                new() { StorageCode = "KHO-HCM", MaterialCode = "LPG-12KG", TotalQuantity = 500.00m, HoldQuantity = 40.00m, AvailableQuantity = 460.00m, MinStockLevel = 100.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-HCM", MaterialCode = "LPG-45KG", TotalQuantity = 220.00m, HoldQuantity = 20.00m, AvailableQuantity = 200.00m, MinStockLevel = 50.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-HCM", MaterialCode = "LPG-BULK", TotalQuantity = 180.00m, HoldQuantity = 25.00m, AvailableQuantity = 155.00m, MinStockLevel = 30.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-HCM", MaterialCode = "SOL-HEX", TotalQuantity = 12000.00m, HoldQuantity = 0.00m, AvailableQuantity = 12000.00m, MinStockLevel = 2000.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-HCM", MaterialCode = "ACC-VAN", TotalQuantity = 150.00m, HoldQuantity = 0.00m, AvailableQuantity = 150.00m, MinStockLevel = 30.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },

                // Kho trung chuyển Sóng Thần - Bình Dương (kèm 1 mặt hàng dưới định mức)
                new() { StorageCode = "KHO-BD", MaterialCode = "LPG-12KG", TotalQuantity = 320.00m, HoldQuantity = 15.00m, AvailableQuantity = 305.00m, MinStockLevel = 80.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-BD", MaterialCode = "LPG-45KG", TotalQuantity = 140.00m, HoldQuantity = 0.00m, AvailableQuantity = 140.00m, MinStockLevel = 40.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-BD", MaterialCode = "LPG-BULK", TotalQuantity = 18.00m, HoldQuantity = 5.00m, AvailableQuantity = 13.00m, MinStockLevel = 20.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-BD", MaterialCode = "SOL-HEX", TotalQuantity = 6500.00m, HoldQuantity = 500.00m, AvailableQuantity = 6000.00m, MinStockLevel = 1500.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },

                // Kho miền Trung - Liên Chiểu, Đà Nẵng (kèm 1 mặt hàng dưới định mức)
                new() { StorageCode = "KHO-DN", MaterialCode = "LPG-12KG", TotalQuantity = 260.00m, HoldQuantity = 0.00m, AvailableQuantity = 260.00m, MinStockLevel = 60.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-DN", MaterialCode = "LPG-45KG", TotalQuantity = 95.00m, HoldQuantity = 10.00m, AvailableQuantity = 85.00m, MinStockLevel = 30.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
                new() { StorageCode = "KHO-DN", MaterialCode = "ACC-VAN", TotalQuantity = 12.00m, HoldQuantity = 2.00m, AvailableQuantity = 10.00m, MinStockLevel = 15.00m, IsActive = true, CreateBy = "SYSTEM", CreateDate = now },
            };

            foreach (var inv in inventorySeeds)
            {
                if (!await db.TblMdInventory.AnyAsync(x => x.StorageCode == inv.StorageCode && x.MaterialCode == inv.MaterialCode))
                {
                    await db.TblMdInventory.AddAsync(inv);
                }
            }
            await db.SaveChangesAsync();
        }
    }
}
