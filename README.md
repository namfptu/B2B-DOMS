# B2B-DOMS — Hệ thống Quản lý Phân phối & Đơn hàng B2B (Enterprise DMS)

**B2B-DOMS** (*B2B Distribution & Order Management System*) là hệ thống quản lý phân phối, đơn hàng, công nợ và điều phối vận tải B2B được thiết kế theo kiến trúc N-Tier hiện đại, hướng tới môi trường doanh nghiệp.

---

## Kiến trúc & Công nghệ

### Back-End (`Backend/`)
- **Framework:** `.NET 8.0` (ASP.NET Core Web API)
- **Kiến trúc N-Tier (4 tầng):**
  - `DMS.API`: Controllers, Middleware, JWT Authentication, RBAC Authorization, Swagger
  - `DMS.BUSINESS`: Business Services, DTOs, AutoMapper, Validation, AI Order Parser
  - `DMS.CORE`: Entities, `AppDbContext`, Entity Framework Core 8 (SQL Server), Migrations
  - `DMS.COMMON`: Base filters, Utilities, Constants, Enums dùng chung
- **Tính năng & Kỹ thuật nổi bật:**
  - **Bảo mật:** JWT Bearer Authentication, phân quyền động theo vai trò (**RBAC — `403 Forbidden`**) kết hợp **Row-level Security**.
  - **Xử lý đồng thời (Concurrency):** Optimistic Concurrency với `RowVersion` (`409 Conflict`) chống ghi đè dữ liệu khi nhiều người cùng thao tác.
  - **Lưu trữ & Logging:** SQL Server, MinIO Object Storage, NLog, Swagger UI.

### Front-End (`Frontend/`)
- **Core:** React 19, TypeScript, Vite
- **UI & State Management:** Ant Design (`antd`), Zustand, TanStack React Query, Axios, React Router

---

## Cấu trúc thư mục

```text
smo-enterprise-dms/
├── Backend/
│   ├── DMS.API/          # Web API, Controllers, JWT & Swagger config
│   ├── DMS.BUSINESS/     # Business Logic, Services, DTOs, AutoMapper
│   ├── DMS.CORE/         # AppDbContext, Entities, EF Core Migrations
│   ├── DMS.COMMON/       # Shared helpers, enums, constants
│   └── Backend.slnx
└── Frontend/
    ├── src/              # React + TypeScript source code
    ├── package.json
    └── vite.config.ts
```

---

## Hướng dẫn chạy dự án (Local)

### 1. Back-End (.NET 8 + SQL Server)
1. Cấu hình chuỗi kết nối SQL Server trong `Backend/DMS.API/appsettings.json` (mục `ConnectionStrings:Default`).
2. Mở terminal tại `Backend/DMS.API` và chạy:
   ```bash
   dotnet restore
   dotnet ef database update
   dotnet run
   ```
3. Truy cập Swagger UI tại đường dẫn được in trên terminal (mặc định `https://localhost:<port>/swagger`).

### 2. Front-End (React + Vite)
1. Sao chép file `.env.example` thành `.env` trong `Frontend/` và cấu hình URL Back-End.
2. Mở terminal tại `Frontend/` và chạy:
   ```bash
   npm install
   npm run dev
   ```

---

## Tác giả
- **Nguyễn Hoàng Nam** — [GitHub](https://github.com/namfptu)
