import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu } from 'antd';
import type { MenuProps } from 'antd';
import { TruckOutlined } from '@ant-design/icons';
import {
  APP_MENU_ITEMS,
  filterMenuByPermissions,
  type AppMenuItem,
} from '@/config/menuConfig';
import { useAuthStore } from '@/store/authStore';

interface SiderMenuProps {
  collapsed: boolean;
}

const toAntdItems = (items: AppMenuItem[]): MenuProps['items'] =>
  items.map((item) => ({
    key: item.key,
    icon: item.icon,
    label: item.label,
    children: item.children ? toAntdItems(item.children) : undefined,
  }));

export function SiderMenu({ collapsed }: SiderMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const visibleItems = useMemo(
    () => filterMenuByPermissions(APP_MENU_ITEMS, hasPermission),
    [hasPermission],
  );

  const antdItems = useMemo(() => toAntdItems(visibleItems), [visibleItems]);

  const defaultOpenKeys = useMemo(() => {
    const parent = visibleItems.find((item) =>
      item.children?.some((c) => c.key === location.pathname),
    );
    return parent ? [parent.key] : [];
  }, [visibleItems, location.pathname]);

  const handleClick: MenuProps['onClick'] = ({ key }) => {
    if (key.startsWith('/')) {
      navigate(key);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        onClick={() => navigate('/')}
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? '0 12px' : '0 20px',
          gap: 10,
          cursor: 'pointer',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          color: '#FFFFFF',
          fontWeight: 700,
          fontSize: 16,
          letterSpacing: 0.4,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: '#1677FF',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <TruckOutlined />
        </div>
        {!collapsed && <span>B2B-DOMS</span>}
      </div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        defaultOpenKeys={defaultOpenKeys}
        items={antdItems}
        onClick={handleClick}
        style={{ borderInlineEnd: 0, flex: 1, paddingTop: 8 }}
      />
    </div>
  );
}

export default SiderMenu;
