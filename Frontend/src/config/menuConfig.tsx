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
    requiredRight: 'R.PO.VIEW',
    children: [
      {
        key: '/orders',
        label: 'Danh sách đơn hàng',
        requiredRight: 'R.PO.VIEW',
      },
      {
        key: '/orders/create',
        label: 'Tạo đơn hàng',
        requiredRight: 'R.PO.CREATE',
      },
    ],
  },
  {
    key: '/returns',
    label: 'Trả hàng',
    icon: <RollbackOutlined />,
    requiredRight: 'R.PO.VIEW',
  },
  {
    key: '/inventory',
    label: 'Tồn kho',
    icon: <InboxOutlined />,
    requiredRight: 'R.INV.VIEW',
  },
  {
    key: '/vehicles',
    label: 'Vận tải',
    icon: <TruckOutlined />,
    requiredRight: 'R.MDM.VIEW',
  },
  {
    key: '/master-data',
    label: 'Danh mục',
    icon: <DatabaseOutlined />,
    requiredRight: 'R.MDM.VIEW',
    children: [
      {
        key: '/master-data/customers',
        label: 'Khách hàng & Công nợ',
        requiredRight: 'R.MDM.VIEW',
      },
      {
        key: '/master-data/products',
        label: 'Hàng hóa & ĐVT',
        requiredRight: 'R.MDM.VIEW',
      },
      {
        key: '/master-data/storages',
        label: 'Kho bãi & Điểm giao',
        requiredRight: 'R.MDM.VIEW',
      },
    ],
  },
  {
    key: '/system',
    label: 'Hệ thống',
    icon: <SettingOutlined />,
    requiredRight: 'R.IAM.ADMIN',
    children: [
      {
        key: '/system/accounts',
        label: 'Tài khoản & Phân quyền',
        requiredRight: 'R.IAM.ADMIN',
      },
      {
        key: '/system/logs',
        label: 'Nhật ký thao tác',
        requiredRight: 'R.IAM.ADMIN',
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
