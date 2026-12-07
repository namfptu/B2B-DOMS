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
  Card,
  Col,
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
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { customerApi } from '@/api/customer.api';
import type { CustomerDto } from '@/types/customer.types';

const { Title, Text } = Typography;

const formatCurrency = (value?: number | null): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value ?? 0);

const numberFormatter = (value: number | string | undefined): string =>
  value !== undefined && value !== ''
    ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    : '';

const numberParser = (value: string | undefined): number =>
  Number((value ?? '').replace(/,/g, '')) || 0;

export function CustomerListPage() {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<CustomerDto>();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keywordInput, setKeywordInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(
    undefined,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerDto | null>(
    null,
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'customers',
      { currentPage, pageSize, keyWord: searchKeyword, isActive: isActiveFilter },
    ],
    queryFn: () =>
      customerApi.search({
        currentPage,
        pageSize,
        keyWord: searchKeyword || undefined,
        isActive: isActiveFilter,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: CustomerDto) => {
      if (editingCustomer?.id) {
        await customerApi.update({ ...editingCustomer, ...values });
      } else {
        await customerApi.create(values);
      }
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingCustomer(null);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => customerApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    form.resetFields();
    form.setFieldsValue({
      creditLimit: 0,
      currentDebt: 0,
      isActive: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (record: CustomerDto) => {
    setEditingCustomer(record);
    form.setFieldsValue({
      ...record,
      creditLimit: record.creditLimit ?? 0,
      currentDebt: record.currentDebt ?? 0,
      isActive: record.isActive ?? true,
    });
    setModalOpen(true);
  };

  const handleSearch = (value: string) => {
    setCurrentPage(1);
    setSearchKeyword(value.trim());
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    await saveMutation.mutateAsync(values);
  };

  const renderDebtStatusTag = (creditLimit: number, currentDebt: number) => {
    if (creditLimit > 0 && currentDebt > creditLimit) {
      return <Tag color="error">Vượt hạn mức</Tag>;
    }
    if (creditLimit > 0 && currentDebt >= creditLimit * 0.8) {
      return <Tag color="warning">Sắp vượt (≥80%)</Tag>;
    }
    if (creditLimit === 0 && currentDebt > 0) {
      return <Tag color="warning">Chưa cấp hạn mức</Tag>;
    }
    return <Tag color="success">An toàn</Tag>;
  };

  const columns: ColumnsType<CustomerDto> = [
    {
      title: 'Mã KH',
      dataIndex: 'customerCode',
      key: 'customerCode',
      width: 120,
      render: (code: string) => <Text strong>{code}</Text>,
    },
    {
      title: 'Tên khách hàng / Đại lý',
      dataIndex: 'fullName',
      key: 'fullName',
      minWidth: 220,
      render: (fullName: string, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{fullName}</div>
          {record.shortName && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.shortName}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: 'Mã số thuế',
      dataIndex: 'vatNumber',
      key: 'vatNumber',
      width: 130,
      render: (val?: string | null) => val || <Text type="secondary">-</Text>,
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      width: 130,
      render: (val?: string | null) => val || <Text type="secondary">-</Text>,
    },
    {
      title: 'Hạn mức công nợ',
      dataIndex: 'creditLimit',
      key: 'creditLimit',
      align: 'right',
      width: 155,
      render: (val: number) => formatCurrency(val),
    },
    {
      title: 'Công nợ hiện tại',
      dataIndex: 'currentDebt',
      key: 'currentDebt',
      align: 'right',
      width: 155,
      render: (val: number) => (
        <Text type={val > 0 ? 'warning' : undefined}>{formatCurrency(val)}</Text>
      ),
    },
    {
      title: 'Khả dụng',
      key: 'availableCredit',
      align: 'right',
      width: 210,
      render: (_, record) => {
        const creditLimit = record.creditLimit ?? 0;
        const currentDebt = record.currentDebt ?? 0;
        const available = creditLimit - currentDebt;

        return (
          <Space direction="vertical" size={2} style={{ alignItems: 'flex-end' }}>
            <Text strong type={available < 0 ? 'danger' : undefined}>
              {formatCurrency(available)}
            </Text>
            {renderDebtStatusTag(creditLimit, currentDebt)}
          </Space>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 130,
      align: 'center',
      render: (isActive?: boolean | null) =>
        isActive !== false ? (
          <Tag color="green">Hoạt động</Tag>
        ) : (
          <Tag color="default">Ngừng HĐ</Tag>
        ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 110,
      align: 'center',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleOpenEdit(record)}
            title="Sửa khách hàng"
          />
          {record.id && (
            <Popconfirm
              title="Xóa khách hàng"
              description={`Bạn chắc chắn muốn xóa khách hàng "${record.fullName}"?`}
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={() => deleteMutation.mutate(record.id!)}
            >
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                title="Xóa khách hàng"
              />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card>
        <Row justify="space-between" align="middle" gutter={[16, 16]}>
          <Col>
            <Space align="center">
              <Title level={4} style={{ margin: 0 }}>
                Quản lý Khách hàng &amp; Công nợ B2B
              </Title>
              <Tag color="blue">MDM-01</Tag>
            </Space>
          </Col>
          <Col>
            <Space wrap>
              <Input.Search
                allowClear
                placeholder="Tìm theo mã KH, tên, MST, SĐT..."
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onSearch={handleSearch}
                enterButton={<SearchOutlined />}
                style={{ width: 280 }}
              />
              <Select
                allowClear
                placeholder="Trạng thái"
                value={isActiveFilter}
                onChange={(val) => {
                  setCurrentPage(1);
                  setIsActiveFilter(val);
                }}
                style={{ width: 150 }}
                options={[
                  { label: 'Hoạt động', value: true },
                  { label: 'Ngừng hoạt động', value: false },
                ]}
              />
              <Button
                icon={<ReloadOutlined />}
                onClick={() => refetch()}
                loading={isFetching}
              >
                Làm mới
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleOpenCreate}
              >
                Thêm khách hàng
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card>
        <Table<CustomerDto>
          rowKey={(record) => record.id ?? record.customerCode}
          columns={columns}
          dataSource={data?.data ?? []}
          loading={isLoading || isFetching || deleteMutation.isPending}
          scroll={{ x: 1200 }}
          pagination={{
            current: data?.currentPage ?? currentPage,
            pageSize: data?.pageSize ?? pageSize,
            total: data?.totalRecord ?? 0,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `Tổng ${total} khách hàng`,
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
          }}
        />
      </Card>

      <Modal
        title={
          editingCustomer
            ? `Cập nhật khách hàng: ${editingCustomer.customerCode}`
            : 'Thêm mới khách hàng B2B'
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onOk={handleSubmit}
        confirmLoading={saveMutation.isPending}
        okText={editingCustomer ? 'Cập nhật' : 'Lưu khách hàng'}
        cancelText="Hủy"
        width={720}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Mã khách hàng"
                name="customerCode"
                rules={[
                  { required: true, message: 'Vui lòng nhập mã khách hàng' },
                ]}
              >
                <Input placeholder="VD: KH001" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Tên viết tắt" name="shortName">
                <Input placeholder="VD: VLXD Tuấn Phát" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Tên đầy đủ khách hàng / Đại lý"
            name="fullName"
            rules={[
              { required: true, message: 'Vui lòng nhập tên khách hàng' },
            ]}
          >
            <Input placeholder="VD: Công ty TNHH VLXD Tuấn Phát" />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item label="Mã số thuế" name="vatNumber">
                <Input placeholder="VD: 0101234567" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Số điện thoại" name="phone">
                <Input placeholder="VD: 0901234567" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                label="Email"
                name="email"
                rules={[{ type: 'email', message: 'Email không đúng định dạng' }]}
              >
                <Input placeholder="VD: contact@daily.vn" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Địa chỉ" name="address">
            <Input placeholder="Địa chỉ trụ sở / nhận thông báo" />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={10}>
              <Form.Item
                label="Hạn mức tín dụng (VNĐ)"
                name="creditLimit"
                rules={[
                  { required: true, message: 'Vui lòng nhập hạn mức' },
                  {
                    type: 'number',
                    min: 0,
                    message: 'Hạn mức không được âm',
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  step={1000000}
                  formatter={numberFormatter}
                  parser={numberParser}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item
                label="Công nợ hiện tại (VNĐ)"
                name="currentDebt"
                rules={[
                  { required: true, message: 'Vui lòng nhập công nợ' },
                  {
                    type: 'number',
                    min: 0,
                    message: 'Công nợ không được âm',
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  step={1000000}
                  formatter={numberFormatter}
                  parser={numberParser}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={4}>
              <Form.Item
                label="Hoạt động"
                name="isActive"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </Space>
  );
}

export default CustomerListPage;
