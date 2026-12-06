import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Form,
  Input,
  Row,
  Space,
  Typography,
  message,
} from 'antd';
import {
  LockOutlined,
  LoginOutlined,
  SafetyCertificateOutlined,
  TruckOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/store/authStore';
import type { LoginRequest } from '@/types/auth.types';

const { Title, Text, Paragraph } = Typography;

interface LoginFormValues extends LoginRequest {
  remember?: boolean;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname || '/';

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (values: LoginFormValues) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await authApi.login({
        userName: values.userName.trim(),
        password: values.password,
      });

      if (values.remember) {
        localStorage.setItem('rememberedUserName', values.userName.trim());
      } else {
        localStorage.removeItem('rememberedUserName');
      }

      setAuth(result);
      message.success('Đăng nhập thành công');
      navigate(from, { replace: true });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể kết nối tới máy chủ. Vui lòng thử lại.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const rememberedUserName = localStorage.getItem('rememberedUserName') || '';

  return (
    <Row style={{ minHeight: '100vh', background: '#F5F7FA' }}>
      {/* Cột trái (55%): Banner Logistics */}
      <Col
        xs={0}
        lg={13}
        style={{
          background:
            'linear-gradient(135deg, #001529 0%, #002766 55%, #0958D9 100%)',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 56px',
        }}
      >
        <Space align="center" size={12}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: '#1677FF',
              display: 'grid',
              placeItems: 'center',
              fontSize: 22,
            }}
          >
            <TruckOutlined />
          </div>
          <div>
            <Title level={4} style={{ color: '#FFFFFF', margin: 0 }}>
              SMO-DOMS ENTERPRISE
            </Title>
            <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 12 }}>
              Distribution &amp; Order Management System
            </Text>
          </div>
        </Space>

        <div style={{ maxWidth: 520 }}>
          <Title
            level={1}
            style={{ color: '#FFFFFF', marginBottom: 16, lineHeight: 1.25 }}
          >
            Hệ thống Quản lý Phân phối &amp; Đơn hàng B2B Doanh nghiệp
          </Title>
          <Paragraph
            style={{
              color: 'rgba(255,255,255,0.82)',
              fontSize: 16,
              lineHeight: 1.7,
            }}
          >
            Điều phối đơn hàng, kiểm soát tải trọng phương tiện, giám sát tồn
            kho giữ hàng theo thời gian thực và quản lý công nợ đại lý tập
            trung.
          </Paragraph>
        </div>

        <Space size={24} style={{ color: 'rgba(255,255,255,0.72)' }}>
          <Space size={8}>
            <SafetyCertificateOutlined />
            <span>Bảo mật JWT &amp; Phân quyền RBAC 2 tầng</span>
          </Space>
        </Space>
      </Col>

      {/* Cột phải (45%): Card Đăng nhập */}
      <Col
        xs={24}
        lg={11}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Card
          style={{
            width: '100%',
            maxWidth: 420,
            boxShadow: '0 8px 24px rgba(0, 21, 41, 0.08)',
            borderRadius: 12,
          }}
        >
          <div style={{ marginBottom: 24, textAlign: 'center' }}>
            <Title level={3} style={{ marginBottom: 4 }}>
              Đăng nhập hệ thống
            </Title>
            <Text type="secondary">
              Sử dụng tài khoản SMO-DOMS được cấp để tiếp tục
            </Text>
          </div>

          {errorMsg && (
            <Alert
              type="error"
              showIcon
              title={errorMsg}
              style={{ marginBottom: 16 }}
            />
          )}

          <Form<LoginFormValues>
            layout="vertical"
            size="large"
            initialValues={{
              userName: rememberedUserName,
              remember: Boolean(rememberedUserName),
            }}
            onFinish={handleSubmit}
          >
            <Form.Item
              name="userName"
              label="Tên đăng nhập"
              rules={[
                { required: true, message: 'Vui lòng nhập tên đăng nhập' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#8C8C8C' }} />}
                placeholder="Nhập tên đăng nhập (vd: admin)"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#8C8C8C' }} />}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
              />
            </Form.Item>

            <Form.Item name="remember" valuePropName="checked">
              <Checkbox>Ghi nhớ đăng nhập</Checkbox>
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                icon={<LoginOutlined />}
                loading={loading}
                block
                style={{ height: 42 }}
              >
                Đăng nhập
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </Col>
    </Row>
  );
}

export default LoginPage;
