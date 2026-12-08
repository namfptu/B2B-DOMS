import { useState } from 'react';
import {
  AppstoreOutlined,
  CarOutlined,
  DeleteOutlined,
  EditOutlined,
  IdcardOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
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
import {
  transportTypeApi,
  transportUnitApi,
  transportVehicleApi,
} from '@/api/vehicle.api';
import type { TransportVehicleDto } from '@/types/vehicle.types';

const { Title, Text } = Typography;

const STATUS_OPTIONS = [
  { label: 'Đang hoạt động', value: true },
  { label: 'Ngưng hoạt động', value: false },
];

function VehicleTab() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<TransportVehicleDto>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TransportVehicleDto | null>(
    null,
  );

  const { data: transportTypes = [] } = useQuery({
    queryKey: ['transport-types-active'],
    queryFn: () => transportTypeApi.getActive(),
  });

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'transport-vehicles',
      { currentPage, pageSize, keyWord: searchKeyword, isActive: isActiveFilter },
    ],
    queryFn: () =>
      transportVehicleApi.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        isActive: isActiveFilter,
      }),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['transport-vehicles'] });
    queryClient.invalidateQueries({ queryKey: ['transport-vehicles-active'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: TransportVehicleDto) => {
      const payload: TransportVehicleDto = {
        ...values,
        driver: values.driverName || values.driver || '',
        capacity: values.capacity || `${values.maxPayload} Tấn`,
      };
      if (editingItem?.id) {
        await transportVehicleApi.update({ ...editingItem, ...payload });
      } else {
        await transportVehicleApi.create(payload);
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
    mutationFn: async (record: TransportVehicleDto) => {
      await transportVehicleApi.update({
        ...record,
        isActive: !(record.isActive ?? true),
      });
    },
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => transportVehicleApi.remove(id),
    onSuccess: invalidateAll,
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true, maxPayload: 10 });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: TransportVehicleDto) => {
    setEditingItem(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      type: record.type,
      capacity: record.capacity ?? '',
      maxPayload: record.maxPayload,
      driverName: record.driverName ?? record.driver ?? '',
      driverPhone: record.driverPhone ?? '',
      driverIdCard: record.driverIdCard ?? '',
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const columns: ColumnsType<TransportVehicleDto> = [
    {
      title: 'Biển số / Mã xe',
      dataIndex: 'code',
      key: 'code',
      width: 150,
      render: (value: string) => (
        <Tag color="blue" style={{ fontWeight: 600, fontSize: 13 }}>
          {value}
        </Tag>
      ),
    },
    {
      title: 'Tên phương tiện',
      dataIndex: 'name',
      key: 'name',
      width: 240,
      render: (value: string, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{value}</Text>
          {record.transportTypeName && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.transportTypeName}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Tải trọng tối đa',
      dataIndex: 'maxPayload',
      key: 'maxPayload',
      width: 150,
      align: 'right',
      render: (value: number) => (
        <Badge
          color={value >= 15 ? 'geekblue' : 'cyan'}
          text={
            <Text strong>
              {Number(value || 0).toLocaleString('vi-VN', {
                maximumFractionDigits: 2,
              })}{' '}
              tấn
            </Text>
          }
        />
      ),
    },
    {
      title: 'Tài xế mặc định',
      dataIndex: 'driverName',
      key: 'driverName',
      width: 240,
      render: (_: unknown, record) => {
        const name = record.driverName || record.driver;
        if (!name && !record.driverPhone && !record.driverIdCard) {
          return <Text type="secondary">Chưa gán tài xế</Text>;
        }
        return (
          <Space direction="vertical" size={2}>
            {name && (
              <Space size={6}>
                <UserOutlined style={{ color: '#1677ff' }} />
                <Text strong>{name}</Text>
              </Space>
            )}
            <Space size={12}>
              {record.driverPhone && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <PhoneOutlined /> {record.driverPhone}
                </Text>
              )}
              {record.driverIdCard && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <IdcardOutlined /> {record.driverIdCard}
                </Text>
              )}
            </Space>
          </Space>
        );
      },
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
            title="Xác nhận xóa phương tiện?"
            description={`Bạn chắc chắn muốn xóa xe "${record.code}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
              loading={
                deleteMutation.isPending && deleteMutation.variables === record.id
              }
            >
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={9}>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm theo biển số, tên xe, tài xế, SĐT, CCCD..."
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onPressEnter={() => {
              setCurrentPage(1);
              setSearchKeyword(keywordInput.trim());
            }}
          />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Select
            allowClear
            style={{ width: '100%' }}
            placeholder="Trạng thái"
            options={STATUS_OPTIONS}
            value={isActiveFilter}
            onChange={(val) => {
              setCurrentPage(1);
              setIsActiveFilter(val);
            }}
          />
        </Col>
        <Col xs={12} sm={6} md={5}>
          <Space>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={() => {
                setCurrentPage(1);
                setSearchKeyword(keywordInput.trim());
              }}
            >
              Tìm kiếm
            </Button>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                setKeywordInput('');
                setSearchKeyword('');
                setIsActiveFilter(undefined);
                setCurrentPage(1);
                refetch();
              }}
            >
              Làm mới
            </Button>
          </Space>
        </Col>
        <Col xs={24} md={6} style={{ textAlign: 'right' }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleOpenCreate}
          >
            Thêm phương tiện
          </Button>
        </Col>
      </Row>

      <Table<TransportVehicleDto>
        rowKey={(record) => record.id || record.code}
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading || isFetching}
        scroll={{ x: 1000 }}
        pagination={{
          current: data?.currentPage ?? currentPage,
          pageSize: data?.pageSize ?? pageSize,
          total: data?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} phương tiện`,
          onChange: (page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          },
        }}
      />

      <Modal
        title={
          editingItem
            ? `Cập nhật phương tiện: ${editingItem.code}`
            : 'Thêm phương tiện vận tải'
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        okText={editingItem ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        width={680}
        destroyOnClose
      >
        <Form<TransportVehicleDto>
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
          initialValues={{ isActive: true, maxPayload: 10 }}
        >
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Biển số / Mã phương tiện"
                name="code"
                rules={[
                  {
                    required: true,
                    message: 'Vui lòng nhập biển số hoặc mã xe',
                  },
                ]}
              >
                <Input placeholder="VD: 51D-123.45" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Loại phương tiện"
                name="type"
                rules={[
                  { required: true, message: 'Vui lòng chọn loại phương tiện' },
                ]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn loại phương tiện"
                  options={transportTypes.map((t) => ({
                    label: `${t.code} - ${t.name}`,
                    value: t.code,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={14}>
              <Form.Item
                label="Tên / Mô tả phương tiện"
                name="name"
                rules={[
                  { required: true, message: 'Vui lòng nhập tên phương tiện' },
                ]}
              >
                <Input placeholder="VD: Xe bồn Hino 18 Tấn (Bồn LPG)" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item
                label="Tải trọng tối đa (Tấn)"
                name="maxPayload"
                rules={[
                  {
                    required: true,
                    message: 'Vui lòng nhập tải trọng tối đa',
                  },
                  {
                    type: 'number',
                    min: 0.01,
                    message: 'Tải trọng tối đa phải lớn hơn 0',
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0.01}
                  step={0.5}
                  precision={2}
                  addonAfter="Tấn"
                  placeholder="VD: 18.00"
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider plain style={{ margin: '8px 0 16px' }}>
            Hồ sơ tài xế mặc định (Kiểm soát cổng kho)
          </Divider>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item label="Họ tên tài xế" name="driverName">
                <Input
                  prefix={<UserOutlined />}
                  placeholder="VD: Nguyễn Văn Hùng"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Số điện thoại" name="driverPhone">
                <Input
                  prefix={<PhoneOutlined />}
                  placeholder="VD: 0909112233"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="CCCD / GPLX" name="driverIdCard">
                <Input
                  prefix={<IdcardOutlined />}
                  placeholder="VD: 079085001234"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Trạng thái hoạt động"
            name="isActive"
            valuePropName="checked"
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngưng" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

interface SimpleCodeNameRecord {
  id?: string;
  code: string;
  name: string;
  isActive?: boolean | null;
}

interface SimpleCatalogTabProps {
  queryKey: string;
  entityLabel: string;
  codeLabel: string;
  nameLabel: string;
  api: {
    search: (params: {
      currentPage?: number;
      pageSize?: number;
      keyWord?: string;
      isActive?: boolean;
    }) => Promise<{
      currentPage: number;
      pageSize: number;
      totalRecord: number;
      data: SimpleCodeNameRecord[];
    }>;
    create: (payload: SimpleCodeNameRecord) => Promise<unknown>;
    update: (payload: SimpleCodeNameRecord) => Promise<void>;
    remove: (id: string) => Promise<void>;
  };
  invalidateExtraKeys?: string[];
}

function SimpleCatalogTab({
  queryKey,
  entityLabel,
  codeLabel,
  nameLabel,
  api,
  invalidateExtraKeys = [],
}: SimpleCatalogTabProps) {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<SimpleCodeNameRecord>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SimpleCodeNameRecord | null>(
    null,
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      queryKey,
      { currentPage, pageSize, keyWord: searchKeyword, isActive: isActiveFilter },
    ],
    queryFn: () =>
      api.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        isActive: isActiveFilter,
      }),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: [queryKey] });
    invalidateExtraKeys.forEach((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    );
  };

  const saveMutation = useMutation({
    mutationFn: async (values: SimpleCodeNameRecord) => {
      if (editingItem?.id) {
        await api.update({ ...editingItem, ...values });
      } else {
        await api.create(values);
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
    mutationFn: async (record: SimpleCodeNameRecord) => {
      await api.update({
        ...record,
        isActive: !(record.isActive ?? true),
      });
    },
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.remove(id),
    onSuccess: invalidateAll,
  });

  const columns: ColumnsType<SimpleCodeNameRecord> = [
    {
      title: codeLabel,
      dataIndex: 'code',
      key: 'code',
      width: 180,
      render: (value: string) => <Text strong>{value}</Text>,
    },
    {
      title: nameLabel,
      dataIndex: 'name',
      key: 'name',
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
      width: 140,
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingItem(record);
              form.setFieldsValue({
                code: record.code,
                name: record.name,
                isActive: record.isActive ?? true,
              });
              setModalOpen(true);
            }}
          >
            Sửa
          </Button>
          <Popconfirm
            title={`Xác nhận xóa ${entityLabel}?`}
            description={`Bạn chắc chắn muốn xóa "${record.name}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
              loading={
                deleteMutation.isPending && deleteMutation.variables === record.id
              }
            >
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={9}>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder={`Tìm theo mã hoặc tên ${entityLabel}...`}
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onPressEnter={() => {
              setCurrentPage(1);
              setSearchKeyword(keywordInput.trim());
            }}
          />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Select
            allowClear
            style={{ width: '100%' }}
            placeholder="Trạng thái"
            options={STATUS_OPTIONS}
            value={isActiveFilter}
            onChange={(val) => {
              setCurrentPage(1);
              setIsActiveFilter(val);
            }}
          />
        </Col>
        <Col xs={12} sm={6} md={5}>
          <Space>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={() => {
                setCurrentPage(1);
                setSearchKeyword(keywordInput.trim());
              }}
            >
              Tìm kiếm
            </Button>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                setKeywordInput('');
                setSearchKeyword('');
                setIsActiveFilter(undefined);
                setCurrentPage(1);
                refetch();
              }}
            >
              Làm mới
            </Button>
          </Space>
        </Col>
        <Col xs={24} md={6} style={{ textAlign: 'right' }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingItem(null);
              form.resetFields();
              form.setFieldsValue({ isActive: true });
              setModalOpen(true);
            }}
          >
            Thêm {entityLabel}
          </Button>
        </Col>
      </Row>

      <Table<SimpleCodeNameRecord>
        rowKey={(record) => record.id || record.code}
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading || isFetching}
        pagination={{
          current: data?.currentPage ?? currentPage,
          pageSize: data?.pageSize ?? pageSize,
          total: data?.totalRecord ?? 0,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} bản ghi`,
          onChange: (page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          },
        }}
      />

      <Modal
        title={
          editingItem
            ? `Cập nhật ${entityLabel}: ${editingItem.code}`
            : `Thêm ${entityLabel}`
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        okText={editingItem ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form<SimpleCodeNameRecord>
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
          initialValues={{ isActive: true }}
        >
          <Form.Item
            label={codeLabel}
            name="code"
            rules={[{ required: true, message: `Vui lòng nhập ${codeLabel}` }]}
          >
            <Input placeholder="Nhập mã..." />
          </Form.Item>
          <Form.Item
            label={nameLabel}
            name="name"
            rules={[{ required: true, message: `Vui lòng nhập ${nameLabel}` }]}
          >
            <Input placeholder="Nhập tên..." />
          </Form.Item>
          <Form.Item
            label="Trạng thái hoạt động"
            name="isActive"
            valuePropName="checked"
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngưng" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export function VehicleListPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card>
        <Space direction="vertical" size={4}>
          <Title level={4} style={{ margin: 0 }}>
            Quản lý Đội xe, Tải trọng & Hồ sơ Tài xế (LOG-01)
          </Title>
          <Text type="secondary">
            Quản lý danh sách phương tiện vận tải, tải trọng tối đa (MaxPayload),
            thông tin tài xế, loại phương tiện và đơn vị vận tải phục vụ điều phối
            đơn hàng B2B-DOMS.
          </Text>
        </Space>
      </Card>

      <Card>
        <Tabs
          defaultActiveKey="vehicles"
          items={[
            {
              key: 'vehicles',
              label: (
                <span>
                  <CarOutlined /> Phương tiện vận tải
                </span>
              ),
              children: <VehicleTab />,
            },
            {
              key: 'types',
              label: (
                <span>
                  <AppstoreOutlined /> Loại phương tiện
                </span>
              ),
              children: (
                <SimpleCatalogTab
                  queryKey="transport-types"
                  entityLabel="loại phương tiện"
                  codeLabel="Mã loại xe"
                  nameLabel="Tên loại phương tiện"
                  api={transportTypeApi as unknown as SimpleCatalogTabProps['api']}
                  invalidateExtraKeys={['transport-types-active']}
                />
              ),
            },
            {
              key: 'units',
              label: (
                <span>
                  <TeamOutlined /> Đơn vị vận tải
                </span>
              ),
              children: (
                <SimpleCatalogTab
                  queryKey="transport-units"
                  entityLabel="đơn vị vận tải"
                  codeLabel="Mã đơn vị"
                  nameLabel="Tên đơn vị vận tải"
                  api={transportUnitApi as unknown as SimpleCatalogTabProps['api']}
                  invalidateExtraKeys={['transport-units-active']}
                />
              ),
            },
          ]}
        />
      </Card>
    </Space>
  );
}

export default VehicleListPage;
