import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import LoginPage from '@/pages/auth/LoginPage';
import ComingSoonPage from '@/pages/common/ComingSoonPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import ProtectedRoute from '@/routes/ProtectedRoute';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />

        <Route
          path="/orders"
          element={
            <ProtectedRoute requiredRight="R.PO.VIEW">
              <ComingSoonPage
                title="Danh sách đơn hàng"
                moduleCode="ORD-01 / ORD-02"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/create"
          element={
            <ProtectedRoute requiredRight="R.PO.CREATE">
              <ComingSoonPage
                title="Tạo đơn hàng mới"
                moduleCode="ORD-01"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/returns"
          element={
            <ProtectedRoute requiredRight="R.PO.VIEW">
              <ComingSoonPage
                title="Quản lý phiếu trả hàng"
                moduleCode="RTN-01"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute requiredRight="R.INV.VIEW">
              <ComingSoonPage
                title="Giám sát tồn kho & giữ hàng"
                moduleCode="INV-01"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vehicles"
          element={
            <ProtectedRoute requiredRight="R.MDM.VIEW">
              <ComingSoonPage
                title="Quản lý đội xe & vận tải"
                moduleCode="LOG-01"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/customers"
          element={
            <ProtectedRoute requiredRight="R.MDM.VIEW">
              <ComingSoonPage
                title="Khách hàng & Công nợ B2B"
                moduleCode="MDM-01"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/products"
          element={
            <ProtectedRoute requiredRight="R.MDM.VIEW">
              <ComingSoonPage
                title="Hàng hóa & Đơn vị tính"
                moduleCode="MDM-02"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/storages"
          element={
            <ProtectedRoute requiredRight="R.MDM.VIEW">
              <ComingSoonPage
                title="Kho bãi & Điểm giao nhận"
                moduleCode="MDM-03"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/system/accounts"
          element={
            <ProtectedRoute requiredRight="R.IAM.ADMIN">
              <ComingSoonPage
                title="Tài khoản & Phân quyền"
                moduleCode="IAM-02"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/system/logs"
          element={
            <ProtectedRoute requiredRight="R.IAM.ADMIN">
              <ComingSoonPage
                title="Nhật ký thao tác hệ thống"
                moduleCode="SYS-01"
              />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;
