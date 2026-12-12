import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
  EditOutlined,
  InboxOutlined,
  LockOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { inventoryApi } from '@/api/inventory.api';
import { productApi } from '@/api/product.api';
import { storageApi } from '@/api/storage.api';
import { PERMISSIONS } from '@/constants/permissions';
import { useAuthStore } from '@/store/authStore';
import type {
  InventoryAdjustDto,
  InventoryDto,
  InventorySearchParams,
  InventorySummaryDto,
} from '@/types/inventory.types';
import type { ProductListDto } from '@/types/product.types';
import type { StorageDto } from '@/types/storage.types';
import { isConcurrencyError } from '@/utils/apiHandler';

const { Title, Text } = Typography;

interface AdjustFormValues {
  storageCode: string;
  materialCode: string;
  totalQuantity: number;
  minStockLevel?: number | null;
  note?: string;
}

export function StockOverviewPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission(PERMISSIONS.INV.MANAGE);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<InventoryDto[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);
  const [summary, setSummary] = useState<InventorySummaryDto>({
    totalItems: 0,
    lowStockCount: 0,
    totalQuantitySum: 0,
    holdQuantitySum: 0,
    availableQuantitySum: 0,
  });

  const [storages, setStorages] = useState<StorageDto[]>([]);
  const [products, setProducts] = useState<ProductListDto[]>([]);

  const [storageFilter, setStorageFilter] = useState<string | undefined>(
    undefined,
  );
  const [keyWord, setKeyWord] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 20,
  });

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<InventoryDto | null>(null);
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [form] = Form.useForm<AdjustFormValues>();

  const loadMasterData = useCallback(async () => {
    try {
      const [storageList, productList] = await Promise.all([
        storageApi.getActive(),
        productApi.getActive(),
      ]);
      setStorages(storageList);
      setProducts(productList);
    } catch {
      // Master data options are non-blocking
    }
  }, []);

  const fetchInventory = useCallback(
    async (page = pagination.currentPage, size = pagination.pageSize) => {
      setLoading(true);
      try {
        const params: InventorySearchParams = {
          currentPage: page,
          pageSize: size,
          storageCode: storageFilter,
          keyWord: keyWord.trim() || undefined,
          lowStockOnly: lowStockOnly || undefined,
        };
        const [searchRes, summaryRes] = await Promise.all([
          inventoryApi.search(params),
          inventoryApi.getSummary(),
        ]);
        setData(searchRes.data);
        setTotalRecord(searchRes.totalRecord);
        setSummary(summaryRes);
        setPagination({
          currentPage: searchRes.currentPage,
          pageSize: searchRes.pageSize,
        });
      } catch {
        // Error handled by axios interceptor
      } finally {
        setLoading(false);
      }
    },
    [
      pagination.currentPage,
      pagination.pageSize,
      storageFilter,
      keyWord,
      lowStockOnly,
    ],
  );

  useEffect(() => {
    void loadMasterData();
  }, [loadMasterData]);

  useEffect(() => {
    void fetchInventory(1, pagination.pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageFilter, lowStockOnly]);

  const handleSearch = () => {
    void fetchInventory(1, pagination.pageSize);
  };

  const handleReset = () => {
    setStorageFilter(undefined);
    setKeyWord('');
    setLowStockOnly(false);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  const handleTableChange = (pag: TablePaginationConfig) => {
    void fetchInventory(pag.current ?? 1, pag.pageSize ?? 20);
  };

  const openAdjustModal = (record: InventoryDto | null) => {
    setAdjustTarget(record);
    if (record) {
      form.setFieldsValue({
        storageCode: record.storageCode,
        materialCode: record.materialCode,
        totalQuantity: record.totalQuantity,
        minStockLevel: record.minStockLevel ?? undefined,
        note: '',
      });
    } else {
      form.resetFields();
    }
    setAdjustOpen(true);
  };

  const handleAdjustSubmit = async () => {
    try {
      const values = await form.validateFields();
      setAdjustSubmitting(true);
      const payload: InventoryAdjustDto = {
        storageCode: values.storageCode,
        materialCode: values.materialCode,
        totalQuantity: values.totalQuantity,
        minStockLevel: values.minStockLevel ?? null,
        note: values.note?.trim() || undefined,
        rowVersion: adjustTarget?.rowVersion ?? null,
      };
      await inventoryApi.adjust(payload);
      setAdjustOpen(false);
      setAdjustTarget(null);
      await fetchInventory(pagination.currentPage, pagination.pageSize);
    } catch (err) {
      if (isConcurrencyError(err)) {
        setAdjustOpen(false);
        setAdjustTarget(null);
        await fetchInventory(pagination.currentPage, pagination.pageSize);
      }
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const columns: ColumnsType<InventoryDto> = [
    {
      title: 'Kho xuất',
      key: 'storage',
      width: 220,
      render: (_, r) => (
        <div>
          <Text strong>{r.storageCode}</Text>
          {r.storageName && (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.storageName}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Mặt hàng',
      key: 'material',
      width: 240,
      render: (_, r) => (
        <div>
          <Text strong>{r.materialCode}</Text>
          {r.materialName && (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.materialName}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'ĐVT',
      dataIndex: 'unitCode',
      key: 'unitCode',
      width: 80,
      align: 'center',
      render: (v?: string | null) => v || '—',
    },
    {
      title: 'Tổng tồn vật lý',
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
      width: 140,
      align: 'right',
      render: (v: number) => (
        <Text strong>{v.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}</Text>
      ),
    },
    {
      title: 'Đang giữ hàng',
      dataIndex: 'holdQuantity',
      key: 'holdQuantity',
      width: 140,
      align: 'right',
      render: (v: number) => (
        <Text type={v > 0 ? 'warning' : 'secondary'}>
          {v.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
        </Text>
      ),
    },
    {
      title: 'Tồn khả dụng',
      dataIndex: 'availableQuantity',
      key: 'availableQuantity',
      width: 140,
      align: 'right',
      render: (v: number, r) => (
        <Text strong type={r.isLowStock ? 'danger' : 'success'}>
          {v.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
        </Text>
      ),
    },
    {
      title: 'Định mức tối thiểu',
      dataIndex: 'minStockLevel',
      key: 'minStockLevel',
      width: 140,
      align: 'right',
      render: (v?: number | null) =>
        v != null
          ? v.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
          : '—',
    },
    {
      title: 'Cảnh báo',
      key: 'status',
      width: 140,
      align: 'center',
      render: (_, r) =>
        r.isLowStock ? (
          <Tag color="error" icon={<WarningOutlined />}>
            Dưới định mức
          </Tag>
        ) : (
          <Tag color="success">Đủ hàng</Tag>
        ),
    },
    ...(canManage
      ? [
          {
            title: 'Thao tác',
            key: 'action',
            width: 130,
            align: 'center' as const,
            fixed: 'right' as const,
            render: (_: unknown, r: InventoryDto) => (
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => openAdjustModal(r)}
              >
                Điều chỉnh
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row justify="space-between" align="middle">
        <Col>
          <Title level={4} style={{ margin: 0 }}>
            Giám sát Tồn kho Khả dụng & Giữ hàng
          </Title>
          <Text type="secondary">
            Theo dõi tồn vật lý, số lượng đang giữ cho đơn đã duyệt và tồn khả
            dụng theo từng kho
          </Text>
        </Col>
        {canManage && (
          <Col>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => openAdjustModal(null)}
            >
              Điều chỉnh / Nhập kho
            </Button>
          </Col>
        )}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Tổng dòng tồn kho"
              value={summary.totalItems}
              prefix={<InboxOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Đang giữ hàng"
              value={summary.holdQuantitySum}
              precision={2}
              prefix={<LockOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Tổng tồn khả dụng"
              value={summary.availableQuantitySum}
              precision={2}
              valueStyle={{ color: '#389e0d' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Cảnh báo tồn thấp"
              value={summary.lowStockCount}
              prefix={<WarningOutlined />}
              valueStyle={{
                color: summary.lowStockCount > 0 ? '#cf1322' : '#389e0d',
              }}
            />
          </Card>
        </Col>
      </Row>

      <Card size="small">
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={8} md={6}>
            <Select
              allowClear
              placeholder="Lọc theo kho xuất"
              style={{ width: '100%' }}
              value={storageFilter}
              onChange={(val) => setStorageFilter(val)}
              options={storages.map((s) => ({
                label: `${s.code} - ${s.name}`,
                value: s.code,
              }))}
            />
          </Col>
          <Col xs={24} sm={8} md={7}>
            <Input
              allowClear
              placeholder="Tìm mã kho, mã hàng, tên mặt hàng..."
              prefix={<SearchOutlined />}
              value={keyWord}
              onChange={(e) => setKeyWord(e.target.value)}
              onPressEnter={handleSearch}
            />
          </Col>
          <Col xs={24} sm={8} md={5}>
            <Checkbox
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
            >
              Chỉ hiện tồn thấp
            </Checkbox>
          </Col>
          <Col xs={24} md={6} style={{ textAlign: 'right' }}>
            <Space>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={handleSearch}
              >
                Tìm kiếm
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                Làm mới
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card size="small">
        <Table<InventoryDto>
          rowKey={(r) => `${r.storageCode}__${r.materialCode}`}
          loading={loading}
          columns={columns}
          dataSource={data}
          scroll={{ x: 1100 }}
          pagination={{
            current: pagination.currentPage,
            pageSize: pagination.pageSize,
            total: totalRecord,
            showSizeChanger: true,
            showTotal: (total) => `Tổng ${total} dòng tồn kho`,
          }}
          onChange={handleTableChange}
        />
      </Card>

      <Modal
        title={
          adjustTarget
            ? `Điều chỉnh tồn kho: ${adjustTarget.storageCode} / ${adjustTarget.materialCode}`
            : 'Nhập kho đầu kỳ / Điều chỉnh tồn kho'
        }
        open={adjustOpen}
        onCancel={() => {
          setAdjustOpen(false);
          setAdjustTarget(null);
        }}
        onOk={handleAdjustSubmit}
        confirmLoading={adjustSubmitting}
        okText="Lưu điều chỉnh"
        cancelText="Hủy"
        destroyOnClose
      >
        {adjustTarget && adjustTarget.holdQuantity > 0 && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message={`Đang giữ hàng: ${adjustTarget.holdQuantity.toLocaleString('vi-VN')} ${adjustTarget.unitCode ?? ''}. Tổng tồn mới không được nhỏ hơn số lượng đang giữ.`}
          />
        )}
        <Form form={form} layout="vertical">
          <Form.Item
            name="storageCode"
            label="Kho xuất"
            rules={[{ required: true, message: 'Vui lòng chọn kho xuất' }]}
          >
            <Select
              disabled={Boolean(adjustTarget)}
              placeholder="Chọn kho xuất"
              options={storages.map((s) => ({
                label: `${s.code} - ${s.name}`,
                value: s.code,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="materialCode"
            label="Mặt hàng"
            rules={[{ required: true, message: 'Vui lòng chọn mặt hàng' }]}
          >
            <Select
              disabled={Boolean(adjustTarget)}
              placeholder="Chọn mặt hàng"
              options={products.map((p) => ({
                label: `${p.code} - ${p.name}`,
                value: p.code,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="totalQuantity"
            label="Tổng tồn kho vật lý mới"
            rules={[
              { required: true, message: 'Vui lòng nhập tổng tồn kho' },
              {
                validator: async (_, val) => {
                  if (
                    adjustTarget &&
                    typeof val === 'number' &&
                    val < adjustTarget.holdQuantity
                  ) {
                    throw new Error(
                      `Tổng tồn không được nhỏ hơn số lượng đang giữ (${adjustTarget.holdQuantity})`,
                    );
                  }
                },
              },
            ]}
          >
            <InputNumber
              min={0}
              precision={2}
              style={{ width: '100%' }}
              placeholder="Nhập số lượng tồn thực tế"
            />
          </Form.Item>
          <Form.Item
            name="minStockLevel"
            label="Định mức tồn tối thiểu (Cảnh báo)"
          >
            <InputNumber
              min={0}
              precision={2}
              style={{ width: '100%' }}
              placeholder="Để trống nếu giữ nguyên"
            />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú kiểm kê / điều chỉnh">
            <Input.TextArea
              rows={2}
              placeholder="Ví dụ: Kiểm kê đầu ca sáng / Nhập kho bổ sung"
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}

export default StockOverviewPage;
