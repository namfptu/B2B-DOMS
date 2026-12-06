import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumb, Layout } from 'antd';
import { HomeOutlined } from '@ant-design/icons';
import HeaderBar from '@/components/layouts/HeaderBar';
import SiderMenu from '@/components/layouts/SiderMenu';
import { APP_MENU_ITEMS, findBreadcrumbLabels } from '@/config/menuConfig';

const { Sider, Content } = Layout;

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const breadcrumbItems = useMemo(() => {
    const labels = findBreadcrumbLabels(APP_MENU_ITEMS, location.pathname);
    return [
      {
        title: (
          <span
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/')}
          >
            <HomeOutlined /> Trang chủ
          </span>
        ),
      },
      ...labels
        .filter((label) => label !== 'Dashboard')
        .map((label) => ({ title: label })),
    ];
  }, [location.pathname, navigate]);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
        collapsedWidth={64}
        style={{
          background: '#001529',
          position: 'sticky',
          top: 0,
          height: '100vh',
          overflow: 'auto',
        }}
      >
        <SiderMenu collapsed={collapsed} />
      </Sider>

      <Layout style={{ background: '#F5F7FA' }}>
        <HeaderBar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />

        <div style={{ padding: '12px 20px 0' }}>
          <Breadcrumb items={breadcrumbItems} />
        </div>

        <Content style={{ padding: 16 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

export default MainLayout;
