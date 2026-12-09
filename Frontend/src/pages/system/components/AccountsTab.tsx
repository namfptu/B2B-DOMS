import { useState } from 'react';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Divider,
  Drawer,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tree,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { accountApi, accountGroupApi } from '@/api/iam.api';
import {
  collectAllKeys,
  extractCheckedLeafKeys,
  toAntdTreeData,
} from '@/pages/system/iamTreeUtils';
import type {
  AccountCreatePayload,
  AccountItem,
  AccountSearchParams,
} from '@/types/iam.types';

const ACCOUNT_TYPE_OPTIONS = [
  { label: 'Nội bộ (INTERNAL)', value: 'INTERNAL' },
  { label: 'Khách hàng (CUSTOMER)', value: 'CUSTOMER' },
  { label: 'Tài xế (DRIVER)', value: 'DRIVER' },
];

export function AccountsTab() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<AccountSearchParams>({
    currentPage: 1,
    pageSize: 10,
    keyWord: '',
  });
  const [keywordInput, setKeywordInput] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm<AccountCreatePayload>();

  const [editingUserName, setEditingUserName] = useState<string | null>(null);
  const [editForm] = Form.useForm();
  const [checkedRights, setCheckedRights] = useState<string[]>([]);
  const [halfCheckedRights, setHalfCheckedRights] = useState<string[]>([]);

  const { data: accountsPage, isLoading } = useQuery({
    queryKey: ['iam-accounts', filters],
    queryFn: () => accountApi.search(filters),
  });

  const { data: allGroups = [] } = useQuery({
    queryKey: ['iam-account-groups-all'],
    queryFn: () => accountGroupApi.getAll(),
  });

  const { data: editingDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['iam-account-detail', editingUserName],
    queryFn: () => accountApi.getDetail(editingUserName!),
    enabled: Boolean(editingUserName),
  });

  const createMutation = useMutation({
    mutationFn: accountApi.insert,
    onSuccess: () => {
      setCreateOpen(false);
      createForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ['iam-accounts'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: accountApi.update,
    onSuccess: () => {
      setEditingUserName(null);
      queryClient.invalidateQueries({ queryKey: ['iam-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['iam-account-detail'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: accountApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['iam-accounts'] });
    },
  });

  const openEditDrawer = async (userName: string) => {
    setEditingUserName(userName);
    const detail = await queryClient.fetchQuery({
      queryKey: ['iam-account-detail', userName],
      queryFn: () => accountApi.getDetail(userName),
    });
    editForm.setFieldsValue({
      userName: detail.userName,
      fullName: detail.fullName,
      phoneNumber: detail.phoneNumber,
      email: detail.email,
      address: detail.address,
      accountType: detail.accountType,
      organizeCode: detail.organizeCode,
      isActive: detail.isActive ?? true,
      groupIds: detail.account_AccountGroups?.map((g) => g.groupId) ?? [],
    });
    setCheckedRights(extractCheckedLeafKeys(detail.treeRight));
    setHalfCheckedRights([]);
  };

  const handleEditSubmit = async () => {
    const values = await editForm.validateFields();
    const combinedRights = Array.from(
      new Set([...checkedRights, ...halfCheckedRights]),
    ).filter((id) => id !== 'R');

    await updateMutation.mutateAsync({
      userName: values.userName,
      fullName: values.fullName,
      phoneNumber: values.phoneNumber,
      email: values.email,
      address: values.address,
      accountType: values.accountType,
      organizeCode: values.organizeCode,
      isActive: values.isActive,
      account_AccountGroups: (values.groupIds as string[] | undefined)?.map(
        (groupId) => ({ groupId }),
      ) ?? [],
      accountRights: combinedRights.map((rightId) => ({ rightId })),
    });
  };

  const columns: ColumnsType<AccountItem> = [
    {
      title: 'Tên đăng nhập',
      dataIndex: 'userName',
      key: 'userName',
      width: 150,
      render: (val: string) => <Typography.Text strong>{val}</Typography.Text>,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      key: 'fullName',
      width: 180,
    },
    {
      title: 'Loại tài khoản',
      dataIndex: 'accountType',
      key: 'accountType',
      width: 130,
      render: (val?: string | null) =>
        val ? <Tag color="blue">{val}</Tag> : '-',
    },
    {
      title: 'Nhóm quyền',
      dataIndex: 'accountGroups',
      key: 'accountGroups',
      render: (groups?: AccountItem['accountGroups']) =>
        groups && groups.length > 0 ? (
          <Space wrap size={[4, 4]}>
            {groups.map((g) => (
              <Tag key={g.id} color="geekblue">
                {g.name}
              </Tag>
            ))}
          </Space>
        ) : (
          <Typography.Text type="secondary">Chưa gán nhóm</Typography.Text>
        ),
    },
    {
      title: 'Email / SĐT',
      key: 'contact',
      width: 200,
      render: (_, record) => (
        <div>
          <div>{record.email || '-'}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {record.phoneNumber || '-'}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 120,
      render: (active?: boolean | null) =>
        active !== false ? (
          <Tag color="success">Hoạt động</Tag>
        ) : (
          <Tag color="default">Đã khóa</Tag>
        ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditDrawer(record.userName)}
          >
            Phân quyền
          </Button>
          <Popconfirm
            title="Xóa tài khoản này?"
            description={`Xác nhận xóa tài khoản ${record.userName}?`}
            onConfirm={() => deleteMutation.mutate(record.userName)}
            okText="Xóa"
            cancelText="Hủy"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const treeData = toAntdTreeData(editingDetail?.treeRight);
  const expandedKeys = collectAllKeys(editingDetail?.treeRight);

  return (
    <div>
      <Space
        style={{
          marginBottom: 16,
          width: '100%',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <Space wrap>
          <Input
            placeholder="Tìm theo tên đăng nhập, họ tên..."
            prefix={<SearchOutlined />}
            allowClear
            style={{ width: 260 }}
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onPressEnter={() =>
              setFilters((prev) => ({
                ...prev,
                currentPage: 1,
                keyWord: keywordInput.trim(),
              }))
            }
          />
          <Select
            placeholder="Loại tài khoản"
            allowClear
            style={{ width: 180 }}
            options={ACCOUNT_TYPE_OPTIONS}
            value={filters.accountType}
            onChange={(val) =>
              setFilters((prev) => ({
                ...prev,
                currentPage: 1,
                accountType: val,
              }))
            }
          />
          <Button
            icon={<SearchOutlined />}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                currentPage: 1,
                keyWord: keywordInput.trim(),
              }))
            }
          >
            Tìm kiếm
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              setKeywordInput('');
              setFilters({ currentPage: 1, pageSize: 10, keyWord: '' });
            }}
          >
            Làm mới
          </Button>
        </Space>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
        >
          Thêm tài khoản
        </Button>
      </Space>

      <Table<AccountItem>
        rowKey="userName"
        columns={columns}
        dataSource={accountsPage?.data ?? []}
        loading={isLoading}
        scroll={{ x: 1000 }}
        pagination={{
          current: filters.currentPage,
          pageSize: filters.pageSize,
          total: accountsPage?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} tài khoản`,
          onChange: (page, pageSize) =>
            setFilters((prev) => ({ ...prev, currentPage: page, pageSize })),
        }}
      />

      <Modal
        title="Tạo tài khoản mới"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={createMutation.isPending}
        okText="Tạo tài khoản"
        cancelText="Hủy"
      >
        <Form
          form={createForm}
          layout="vertical"
          initialValues={{ accountType: 'INTERNAL', isActive: true }}
          onFinish={(values) => createMutation.mutate(values)}
        >
          <Form.Item
            name="userName"
            label="Tên đăng nhập"
            rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
          >
            <Input placeholder="VD: nguyenvana" />
          </Form.Item>
          <Form.Item
            name="fullName"
            label="Họ và tên"
            rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
          >
            <Input placeholder="VD: Nguyễn Văn A" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu (bỏ trống sẽ dùng mặc định <UserName>@123)"
          >
            <Input.Password placeholder="Nhập mật khẩu" />
          </Form.Item>
          <Form.Item name="accountType" label="Loại tài khoản">
            <Select options={ACCOUNT_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="email" label="Email">
            <Input placeholder="email@company.com" />
          </Form.Item>
          <Form.Item name="phoneNumber" label="Số điện thoại">
            <Input placeholder="09xxxxxxxx" />
          </Form.Item>
          <Form.Item name="organizeCode" label="Mã đơn vị (OrganizeCode)">
            <Input placeholder="VD: HQ" />
          </Form.Item>
          <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={`Cập nhật & Phân quyền: ${editingUserName ?? ''}`}
        open={Boolean(editingUserName)}
        onClose={() => setEditingUserName(null)}
        width={640}
        extra={
          <Space>
            <Button onClick={() => setEditingUserName(null)}>Hủy</Button>
            <Button
              type="primary"
              loading={updateMutation.isPending}
              onClick={handleEditSubmit}
            >
              Lưu thay đổi
            </Button>
          </Space>
        }
      >
        <Form form={editForm} layout="vertical" disabled={isLoadingDetail}>
          <Form.Item name="userName" label="Tên đăng nhập">
            <Input disabled />
          </Form.Item>
          <Space style={{ width: '100%' }} size="middle" wrap>
            <Form.Item
              name="fullName"
              label="Họ và tên"
              rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
              style={{ minWidth: 260 }}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="accountType"
              label="Loại tài khoản"
              style={{ minWidth: 200 }}
            >
              <Select options={ACCOUNT_TYPE_OPTIONS} />
            </Form.Item>
          </Space>
          <Space style={{ width: '100%' }} size="middle" wrap>
            <Form.Item
              name="email"
              label="Email"
              style={{ minWidth: 260 }}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="phoneNumber"
              label="Số điện thoại"
              style={{ minWidth: 200 }}
            >
              <Input />
            </Form.Item>
          </Space>
          <Form.Item name="isActive" label="Trạng thái hoạt động" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Divider />
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            Gán Nhóm quyền (Tầng 1)
          </Typography.Title>
          <Form.Item name="groupIds" label="Nhóm quyền">
            <Select
              mode="multiple"
              placeholder="Chọn nhóm quyền cho tài khoản"
              optionFilterProp="label"
              options={allGroups.map((g) => ({
                label: g.name,
                value: g.id,
              }))}
            />
          </Form.Item>

          <Divider />
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            Quyền riêng lẻ ngoài nhóm (Tầng 2)
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
            Tích chọn hoặc bỏ chọn các quyền riêng cho tài khoản. Hệ thống tự
            động lưu phần chênh lệch (IsAdded / IsRemoved) so với nhóm quyền.
          </Typography.Paragraph>
          {treeData.length > 0 && (
            <Tree
              checkable
              defaultExpandedKeys={expandedKeys}
              checkedKeys={checkedRights}
              onCheck={(checked, info) => {
                const keys = Array.isArray(checked) ? checked : checked.checked;
                setCheckedRights(keys.map(String));
                setHalfCheckedRights(
                  (info.halfCheckedKeys ?? []).map(String),
                );
              }}
              treeData={treeData}
            />
          )}
        </Form>
      </Drawer>
    </div>
  );
}

export default AccountsTab;
