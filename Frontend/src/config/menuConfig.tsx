import type { ReactNode } from 'react';
import {
  DashboardOutlined,
  DatabaseOutlined,
  InboxOutlined,
  RollbackOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  TruckOutlined,
} from '@ant-design/icons';
import { PERMISSIONS } from '@/constants/permissions';

export interface AppMenuItem {
  key: string;
  label: string;
  icon?: ReactNode;
  requiredRight?: string;
  children?: AppMenuItem[];
}

export const APP_MENU_ITEMS: AppMenuItem[] = [
  {
    key: '/',
    label: 'Dashboard',
    icon: <DashboardOutlined />,
  },
  {
    key: '/orders-group',
    label: 'Đơn hàng',
    icon: <ShoppingCartOutlined />,
    requiredRight: PERMISSIONS.PO.VIEW,
    children: [
      {
        key: '/orders',
        label: 'Danh sách đơn hàng',
        requiredRight: PERMISSIONS.PO.VIEW,
      },
      {
        key: '/orders/create',
        label: 'Tạo đơn hàng',
        requiredRight: PERMISSIONS.PO.CREATE,
      },
    ],
  },
  {
    key: '/returns-group',
    label: 'Trả hàng',
    icon: <RollbackOutlined />,
    requiredRight: PERMISSIONS.RTN.VIEW,
    children: [
      {
        key: '/returns',
        label: 'Danh sách trả hàng',
        requiredRight: PERMISSIONS.RTN.VIEW,
      },
      {
        key: '/returns/create',
        label: 'Tạo phiếu trả hàng',
        requiredRight: PERMISSIONS.RTN.CREATE,
      },
    ],
  },
  {
    key: '/inventory',
    label: 'Tồn kho',
    icon: <InboxOutlined />,
    requiredRight: PERMISSIONS.INV.VIEW,
  },
  {
    key: '/vehicles',
    label: 'Vận tải',
    icon: <TruckOutlined />,
    requiredRight: PERMISSIONS.MDM.VIEW,
  },
  {
    key: '/master-data',
    label: 'Danh mục',
    icon: <DatabaseOutlined />,
    requiredRight: PERMISSIONS.MDM.VIEW,
    children: [
      {
        key: '/master-data/customers',
        label: 'Khách hàng & Công nợ',
        requiredRight: PERMISSIONS.MDM.VIEW,
      },
      {
        key: '/master-data/products',
        label: 'Hàng hóa & ĐVT',
        requiredRight: PERMISSIONS.MDM.VIEW,
      },
      {
        key: '/master-data/storages',
        label: 'Kho bãi & Điểm giao',
        requiredRight: PERMISSIONS.MDM.VIEW,
      },
    ],
  },
  {
    key: '/system',
    label: 'Hệ thống',
    icon: <SettingOutlined />,
    requiredRight: PERMISSIONS.IAM.ACCOUNT_VIEW,
    children: [
      {
        key: '/system/accounts',
        label: 'Tài khoản & Phân quyền',
        requiredRight: PERMISSIONS.IAM.ACCOUNT_VIEW,
      },
      {
        key: '/system/logs',
        label: 'Nhật ký thao tác',
        requiredRight: PERMISSIONS.SYS.LOG_VIEW,
      },
    ],
  },
];

export const filterMenuByPermissions = (
  items: AppMenuItem[],
  hasPermission: (rightId: string) => boolean,
): AppMenuItem[] =>
  items.reduce<AppMenuItem[]>((acc, item) => {
    if (item.requiredRight && !hasPermission(item.requiredRight)) {
      return acc;
    }

    if (item.children) {
      const visibleChildren = filterMenuByPermissions(
        item.children,
        hasPermission,
      );
      if (visibleChildren.length === 0) {
        return acc;
      }
      acc.push({ ...item, children: visibleChildren });
      return acc;
    }

    acc.push(item);
    return acc;
  }, []);

export const findBreadcrumbLabels = (
  items: AppMenuItem[],
  pathname: string,
): string[] => {
  for (const item of items) {
    if (item.key === pathname) {
      return [item.label];
    }
    if (item.children) {
      const childLabels = findBreadcrumbLabels(item.children, pathname);
      if (childLabels.length > 0) {
        return [item.label, ...childLabels];
      }
    }
  }
  return [];
};
