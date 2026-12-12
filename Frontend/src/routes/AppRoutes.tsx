import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import LoginPage from '@/pages/auth/LoginPage';
import ComingSoonPage from '@/pages/common/ComingSoonPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import CustomerListPage from '@/pages/master-data/CustomerListPage';
import ProductListPage from '@/pages/master-data/ProductListPage';
import StorageListPage from '@/pages/master-data/StorageListPage';
import VehicleListPage from '@/pages/logistics/VehicleListPage';
import OrderCreatePage from '@/pages/orders/OrderCreatePage';
import OrderDetailPage from '@/pages/orders/OrderDetailPage';
import OrderEditPage from '@/pages/orders/OrderEditPage';
import OrderListPage from '@/pages/orders/OrderListPage';
import ReturnCreatePage from '@/pages/returns/ReturnCreatePage';
import ReturnDetailPage from '@/pages/returns/ReturnDetailPage';
import ReturnListPage from '@/pages/returns/ReturnListPage';
import ProtectedRoute from '@/routes/ProtectedRoute';
import { PERMISSIONS } from '@/constants/permissions';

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
            <ProtectedRoute requiredRight={PERMISSIONS.PO.VIEW}>
              <OrderListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/create"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.PO.CREATE}>
              <OrderCreatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/edit/:code"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.PO.UPDATE}>
              <OrderEditPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:code"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.PO.VIEW}>
              <OrderDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/returns"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.RTN.VIEW}>
              <ReturnListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/returns/create"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.RTN.CREATE}>
              <ReturnCreatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/returns/:code"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.RTN.VIEW}>
              <ReturnDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.INV.VIEW}>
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
            <ProtectedRoute requiredRight={PERMISSIONS.MDM.VIEW}>
              <VehicleListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/customers"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.MDM.VIEW}>
              <CustomerListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/products"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.MDM.VIEW}>
              <ProductListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/master-data/storages"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.MDM.VIEW}>
              <StorageListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/system/accounts"
          element={
            <ProtectedRoute requiredRight={PERMISSIONS.IAM.ACCOUNT_VIEW}>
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
            <ProtectedRoute requiredRight={PERMISSIONS.SYS.LOG_VIEW}>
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
