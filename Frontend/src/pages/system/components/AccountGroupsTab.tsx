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
  Space,
  Switch,
  Table,
  Tag,
  Tree,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { accountGroupApi } from '@/api/iam.api';
import {
  collectAllKeys,
  extractCheckedLeafKeys,
  toAntdTreeData,
} from '@/pages/system/iamTreeUtils';
import type {
  AccountGroupCreatePayload,
  AccountGroupItem,
  AccountGroupSearchParams,
} from '@/types/iam.types';

export function AccountGroupsTab() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<AccountGroupSearchParams>({
    currentPage: 1,
    pageSize: 10,
    keyWord: '',
  });
  const [keywordInput, setKeywordInput] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm<AccountGroupCreatePayload>();

  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editForm] = Form.useForm();
  const [checkedRights, setCheckedRights] = useState<string[]>([]);
  const [halfCheckedRights, setHalfCheckedRights] = useState<string[]>([]);

  const { data: groupsPage, isLoading } = useQuery({
    queryKey: ['iam-account-groups', filters],
    queryFn: () => accountGroupApi.search(filters),
  });

  const { data: editingDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['iam-account-group-detail', editingGroupId],
    queryFn: () => accountGroupApi.getDetail(editingGroupId!),
    enabled: Boolean(editingGroupId),
  });

  const createMutation = useMutation({
    mutationFn: accountGroupApi.insert,
    onSuccess: () => {
      setCreateOpen(false);
      createForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ['iam-account-groups'] });
      queryClient.invalidateQueries({ queryKey: ['iam-account-groups-all'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: accountGroupApi.update,
    onSuccess: () => {
      setEditingGroupId(null);
      queryClient.invalidateQueries({ queryKey: ['iam-account-groups'] });
      queryClient.invalidateQueries({ queryKey: ['iam-account-groups-all'] });
      queryClient.invalidateQueries({
        queryKey: ['iam-account-group-detail'],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: accountGroupApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['iam-account-groups'] });
      queryClient.invalidateQueries({ queryKey: ['iam-account-groups-all'] });
    },
  });

  const openEditDrawer = async (id: string) => {
    setEditingGroupId(id);
    const detail = await queryClient.fetchQuery({
      queryKey: ['iam-account-group-detail', id],
      queryFn: () => accountGroupApi.getDetail(id),
    });
    editForm.setFieldsValue({
      id: detail.id,
      name: detail.name,
      notes: detail.notes,
      isActive: detail.isActive ?? true,
    });
    setCheckedRights(extractCheckedLeafKeys(detail.treeRight));
    setHalfCheckedRights([]);
  };

  const handleEditSubmit = async () => {
    const values = await editForm.validateFields();
    const combinedRights = Array.from(
      new Set([...checkedRights, ...halfCheckedRights]),
    ).filter((id) => id !== 'R');

    const members =
      editingDetail?.account_AccountGroups?.map((m) => ({
        userName: m.userName,
      })) ?? [];

    await updateMutation.mutateAsync({
      id: values.id,
      name: values.name,
      notes: values.notes,
      isActive: values.isActive,
      listAccountGroupRight: combinedRights.map((rightId) => ({ rightId })),
      account_AccountGroups: members,
    });
  };

  const columns: ColumnsType<AccountGroupItem> = [
    {
      title: 'Tên nhóm quyền',
      dataIndex: 'name',
      key: 'name',
      render: (val: string) => <Typography.Text strong>{val}</Typography.Text>,
    },
    {
      title: 'Ghi chú',
      dataIndex: 'notes',
      key: 'notes',
      render: (val?: string | null) => val || '-',
    },
    {
      title: 'Số thành viên',
      dataIndex: 'totalAccount',
      key: 'totalAccount',
      width: 130,
      align: 'center',
      render: (count?: number) => <Tag color="blue">{count ?? 0}</Tag>,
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
      width: 170,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditDrawer(record.id)}
          >
            Cấu hình quyền
          </Button>
          <Popconfirm
            title="Xóa nhóm quyền này?"
            description={`Xác nhận xóa nhóm "${record.name}"?`}
            onConfirm={() => deleteMutation.mutate(record.id)}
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
            placeholder="Tìm theo tên nhóm quyền..."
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
          Thêm nhóm quyền
        </Button>
      </Space>

      <Table<AccountGroupItem>
        rowKey="id"
        columns={columns}
        dataSource={groupsPage?.data ?? []}
        loading={isLoading}
        pagination={{
          current: filters.currentPage,
          pageSize: filters.pageSize,
          total: groupsPage?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} nhóm quyền`,
          onChange: (page, pageSize) =>
            setFilters((prev) => ({ ...prev, currentPage: page, pageSize })),
        }}
      />

      <Modal
        title="Thêm nhóm quyền mới"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={createMutation.isPending}
        okText="Tạo nhóm"
        cancelText="Hủy"
      >
        <Form
          form={createForm}
          layout="vertical"
          initialValues={{ isActive: true }}
          onFinish={(values) => createMutation.mutate(values)}
        >
          <Form.Item
            name="name"
            label="Tên nhóm quyền"
            rules={[{ required: true, message: 'Vui lòng nhập tên nhóm' }]}
          >
            <Input placeholder="VD: Quản trị hệ thống, Điều phối vận tải" />
          </Form.Item>
          <Form.Item name="notes" label="Ghi chú">
            <Input.TextArea rows={3} placeholder="Mô tả vai trò của nhóm" />
          </Form.Item>
          <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={`Cấu hình Nhóm quyền: ${editingDetail?.name ?? ''}`}
        open={Boolean(editingGroupId)}
        onClose={() => setEditingGroupId(null)}
        width={600}
        extra={
          <Space>
            <Button onClick={() => setEditingGroupId(null)}>Hủy</Button>
            <Button
              type="primary"
              loading={updateMutation.isPending}
              onClick={handleEditSubmit}
            >
              Lưu nhóm quyền
            </Button>
          </Space>
        }
      >
        <Form form={editForm} layout="vertical" disabled={isLoadingDetail}>
          <Form.Item name="id" hidden>
            <Input />
          </Form.Item>
          <Form.Item
            name="name"
            label="Tên nhóm quyền"
            rules={[{ required: true, message: 'Vui lòng nhập tên nhóm' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Divider />
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            Cây quyền của nhóm
          </Typography.Title>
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

export default AccountGroupsTab;
