import { Card, Descriptions, Space, Tag, Typography } from 'antd';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

const { Title, Text } = Typography;

export function DashboardPage() {
  const { user, permissions } = useAuthStore();

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card>
        <Space align="center" style={{ marginBottom: 16 }}>
          <SafetyCertificateOutlined style={{ fontSize: 22, color: '#1677FF' }} />
          <div>
            <Title level={4} style={{ margin: 0 }}>
              B2B-DOMS Dashboard
            </Title>
            <Text type="secondary">
              Phiên làm việc đã được xác thực &amp; phân quyền RBAC (IAM-02)
            </Text>
          </div>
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
          <Descriptions.Item label="Nhóm quyền">
            {user?.accountGroups?.length
              ? user.accountGroups.map((g) => (
                  <Tag key={g.id ?? g.name} color="purple">
                    {g.name}
                  </Tag>
                ))
              : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Email">
            {user?.email || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Số điện thoại">
            {user?.phoneNumber || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Danh sách quyền (Rights)" span={2}>
            {permissions.length > 0 ? (
              <Space wrap size={[6, 6]}>
                {permissions.map((right) => (
                  <Tag key={right} color="green">
                    {right}
                  </Tag>
                ))}
              </Space>
            ) : (
              <Text type="secondary">Chưa có quyền được gán</Text>
            )}
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </Space>
  );
}

export default DashboardPage;
