import {
  ApartmentOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Card, Tabs, Typography } from 'antd';
import AccountGroupsTab from '@/pages/system/components/AccountGroupsTab';
import AccountsTab from '@/pages/system/components/AccountsTab';
import RightTreeTab from '@/pages/system/components/RightTreeTab';

export function AccountsPage() {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          <SafetyCertificateOutlined style={{ marginRight: 8 }} />
          Tài khoản & Phân quyền (IAM-02)
        </Typography.Title>
        <Typography.Text type="secondary">
          Quản trị tài khoản người dùng, nhóm quyền 2 tầng và cấu hình cây
          phân quyền hệ thống.
        </Typography.Text>
      </div>

      <Card>
        <Tabs
          defaultActiveKey="accounts"
          items={[
            {
              key: 'accounts',
              label: (
                <span>
                  <UserOutlined /> Tài khoản
                </span>
              ),
              children: <AccountsTab />,
            },
            {
              key: 'groups',
              label: (
                <span>
                  <TeamOutlined /> Nhóm quyền
                </span>
              ),
              children: <AccountGroupsTab />,
            },
            {
              key: 'right-tree',
              label: (
                <span>
                  <ApartmentOutlined /> Cây quyền hệ thống
                </span>
              ),
              children: <RightTreeTab />,
            },
          ]}
        />
      </Card>
    </div>
  );
}

export default AccountsPage;
