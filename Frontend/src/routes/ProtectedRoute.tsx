import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Result } from 'antd';
import { useAuthStore } from '@/store/authStore';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRight?: string;
}

export function ProtectedRoute({
  children,
  requiredRight,
}: ProtectedRouteProps) {
  const location = useLocation();
  const { isAuthenticated, accessToken, hasPermission } = useAuthStore();

  if (!isAuthenticated || !accessToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRight && !hasPermission(requiredRight)) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Result
          status="403"
          title="403"
          subTitle="Bạn không có quyền truy cập chức năng này."
        />
      </div>
    );
  }

  return <>{children}</>;
}

export default ProtectedRoute;
