import { useState } from 'react';
import {
  BankOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { customerApi } from '@/api/customer.api';
import { storageApi, storeApi, unLoadPointApi } from '@/api/storage.api';
import type {
  StorageDto,
  StoreDto,
  UnLoadPointDto,
} from '@/types/storage.types';

const { Title, Text } = Typography;

const STATUS_OPTIONS = [
  { label: 'Đang hoạt động', value: true },
  { label: 'Ngưng hoạt động', value: false },
];

function StorageTab() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<StorageDto>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StorageDto | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'storages',
      { currentPage, pageSize, keyWord: searchKeyword, isActive: isActiveFilter },
    ],
    queryFn: () =>
      storageApi.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        isActive: isActiveFilter,
      }),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['storages'] });
    queryClient.invalidateQueries({ queryKey: ['storages-active'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: StorageDto) => {
      if (editingItem?.id) {
        await storageApi.update({ ...editingItem, ...values });
      } else {
        await storageApi.create(values);
      }
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingItem(null);
      form.resetFields();
      invalidateAll();
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async (record: StorageDto) => {
      await storageApi.update({
        ...record,
        isActive: !(record.isActive ?? true),
      });
    },
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => storageApi.remove(id),
    onSuccess: invalidateAll,
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: StorageDto) => {
    setEditingItem(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const columns: ColumnsType<StorageDto> = [
    {
      title: 'Mã kho',
      dataIndex: 'code',
      key: 'code',
      width: 160,
      render: (value: string) => <Text strong>{value}</Text>,
    },
    {
      title: 'Tên kho xuất hàng',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => value,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 190,
      align: 'center',
      render: (value: boolean | null | undefined, record) => {
        const active = value !== false;
        return (
          <Space size="small">
            <Switch
              size="small"
              checked={active}
              loading={
                toggleActiveMutation.isPending &&
                toggleActiveMutation.variables?.id === record.id
              }
              onChange={() => toggleActiveMutation.mutate(record)}
            />
            <Tag color={active ? 'success' : 'default'}>
              {active ? 'Hoạt động' : 'Ngưng'}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 150,
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenEdit(record)}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xóa kho xuất hàng"
            description={`Bạn chắc chắn muốn xóa kho "${record.name}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Space wrap>
          <Input
            allowClear
            style={{ width: 280 }}
            placeholder="Tìm mã kho, tên kho..."
            prefix={<SearchOutlined />}
            value={keywordInput}
            onChange={(e) => {
              const next = e.target.value;
              setKeywordInput(next);
              if (!next) {
                setSearchKeyword('');
                setCurrentPage(1);
              }
            }}
            onPressEnter={() => {
              setSearchKeyword(keywordInput.trim());
              setCurrentPage(1);
            }}
          />
          <Select
            allowClear
            style={{ width: 170 }}
            placeholder="Trạng thái"
            value={isActiveFilter}
            options={STATUS_OPTIONS}
            onChange={(val) => {
              setIsActiveFilter(val);
              setCurrentPage(1);
            }}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={() => {
              setSearchKeyword(keywordInput.trim());
              setCurrentPage(1);
            }}
          >
            Tìm kiếm
          </Button>
          <Button
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Làm mới
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleOpenCreate}
        >
          Thêm kho xuất hàng
        </Button>
      </div>

      <Table<StorageDto>
        rowKey={(record) => record.id ?? record.code}
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading}
        pagination={{
          current: data?.currentPage ?? currentPage,
          pageSize: data?.pageSize ?? pageSize,
          total: data?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} kho xuất hàng`,
          onChange: (page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          },
        }}
      />

      <Modal
        title={
          editingItem
            ? `Cập nhật kho xuất hàng — ${editingItem.code}`
            : 'Thêm mới kho xuất hàng'
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onOk={() => form.submit()}
        okText={editingItem ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        confirmLoading={saveMutation.isPending}
        destroyOnClose
      >
        <Form<StorageDto>
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Form.Item
            name="code"
            label="Mã kho"
            rules={[{ required: true, message: 'Vui lòng nhập mã kho' }]}
          >
            <Input placeholder="VD: KHO-HCM" />
          </Form.Item>
          <Form.Item
            name="name"
            label="Tên kho xuất hàng"
            rules={[{ required: true, message: 'Vui lòng nhập tên kho' }]}
          >
            <Input placeholder="VD: Kho tổng Nhà Bè - TP.HCM" />
          </Form.Item>
          <Form.Item
            name="isActive"
            label="Trạng thái hoạt động"
            valuePropName="checked"
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngưng" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

function StoreTab() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<StoreDto>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StoreDto | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'stores',
      { currentPage, pageSize, keyWord: searchKeyword, isActive: isActiveFilter },
    ],
    queryFn: () =>
      storeApi.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        isActive: isActiveFilter,
      }),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['stores'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: StoreDto) => {
      if (editingItem?.id) {
        await storeApi.update({ ...editingItem, ...values });
      } else {
        await storeApi.create(values);
      }
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingItem(null);
      form.resetFields();
      invalidateAll();
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async (record: StoreDto) => {
      await storeApi.update({
        ...record,
        isActive: !(record.isActive ?? true),
      });
    },
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => storeApi.remove(id),
    onSuccess: invalidateAll,
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: StoreDto) => {
    setEditingItem(record);
    form.setFieldsValue({
      code: record.code,
      text: record.text,
      orgCode: record.orgCode,
      dischardPoint: record.dischardPoint,
      phone: record.phone,
      email: record.email,
      description: record.description,
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const columns: ColumnsType<StoreDto> = [
    {
      title: 'Mã cửa hàng',
      dataIndex: 'code',
      key: 'code',
      width: 140,
      render: (value: string) => <Text strong>{value}</Text>,
    },
    {
      title: 'Tên cửa hàng / Điểm bán',
      dataIndex: 'text',
      key: 'text',
      width: 240,
      render: (value: string, record) => (
        <div>
          <div className="font-medium">{value}</div>
          {record.description && (
            <Text type="secondary" className="text-xs">
              {record.description}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: 'Mã đơn vị',
      dataIndex: 'orgCode',
      key: 'orgCode',
      width: 120,
      render: (value?: string) => (value ? <Tag>{value}</Tag> : '—'),
    },
    {
      title: 'Điểm dỡ mặc định',
      dataIndex: 'dischardPoint',
      key: 'dischardPoint',
      width: 150,
      render: (value?: string) =>
        value ? <Tag color="blue">{value}</Tag> : '—',
    },
    {
      title: 'Liên hệ',
      key: 'contact',
      width: 200,
      render: (_, record) => (
        <div className="text-xs">
          <div>{record.phone || '—'}</div>
          <Text type="secondary">{record.email || '—'}</Text>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 180,
      align: 'center',
      render: (value: boolean | null | undefined, record) => {
        const active = value !== false;
        return (
          <Space size="small">
            <Switch
              size="small"
              checked={active}
              loading={
                toggleActiveMutation.isPending &&
                toggleActiveMutation.variables?.id === record.id
              }
              onChange={() => toggleActiveMutation.mutate(record)}
            />
            <Tag color={active ? 'success' : 'default'}>
              {active ? 'Hoạt động' : 'Ngưng'}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 140,
      align: 'center',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenEdit(record)}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xóa cửa hàng"
            description={`Bạn chắc chắn muốn xóa cửa hàng "${record.text}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Space wrap>
          <Input
            allowClear
            style={{ width: 290 }}
            placeholder="Tìm mã, tên cửa hàng, mã đơn vị, SĐT..."
            prefix={<SearchOutlined />}
            value={keywordInput}
            onChange={(e) => {
              const next = e.target.value;
              setKeywordInput(next);
              if (!next) {
                setSearchKeyword('');
                setCurrentPage(1);
              }
            }}
            onPressEnter={() => {
              setSearchKeyword(keywordInput.trim());
              setCurrentPage(1);
            }}
          />
          <Select
            allowClear
            style={{ width: 170 }}
            placeholder="Trạng thái"
            value={isActiveFilter}
            options={STATUS_OPTIONS}
            onChange={(val) => {
              setIsActiveFilter(val);
              setCurrentPage(1);
            }}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={() => {
              setSearchKeyword(keywordInput.trim());
              setCurrentPage(1);
            }}
          >
            Tìm kiếm
          </Button>
          <Button
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Làm mới
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleOpenCreate}
        >
          Thêm cửa hàng
        </Button>
      </div>

      <Table<StoreDto>
        rowKey={(record) => record.id ?? record.code}
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading}
        scroll={{ x: 1050 }}
        pagination={{
          current: data?.currentPage ?? currentPage,
          pageSize: data?.pageSize ?? pageSize,
          total: data?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} cửa hàng`,
          onChange: (page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          },
        }}
      />

      <Modal
        title={
          editingItem
            ? `Cập nhật cửa hàng — ${editingItem.code}`
            : 'Thêm mới cửa hàng / điểm bán'
        }
        open={modalOpen}
        width={680}
        onCancel={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onOk={() => form.submit()}
        okText={editingItem ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        confirmLoading={saveMutation.isPending}
        destroyOnClose
      >
        <Form<StoreDto>
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="code"
                label="Mã cửa hàng"
                rules={[{ required: true, message: 'Vui lòng nhập mã cửa hàng' }]}
              >
                <Input placeholder="VD: STR-HCM01" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="orgCode" label="Mã đơn vị (OrgCode)">
                <Input placeholder="VD: ORG-MN" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item
                name="text"
                label="Tên cửa hàng / Điểm bán"
                rules={[{ required: true, message: 'Vui lòng nhập tên cửa hàng' }]}
              >
                <Input placeholder="VD: Cửa hàng Gas & VLXD Quận 7" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="dischardPoint" label="Mã điểm dỡ mặc định">
                <Input placeholder="VD: UDP-TP01" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="phone" label="Số điện thoại">
                <Input placeholder="VD: 02838123456" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="email"
                label="Email"
                rules={[{ type: 'email', message: 'Email không đúng định dạng' }]}
              >
                <Input placeholder="VD: store@smo-doms.vn" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="isActive"
                label="Trạng thái hoạt động"
                valuePropName="checked"
              >
                <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngưng" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="description" label="Mô tả / Ghi chú">
                <Input.TextArea rows={2} placeholder="Ghi chú khu vực hoặc tuyến giao..." />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
}

function UnLoadPointTab() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<UnLoadPointDto>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [customerFilter, setCustomerFilter] = useState<string | undefined>(
    undefined,
  );
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UnLoadPointDto | null>(null);

  const { data: customers } = useQuery({
    queryKey: ['customers-all'],
    queryFn: () => customerApi.getAll(),
  });

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'unload-points',
      {
        currentPage,
        pageSize,
        keyWord: searchKeyword,
        customerId: customerFilter,
        isActive: isActiveFilter,
      },
    ],
    queryFn: () =>
      unLoadPointApi.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        customerId: customerFilter,
        isActive: isActiveFilter,
      }),
  });

  const customerOptions = (customers ?? []).map((c) => ({
    label: `${c.customerCode} — ${c.fullName}`,
    value: c.customerCode,
  }));

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['unload-points'] });
    queryClient.invalidateQueries({ queryKey: ['unload-points-active'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: UnLoadPointDto) => {
      if (editingItem?.id) {
        await unLoadPointApi.update({ ...editingItem, ...values });
      } else {
        await unLoadPointApi.create(values);
      }
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingItem(null);
      form.resetFields();
      invalidateAll();
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async (record: UnLoadPointDto) => {
      await unLoadPointApi.update({
        ...record,
        isActive: !(record.isActive ?? true),
      });
    },
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => unLoadPointApi.remove(id),
    onSuccess: invalidateAll,
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({
      customerId: customerFilter,
      isActive: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: UnLoadPointDto) => {
    setEditingItem(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      customerId: record.customerId,
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const columns: ColumnsType<UnLoadPointDto> = [
    {
      title: 'Mã điểm dỡ',
      dataIndex: 'code',
      key: 'code',
      width: 140,
      render: (value: string) => <Text strong>{value}</Text>,
    },
    {
      title: 'Tên / Địa chỉ điểm dỡ hàng',
      dataIndex: 'name',
      key: 'name',
      render: (value: string) => value,
    },
    {
      title: 'Khách hàng sở hữu',
      key: 'customer',
      width: 280,
      render: (_, record) => (
        <div>
          <Tag color="geekblue">{record.customerId}</Tag>
          <span>{record.customerName || '—'}</span>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 180,
      align: 'center',
      render: (value: boolean | null | undefined, record) => {
        const active = value !== false;
        return (
          <Space size="small">
            <Switch
              size="small"
              checked={active}
              loading={
                toggleActiveMutation.isPending &&
                toggleActiveMutation.variables?.id === record.id
              }
              onChange={() => toggleActiveMutation.mutate(record)}
            />
            <Tag color={active ? 'success' : 'default'}>
              {active ? 'Hoạt động' : 'Ngưng'}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 150,
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenEdit(record)}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xóa điểm dỡ hàng"
            description={`Bạn chắc chắn muốn xóa điểm dỡ "${record.name}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Space wrap>
          <Input
            allowClear
            style={{ width: 240 }}
            placeholder="Tìm mã, tên điểm dỡ..."
            prefix={<SearchOutlined />}
            value={keywordInput}
            onChange={(e) => {
              const next = e.target.value;
              setKeywordInput(next);
              if (!next) {
                setSearchKeyword('');
                setCurrentPage(1);
              }
            }}
            onPressEnter={() => {
              setSearchKeyword(keywordInput.trim());
              setCurrentPage(1);
            }}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: 260 }}
            placeholder="Lọc theo khách hàng"
            value={customerFilter}
            options={customerOptions}
            onChange={(val) => {
              setCustomerFilter(val);
              setCurrentPage(1);
            }}
          />
          <Select
            allowClear
            style={{ width: 160 }}
            placeholder="Trạng thái"
            value={isActiveFilter}
            options={STATUS_OPTIONS}
            onChange={(val) => {
              setIsActiveFilter(val);
              setCurrentPage(1);
            }}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={() => {
              setSearchKeyword(keywordInput.trim());
              setCurrentPage(1);
            }}
          >
            Tìm kiếm
          </Button>
          <Button
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Làm mới
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleOpenCreate}
        >
          Thêm điểm dỡ hàng
        </Button>
      </div>

      <Table<UnLoadPointDto>
        rowKey={(record) => record.id ?? record.code}
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading}
        pagination={{
          current: data?.currentPage ?? currentPage,
          pageSize: data?.pageSize ?? pageSize,
          total: data?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} điểm dỡ hàng`,
          onChange: (page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          },
        }}
      />

      <Modal
        title={
          editingItem
            ? `Cập nhật điểm dỡ hàng — ${editingItem.code}`
            : 'Thêm mới điểm dỡ hàng khách hàng'
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onOk={() => form.submit()}
        okText={editingItem ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        confirmLoading={saveMutation.isPending}
        destroyOnClose
      >
        <Form<UnLoadPointDto>
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Form.Item
            name="customerId"
            label="Khách hàng"
            rules={[{ required: true, message: 'Vui lòng chọn khách hàng' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Chọn khách hàng sở hữu điểm dỡ"
              options={customerOptions}
            />
          </Form.Item>
          <Form.Item
            name="code"
            label="Mã điểm dỡ hàng"
            rules={[{ required: true, message: 'Vui lòng nhập mã điểm dỡ' }]}
          >
            <Input placeholder="VD: UDP-TP01" />
          </Form.Item>
          <Form.Item
            name="name"
            label="Tên / Địa chỉ điểm dỡ hàng"
            rules={[{ required: true, message: 'Vui lòng nhập tên điểm dỡ' }]}
          >
            <Input placeholder="VD: Kho Tuấn Phát - Quận 7, TP.HCM" />
          </Form.Item>
          <Form.Item
            name="isActive"
            label="Trạng thái hoạt động"
            valuePropName="checked"
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngưng" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export default function StorageListPage() {
  return (
    <div className="space-y-4">
      <div>
        <Title level={3} className="!mb-1">
          Kho bãi & Điểm giao nhận
        </Title>
        <Text type="secondary">
          Quản lý kho xuất hàng (Storage), cửa hàng / điểm bán (Store) và điểm
          dỡ hàng theo từng khách hàng B2B (UnLoadPoint) trên hệ thống SMO-DOMS.
        </Text>
      </div>

      <Card bordered={false} className="shadow-sm">
        <Tabs
          defaultActiveKey="storage"
          items={[
            {
              key: 'storage',
              label: (
                <span>
                  <BankOutlined /> Kho xuất hàng (Storage)
                </span>
              ),
              children: <StorageTab />,
            },
            {
              key: 'store',
              label: (
                <span>
                  <ShopOutlined /> Cửa hàng / Điểm bán (Store)
                </span>
              ),
              children: <StoreTab />,
            },
            {
              key: 'unload-point',
              label: (
                <span>
                  <EnvironmentOutlined /> Điểm dỡ hàng khách hàng (UnLoadPoint)
                </span>
              ),
              children: <UnLoadPointTab />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
