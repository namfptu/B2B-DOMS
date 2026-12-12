import { useState } from 'react';
import {
  AppstoreOutlined,
  DeleteOutlined,
  EditOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Avatar,
  Button,
  Card,
  Col,
  Form,
  Image,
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
import {
  productApi,
  productTypeApi,
  unitProductApi,
} from '@/api/product.api';
import type {
  ProductListDto,
  ProductTypeDto,
  UnitProductDto,
} from '@/types/product.types';

const { Title, Text } = Typography;

type CatalogRecord = ProductTypeDto | UnitProductDto;

interface SimpleCatalogTabProps {
  queryKey: string;
  entityLabel: string;
  codePlaceholder: string;
  namePlaceholder: string;
  searchFn: (params: {
    currentPage?: number;
    pageSize?: number;
    keyWord?: string;
    isActive?: boolean;
  }) => Promise<{
    currentPage: number;
    pageSize: number;
    totalRecord: number;
    data: CatalogRecord[];
  }>;
  createFn: (payload: CatalogRecord) => Promise<unknown>;
  updateFn: (payload: CatalogRecord) => Promise<void>;
  removeFn: (id: string) => Promise<void>;
  invalidateKeys: string[];
}

function SimpleCatalogTab({
  queryKey,
  entityLabel,
  codePlaceholder,
  namePlaceholder,
  searchFn,
  createFn,
  updateFn,
  removeFn,
  invalidateKeys,
}: SimpleCatalogTabProps) {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<CatalogRecord>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogRecord | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      queryKey,
      { currentPage, pageSize, keyWord: searchKeyword, isActive: isActiveFilter },
    ],
    queryFn: () =>
      searchFn({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        isActive: isActiveFilter,
      }),
  });

  const invalidateAll = () => {
    invalidateKeys.forEach((key) => {
      queryClient.invalidateQueries({ queryKey: [key] });
    });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: CatalogRecord) => {
      if (editingItem?.id) {
        await updateFn({ ...editingItem, ...values });
      } else {
        await createFn(values);
      }
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingItem(null);
      form.resetFields();
      invalidateAll();
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (record: CatalogRecord) =>
      updateFn({ ...record, isActive: !(record.isActive ?? true) }),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => removeFn(id),
    onSuccess: invalidateAll,
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: CatalogRecord) => {
    setEditingItem(record);
    form.setFieldsValue({
      ...record,
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const handleSearch = () => {
    setCurrentPage(1);
    setSearchKeyword(keywordInput.trim());
  };

  const columns: ColumnsType<CatalogRecord> = [
    {
      title: 'Mã',
      dataIndex: 'code',
      key: 'code',
      width: 160,
      render: (code: string) => <Text strong>{code}</Text>,
    },
    {
      title: `Tên ${entityLabel.toLowerCase()}`,
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 180,
      render: (isActive: boolean | null | undefined, record) => {
        const active = isActive ?? true;
        return (
          <Space size="small">
            <Switch
              size="small"
              checked={active}
              loading={toggleStatusMutation.isPending}
              onChange={() => toggleStatusMutation.mutate(record)}
            />
            <Tag color={active ? 'green' : 'default'}>
              {active ? 'Hoạt động' : 'Ngừng'}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 120,
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenEdit(record)}
          />
          <Popconfirm
            title={`Xóa ${entityLabel.toLowerCase()}?`}
            description={`Bạn chắc chắn muốn xóa "${record.name}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              loading={deleteMutation.isPending}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }} align="middle">
        <Col xs={24} sm={12} md={8}>
          <Input
            allowClear
            placeholder={`Tìm theo mã hoặc tên ${entityLabel.toLowerCase()}...`}
            prefix={<SearchOutlined />}
            value={keywordInput}
            onChange={(e) => {
              const val = e.target.value;
              setKeywordInput(val);
              if (!val) {
                setCurrentPage(1);
                setSearchKeyword('');
              }
            }}
            onPressEnter={handleSearch}
          />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Select
            allowClear
            style={{ width: '100%' }}
            placeholder="Trạng thái"
            value={isActiveFilter}
            onChange={(val) => {
              setCurrentPage(1);
              setIsActiveFilter(val);
            }}
            options={[
              { label: 'Hoạt động', value: true },
              { label: 'Ngừng hoạt động', value: false },
            ]}
          />
        </Col>
        <Col xs={12} sm={6} md={12} style={{ textAlign: 'right' }}>
          <Space wrap>
            <Button type="primary" ghost onClick={handleSearch}>
              Tìm kiếm
            </Button>
            <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
              Làm mới
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreate}
            >
              Thêm {entityLabel.toLowerCase()}
            </Button>
          </Space>
        </Col>
      </Row>

      <Table<CatalogRecord>
        rowKey={(record) => record.id ?? record.code}
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading || isFetching}
        size="middle"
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
            ? `Cập nhật ${entityLabel.toLowerCase()}`
            : `Thêm ${entityLabel.toLowerCase()} mới`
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
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Form.Item
            name="code"
            label={`Mã ${entityLabel.toLowerCase()}`}
            rules={[
              { required: true, message: 'Vui lòng nhập mã' },
              { whitespace: true, message: 'Mã không được chỉ chứa khoảng trắng' },
            ]}
          >
            <Input
              placeholder={codePlaceholder}
              disabled={Boolean(editingItem)}
            />
          </Form.Item>
          <Form.Item
            name="name"
            label={`Tên ${entityLabel.toLowerCase()}`}
            rules={[
              { required: true, message: 'Vui lòng nhập tên' },
              { whitespace: true, message: 'Tên không được chỉ chứa khoảng trắng' },
            ]}
          >
            <Input placeholder={namePlaceholder} />
          </Form.Item>
          <Form.Item
            name="isActive"
            label="Trạng thái hoạt động"
            valuePropName="checked"
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngừng" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export function ProductListPage() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<ProductListDto>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductListDto | null>(
    null,
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'products',
      {
        currentPage,
        pageSize,
        keyWord: searchKeyword,
        type: typeFilter,
        isActive: isActiveFilter,
      },
    ],
    queryFn: () =>
      productApi.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        type: typeFilter,
        isActive: isActiveFilter,
      }),
  });

  const { data: productTypes = [] } = useQuery({
    queryKey: ['product-types-all'],
    queryFn: () => productTypeApi.getAll(),
  });

  const { data: unitProducts = [] } = useQuery({
    queryKey: ['unit-products-all'],
    queryFn: () => unitProductApi.getAll(),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ProductListDto) => {
      if (editingProduct?.id) {
        await productApi.update({ ...editingProduct, ...values });
      } else {
        await productApi.create(values);
      }
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingProduct(null);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (record: ProductListDto) =>
      productApi.update({
        ...record,
        isActive: !(record.isActive ?? true),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const handleOpenCreate = () => {
    setEditingProduct(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: ProductListDto) => {
    setEditingProduct(record);
    form.setFieldsValue({
      ...record,
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const handleSearch = () => {
    setCurrentPage(1);
    setSearchKeyword(keywordInput.trim());
  };

  const productColumns: ColumnsType<ProductListDto> = [
    {
      title: 'Ảnh',
      dataIndex: 'imageUrl',
      key: 'imageUrl',
      width: 72,
      align: 'center',
      render: (imageUrl?: string | null, record?: ProductListDto) =>
        imageUrl ? (
          <Image
            src={imageUrl}
            alt={record?.name}
            width={40}
            height={40}
            style={{ objectFit: 'cover', borderRadius: 6 }}
          />
        ) : (
          <Avatar
            shape="square"
            size={40}
            icon={<PictureOutlined />}
            style={{ backgroundColor: '#f0f5ff', color: '#1677ff' }}
          />
        ),
    },
    {
      title: 'Mã sản phẩm',
      dataIndex: 'code',
      key: 'code',
      width: 150,
      render: (code: string) => <Text strong>{code}</Text>,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
    },
    {
      title: 'Nhóm sản phẩm',
      dataIndex: 'productTypeName',
      key: 'type',
      width: 190,
      render: (name: string | null | undefined, record) => (
        <Tag color="blue">{name || record.type}</Tag>
      ),
    },
    {
      title: 'Đơn vị tính',
      dataIndex: 'unitProductName',
      key: 'unit',
      width: 150,
      render: (name: string | null | undefined, record) => (
        <Tag color="cyan">{name || record.unit}</Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 185,
      render: (isActive: boolean | null | undefined, record) => {
        const active = isActive ?? true;
        return (
          <Space size="small">
            <Switch
              size="small"
              checked={active}
              loading={toggleActiveMutation.isPending}
              onChange={() => toggleActiveMutation.mutate(record)}
            />
            <Tag color={active ? 'green' : 'default'}>
              {active ? 'Đang kích hoạt' : 'Ngừng bán'}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 120,
      align: 'center',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenEdit(record)}
          />
          <Popconfirm
            title="Xóa sản phẩm?"
            description={`Bạn chắc chắn muốn xóa sản phẩm "${record.name}"?`}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => record.id && deleteMutation.mutate(record.id)}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              loading={deleteMutation.isPending}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const activeProductTypes = productTypes.filter((t) => t.isActive ?? true);
  const activeUnitProducts = unitProducts.filter((u) => u.isActive ?? true);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0 }}>
            <AppstoreOutlined style={{ marginRight: 8 }} />
            Danh mục Sản phẩm &amp; Đơn vị tính
          </Title>
          <Text type="secondary">
            Quản lý hàng hóa SMO-DOMS, nhóm sản phẩm và đơn vị tính quy đổi
          </Text>
        </div>
      </div>

      <Card bordered={false}>
        <Tabs
          defaultActiveKey="products"
          items={[
            {
              key: 'products',
              label: 'Danh sách Sản phẩm',
              children: (
                <>
                  <Row
                    gutter={[12, 12]}
                    style={{ marginBottom: 16 }}
                    align="middle"
                  >
                    <Col xs={24} sm={12} md={7}>
                      <Input
                        allowClear
                        placeholder="Tìm theo mã hoặc tên sản phẩm..."
                        prefix={<SearchOutlined />}
                        value={keywordInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setKeywordInput(val);
                          if (!val) {
                            setCurrentPage(1);
                            setSearchKeyword('');
                          }
                        }}
                        onPressEnter={handleSearch}
                      />
                    </Col>
                    <Col xs={12} sm={6} md={5}>
                      <Select
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        style={{ width: '100%' }}
                        placeholder="Nhóm sản phẩm"
                        value={typeFilter}
                        onChange={(val) => {
                          setCurrentPage(1);
                          setTypeFilter(val);
                        }}
                        options={productTypes.map((pt) => ({
                          label: `${pt.name} (${pt.code})`,
                          value: pt.code,
                        }))}
                      />
                    </Col>
                    <Col xs={12} sm={6} md={4}>
                      <Select
                        allowClear
                        style={{ width: '100%' }}
                        placeholder="Trạng thái"
                        value={isActiveFilter}
                        onChange={(val) => {
                          setCurrentPage(1);
                          setIsActiveFilter(val);
                        }}
                        options={[
                          { label: 'Đang kích hoạt', value: true },
                          { label: 'Ngừng bán', value: false },
                        ]}
                      />
                    </Col>
                    <Col xs={24} md={8} style={{ textAlign: 'right' }}>
                      <Space wrap>
                        <Button type="primary" ghost onClick={handleSearch}>
                          Tìm kiếm
                        </Button>
                        <Button
                          icon={<ReloadOutlined />}
                          onClick={() => refetch()}
                        >
                          Làm mới
                        </Button>
                        <Button
                          type="primary"
                          icon={<PlusOutlined />}
                          onClick={handleOpenCreate}
                        >
                          Thêm sản phẩm
                        </Button>
                      </Space>
                    </Col>
                  </Row>

                  <Table<ProductListDto>
                    rowKey={(record) => record.id ?? record.code}
                    columns={productColumns}
                    dataSource={data?.data ?? []}
                    loading={isLoading || isFetching}
                    scroll={{ x: 960 }}
                    size="middle"
                    pagination={{
                      current: data?.currentPage ?? currentPage,
                      pageSize: data?.pageSize ?? pageSize,
                      total: data?.totalRecord ?? 0,
                      showSizeChanger: true,
                      showTotal: (total) => `Tổng ${total} sản phẩm`,
                      onChange: (page, size) => {
                        setCurrentPage(page);
                        setPageSize(size);
                      },
                    }}
                  />
                </>
              ),
            },
            {
              key: 'product-types',
              label: 'Nhóm sản phẩm',
              children: (
                <SimpleCatalogTab
                  queryKey="product-types"
                  entityLabel="Nhóm sản phẩm"
                  codePlaceholder="VD: GAS_BINH"
                  namePlaceholder="VD: Gas bình dân dụng"
                  searchFn={productTypeApi.search}
                  createFn={productTypeApi.create}
                  updateFn={productTypeApi.update}
                  removeFn={productTypeApi.remove}
                  invalidateKeys={[
                    'product-types',
                    'product-types-all',
                    'products',
                  ]}
                />
              ),
            },
            {
              key: 'unit-products',
              label: 'Đơn vị tính',
              children: (
                <SimpleCatalogTab
                  queryKey="unit-products"
                  entityLabel="Đơn vị tính"
                  codePlaceholder="VD: TAN, KG, BINH"
                  namePlaceholder="VD: Tấn, Kilogram, Bình"
                  searchFn={unitProductApi.search}
                  createFn={unitProductApi.create}
                  updateFn={unitProductApi.update}
                  removeFn={unitProductApi.remove}
                  invalidateKeys={[
                    'unit-products',
                    'unit-products-all',
                    'products',
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={
          editingProduct ? 'Cập nhật thông tin sản phẩm' : 'Thêm sản phẩm mới'
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingProduct(null);
        }}
        onOk={() => form.submit()}
        okText={editingProduct ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
        confirmLoading={saveMutation.isPending}
        width={600}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="code"
                label="Mã sản phẩm"
                rules={[
                  { required: true, message: 'Vui lòng nhập mã sản phẩm' },
                  {
                    whitespace: true,
                    message: 'Mã sản phẩm không được chỉ chứa khoảng trắng',
                  },
                ]}
              >
                <Input
                  placeholder="VD: LPG-12KG"
                  disabled={Boolean(editingProduct)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label="Tên sản phẩm"
                rules={[
                  { required: true, message: 'Vui lòng nhập tên sản phẩm' },
                  {
                    whitespace: true,
                    message: 'Tên sản phẩm không được chỉ chứa khoảng trắng',
                  },
                ]}
              >
                <Input placeholder="VD: Gas bình 12kg" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="type"
                label="Nhóm sản phẩm"
                rules={[
                  { required: true, message: 'Vui lòng chọn nhóm sản phẩm' },
                ]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn nhóm sản phẩm"
                  options={(editingProduct
                    ? productTypes
                    : activeProductTypes
                  ).map((pt) => ({
                    label: `${pt.name} (${pt.code})`,
                    value: pt.code,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="unit"
                label="Đơn vị tính"
                rules={[
                  { required: true, message: 'Vui lòng chọn đơn vị tính' },
                ]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn đơn vị tính"
                  options={(editingProduct
                    ? unitProducts
                    : activeUnitProducts
                  ).map((u) => ({
                    label: `${u.name} (${u.code})`,
                    value: u.code,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="isActive"
            label="Trạng thái kích hoạt"
            valuePropName="checked"
          >
            <Switch checkedChildren="Đang kích hoạt" unCheckedChildren="Ngừng" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ProductListPage;
