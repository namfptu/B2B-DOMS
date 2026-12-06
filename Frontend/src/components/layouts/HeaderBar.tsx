import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  Form,
  Input,
  Layout,
  Modal,
  Space,
  Tag,
  Typography,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  BellOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/store/authStore';

const { Header } = Layout;
const { Text } = Typography;

interface HeaderBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface ChangePasswordForm {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function HeaderBar({ collapsed, onToggleCollapse }: HeaderBarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [form] = Form.useForm<ChangePasswordForm>();

  const roleLabel =
    user?.accountGroups?.[0]?.name || user?.accountType || 'Nhân viên';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleChangePassword = async (values: ChangePasswordForm) => {
    if (!user?.userName) return;
    setPwdLoading(true);
    try {
      await authApi.changePassword({
        userName: user.userName,
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      setPwdModalOpen(false);
      form.resetFields();
    } finally {
      setPwdLoading(false);
    }
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: 'Đổi mật khẩu',
      onClick: () => setPwdModalOpen(true),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: handleLogout,
    },
  ];

  return (
    <>
      <Header
        style={{
          height: 64,
          padding: '0 20px',
          background: '#FFFFFF',
          borderBottom: '1px solid #F0F0F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <Space size={16} style={{ flex: 1 }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={onToggleCollapse}
            style={{ fontSize: 16 }}
          />
          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: '#8C8C8C' }} />}
            placeholder="Tìm nhanh mã đơn PO, khách hàng..."
            style={{ maxWidth: 340 }}
            onPressEnter={(e) => {
              const q = (e.target as HTMLInputElement).value.trim();
              if (q) {
                navigate(`/orders?keyword=${encodeURIComponent(q)}`);
              }
            }}
          />
        </Space>

        <Space size={20}>
          <Badge count={0} size="small">
            <Button
              type="text"
              shape="circle"
              icon={<BellOutlined style={{ fontSize: 18 }} />}
            />
          </Badge>

          <Dropdown menu={{ items: userMenuItems }} trigger={['click']}>
            <Space style={{ cursor: 'pointer' }}>
              <Avatar
                style={{ backgroundColor: '#1677FF' }}
                icon={<UserOutlined />}
              />
              <div style={{ lineHeight: 1.25 }}>
                <div>
                  <Text strong>{user?.fullName || user?.userName}</Text>
                </div>
                <Tag
                  color="blue"
                  style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: '16px' }}
                >
                  {roleLabel}
                </Tag>
              </div>
            </Space>
          </Dropdown>
        </Space>
      </Header>

      <Modal
        title="Đổi mật khẩu"
        open={pwdModalOpen}
        onCancel={() => {
          setPwdModalOpen(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={pwdLoading}
        okText="Cập nhật"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" onFinish={handleChangePassword}>
          <Form.Item
            name="oldPassword"
            label="Mật khẩu hiện tại"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới' },
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
            ]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu mới"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                },
              }),
            ]}
          >
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export default HeaderBar;
