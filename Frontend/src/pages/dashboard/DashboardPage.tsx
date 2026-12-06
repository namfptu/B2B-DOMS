import { Button, Card, Descriptions, Space, Tag, Typography } from 'antd';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

const { Title, Text } = Typography;

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, permissions, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div style={{ padding: 24, maxWidth: 960, margin: '0 auto' }}>
      <Card>
        <Space
          style={{ width: '100%', justifyContent: 'space-between', marginBottom: 20 }}
          align="center"
        >
          <Space>
            <UserOutlined style={{ fontSize: 22, color: '#1677FF' }} />
            <div>
              <Title level={4} style={{ margin: 0 }}>
                SMO-DOMS Dashboard
              </Title>
              <Text type="secondary">
                Phiên đăng nhập đã được xác thực thành công (AUTH-01)
              </Text>
            </div>
          </Space>

          <Button
            danger
            icon={<LogoutOutlined />}
            onClick={handleLogout}
          >
            Đăng xuất
          </Button>
        </Space>

        <Descriptions bordered column={2} size="small">
          <Descriptions.Item label="Tên đăng nhập">
            {user?.userName || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Họ và tên">
            {user?.fullName || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Loại tài khoản">
            <Tag color="blue">{user?.accountType || 'N/A'}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Số quyền (Rights)">
            <Tag color="green">{permissions.length} quyền</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Email">
            {user?.email || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Số điện thoại">
            {user?.phoneNumber || '-'}
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}

export default DashboardPage;
