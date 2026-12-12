import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Divider,
  Form,
  Input,
  InputNumber,
  Progress,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
  notification,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  PlusOutlined,
  SaveOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { customerApi } from '@/api/customer.api';
import { orderApi } from '@/api/order.api';
import { isConcurrencyError } from '@/utils/apiHandler';
import { productApi } from '@/api/product.api';
import { storageApi, unLoadPointApi } from '@/api/storage.api';
import { transportVehicleApi } from '@/api/vehicle.api';
import type { CustomerDto } from '@/types/customer.types';
import {
  ORDER_STATUS_META,
  type PoHhkDetailItemDto,
  type PoHhkDto,
  type PoHhkUpdateDto,
} from '@/types/order.types';
import type { ProductListDto } from '@/types/product.types';
import type { StorageDto, UnLoadPointDto } from '@/types/storage.types';
import type { TransportVehicleDto } from '@/types/vehicle.types';

const { Title, Text } = Typography;

interface OrderFormValues {
  customerCode: string;
  unloadPointCode?: string;
  storageCode?: string;
  vehicleCode?: string;
  deliveryDate: Dayjs;
  representative?: string;
  phone?: string;
  email?: string;
  note?: string;
}

interface OrderItemRow {
  rowKey: string;
  materialCode?: string;
  unitCode?: string;
  unitName?: string;
  quantity: number;
}

const createEmptyRow = (index: number): OrderItemRow => ({
  rowKey: `row-${Date.now()}-${index}`,
  quantity: 1,
});

function parseUnloadPointFromNote(note?: string | null): {
  unloadPointCode?: string;
  cleanNote: string;
} {
  if (!note) return { cleanNote: '' };
  const match = note.match(/^Điểm dỡ hàng:\s*[^(]+\(([^)]+)\)(?:\s*\|\s*(.*))?$/s);
  if (!match) return { cleanNote: note };
  return {
    unloadPointCode: match[1]?.trim() || undefined,
    cleanNote: match[2]?.trim() || '',
  };
}

export function OrderEditPage() {
  const navigate = useNavigate();
  const { code } = useParams<{ code: string }>();
  const [form] = Form.useForm<OrderFormValues>();

  const [loadingPage, setLoadingPage] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<PoHhkDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [unloadPoints, setUnloadPoints] = useState<UnLoadPointDto[]>([]);
  const [loadingUnloadPoints, setLoadingUnloadPoints] = useState(false);
  const [storages, setStorages] = useState<StorageDto[]>([]);
  const [vehicles, setVehicles] = useState<TransportVehicleDto[]>([]);
  const [products, setProducts] = useState<ProductListDto[]>([]);

  const [items, setItems] = useState<OrderItemRow[]>([createEmptyRow(1)]);

  const selectedCustomerCode = Form.useWatch('customerCode', form);
  const selectedVehicleCode = Form.useWatch('vehicleCode', form);

  const isEditable = order?.status === '1' || order?.status === '5';

  const loadData = useCallback(async () => {
    if (!code) {
      setLoadError('Không tìm thấy mã đơn hàng.');
      setLoadingPage(false);
      return;
    }

    setLoadingPage(true);
    setLoadError(null);
    try {
      const [orderData, customerList, storageList, vehicleList, productList] =
        await Promise.all([
          orderApi.getByCode(code),
          customerApi.getAll({ isActive: true }),
          storageApi.getActive(),
          transportVehicleApi.getActive(),
          productApi.getActive(),
        ]);

      setCustomers(customerList ?? []);
      setStorages(storageList ?? []);
      setVehicles(vehicleList ?? []);
      setProducts(productList ?? []);
      setOrder(orderData);

      const parsedNote = parseUnloadPointFromNote(orderData.note);
      form.setFieldsValue({
        customerCode: orderData.customerCode ?? '',
        unloadPointCode: parsedNote.unloadPointCode,
        storageCode: orderData.storageCode ?? undefined,
        vehicleCode: orderData.vehicleCode ?? undefined,
        deliveryDate: orderData.deliveryDate
          ? dayjs(orderData.deliveryDate)
          : dayjs().add(1, 'day'),
        representative: orderData.representative ?? '',
        phone: orderData.phone ?? '',
        email: orderData.email ?? '',
        note: parsedNote.cleanNote,
      });

      const mappedItems: OrderItemRow[] = (orderData.items ?? []).map(
        (it, idx) => {
          const prod = (productList ?? []).find(
            (p) => p.code === it.materialCode,
          );
          return {
            rowKey: `row-init-${idx}-${it.materialCode}`,
            materialCode: it.materialCode,
            unitCode: it.unitCode,
            unitName: prod?.unitProductName ?? prod?.unit ?? it.unitCode,
            quantity: Number(it.quantity ?? 0),
          };
        },
      );

      setItems(mappedItems.length > 0 ? mappedItems : [createEmptyRow(1)]);
    } catch {
      setLoadError(
        'Không thể tải thông tin đơn hàng. Đơn hàng không tồn tại hoặc bạn không có quyền truy cập.',
      );
    } finally {
      setLoadingPage(false);
    }
  }, [code, form]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedCustomer = useMemo(
    () =>
      customers.find((c) => c.customerCode === selectedCustomerCode) ?? null,
    [customers, selectedCustomerCode],
  );

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.code === selectedVehicleCode) ?? null,
    [vehicles, selectedVehicleCode],
  );

  useEffect(() => {
    if (!selectedCustomerCode) {
      setUnloadPoints([]);
      return;
    }

    const loadUnloadPoints = async () => {
      setLoadingUnloadPoints(true);
      try {
        const list = await unLoadPointApi.getActive(selectedCustomerCode);
        setUnloadPoints(list ?? []);
      } catch {
        setUnloadPoints([]);
      } finally {
        setLoadingUnloadPoints(false);
      }
    };

    void loadUnloadPoints();
  }, [selectedCustomerCode]);

  const handleCustomerChange = (customerCode: string) => {
    const customer = customers.find((c) => c.customerCode === customerCode);
    form.setFieldsValue({
      unloadPointCode: undefined,
      phone: customer?.phone ?? '',
      email: customer?.email ?? '',
    });
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, createEmptyRow(prev.length + 1)]);
  };

  const handleRemoveRow = (rowKey: string) => {
    setItems((prev) => {
      if (prev.length <= 1) {
        message.warning('Đơn hàng cần có ít nhất 1 mặt hàng.');
        return prev;
      }
      return prev.filter((r) => r.rowKey !== rowKey);
    });
  };

  const handleProductChange = (rowKey: string, materialCode: string) => {
    const duplicate = items.some(
      (r) => r.rowKey !== rowKey && r.materialCode === materialCode,
    );
    if (duplicate) {
      message.warning('Mặt hàng này đã được chọn ở dòng khác.');
      return;
    }

    const product = products.find((p) => p.code === materialCode);
    setItems((prev) =>
      prev.map((row) =>
        row.rowKey === rowKey
          ? {
              ...row,
              materialCode,
              unitCode: product?.unit ?? '',
              unitName: product?.unitProductName ?? product?.unit ?? '',
            }
          : row,
      ),
    );
  };

  const handleQuantityChange = (rowKey: string, value: number | null) => {
    setItems((prev) =>
      prev.map((row) =>
        row.rowKey === rowKey ? { ...row, quantity: Number(value ?? 0) } : row,
      ),
    );
  };

  const totalWeight = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [items],
  );

  const maxPayload = selectedVehicle?.maxPayload ?? 0;
  const isOverPayload =
    Boolean(selectedVehicle) && maxPayload > 0 && totalWeight > maxPayload;
  const payloadPercent =
    maxPayload > 0 ? Math.round((totalWeight / maxPayload) * 100) : 0;

  const availableCredit = selectedCustomer
    ? selectedCustomer.creditLimit - selectedCustomer.currentDebt
    : 0;
  const isCustomerOverCredit =
    Boolean(selectedCustomer) &&
    selectedCustomer!.creditLimit > 0 &&
    selectedCustomer!.currentDebt >= selectedCustomer!.creditLimit;
  const isCustomerNearCredit =
    Boolean(selectedCustomer) &&
    selectedCustomer!.creditLimit > 0 &&
    !isCustomerOverCredit &&
    selectedCustomer!.currentDebt / selectedCustomer!.creditLimit >= 0.85;

  const handleSubmit = async (values: OrderFormValues) => {
    if (!order || !isEditable) {
      message.error(
        'Chỉ được phép cập nhật đơn hàng ở trạng thái Khởi tạo hoặc Bị từ chối.',
      );
      return;
    }

    const validItems = items.filter((it) => Boolean(it.materialCode));
    if (validItems.length === 0) {
      message.error('Vui lòng chọn ít nhất 1 mặt hàng cho đơn hàng.');
      return;
    }

    const invalidQty = validItems.find((it) => !it.quantity || it.quantity <= 0);
    if (invalidQty) {
      message.error(
        `Số lượng của sản phẩm ${invalidQty.materialCode} phải lớn hơn 0.`,
      );
      return;
    }

    if (isOverPayload) {
      message.error(
        `Tổng khối lượng (${totalWeight.toFixed(2)} tấn) vượt quá tải trọng tối đa của xe (${maxPayload.toFixed(2)} tấn).`,
      );
      return;
    }

    const storage = storages.find((s) => s.code === values.storageCode);
    const unloadPoint = unloadPoints.find(
      (u) => u.code === values.unloadPointCode,
    );

    const payloadItems: PoHhkDetailItemDto[] = validItems.map((it, idx) => ({
      materialCode: it.materialCode!,
      unitCode: it.unitCode || 'TAN',
      quantity: it.quantity,
      numberItem: idx + 1,
    }));

    const noteParts = [values.note?.trim()];
    if (unloadPoint) {
      noteParts.unshift(`Điểm dỡ hàng: ${unloadPoint.name} (${unloadPoint.code})`);
    }

    const payload: PoHhkUpdateDto = {
      code: order.code,
      customerCode: values.customerCode,
      customerName: selectedCustomer?.fullName ?? undefined,
      orderDate: order.orderDate ?? dayjs().format('YYYY-MM-DDTHH:mm:ss'),
      deliveryDate: values.deliveryDate.format('YYYY-MM-DDTHH:mm:ss'),
      storageCode: values.storageCode,
      storageName: storage?.name,
      vehicleCode: values.vehicleCode,
      vehicleInfo: selectedVehicle?.name,
      transportType: selectedVehicle?.type,
      vehicleUnit: selectedVehicle?.transportTypeName ?? undefined,
      representative: values.representative?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      email: values.email?.trim() || undefined,
      note: noteParts.filter(Boolean).join(' | ') || undefined,
      rowVersion: order.rowVersion,
      items: payloadItems,
    };

    setSubmitting(true);
    try {
      const updated = await orderApi.update(payload);
      if (updated.isOverCreditLimit && updated.creditWarningMessage) {
        notification.warning({
          message: 'Cảnh báo hạn mức công nợ',
          description: updated.creditWarningMessage,
          duration: 8,
        });
      }
      navigate('/orders');
    } catch (err) {
      if (isConcurrencyError(err)) {
        void loadData();
      }
      // Error message already displayed by handleApiResponse / axios interceptor
    } finally {
      setSubmitting(false);
    }
  };

  const itemColumns: ColumnsType<OrderItemRow> = [
    {
      title: 'STT',
      width: 56,
      align: 'center',
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Sản phẩm / Hàng hóa',
      dataIndex: 'materialCode',
      render: (value: string | undefined, record) => (
        <Select
          showSearch
          disabled={!isEditable}
          style={{ width: '100%' }}
          placeholder="Chọn sản phẩm..."
          value={value}
          optionFilterProp="label"
          onChange={(val) => handleProductChange(record.rowKey, val)}
          options={products.map((p) => ({
            value: p.code,
            label: `${p.code} - ${p.name}`,
          }))}
        />
      ),
    },
    {
      title: 'ĐVT',
      dataIndex: 'unitName',
      width: 110,
      align: 'center',
      render: (val: string | undefined, record) =>
        val || record.unitCode ? (
          <Tag color="blue">{val || record.unitCode}</Tag>
        ) : (
          <Text type="secondary">--</Text>
        ),
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      width: 150,
      render: (value: number, record) => (
        <InputNumber
          disabled={!isEditable}
          min={0.01}
          step={0.5}
          precision={2}
          style={{ width: '100%' }}
          value={value}
          onChange={(val) => handleQuantityChange(record.rowKey, val)}
        />
      ),
    },
    {
      title: '',
      width: 52,
      align: 'center',
      render: (_, record) => (
        <Button
          type="text"
          danger
          disabled={!isEditable}
          icon={<DeleteOutlined />}
          onClick={() => handleRemoveRow(record.rowKey)}
          title="Xóa dòng"
        />
      ),
    },
  ];

  const statusMeta = order?.status ? ORDER_STATUS_META[order.status] : undefined;

  return (
    <Spin spinning={loadingPage}>
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/orders')}
              >
                Quay lại
              </Button>
              <Title level={4} style={{ margin: 0 }}>
                Chỉnh sửa đơn hàng {code ? `(${code})` : ''} — B2B-DOMS
              </Title>
              {order?.status && (
                <Tag color={statusMeta?.color ?? 'default'}>
                  {statusMeta?.label ?? order.status}
                </Tag>
              )}
            </Space>
          </Col>
        </Row>

        {loadError && (
          <Alert type="error" showIcon message={loadError} />
        )}

        {!loadingPage && order && !isEditable && (
          <Alert
            type="warning"
            showIcon
            message={`Đơn hàng đang ở trạng thái "${statusMeta?.label ?? order.status}" nên chỉ được phép xem (chỉ có thể chỉnh sửa khi đơn ở trạng thái Khởi tạo hoặc Bị từ chối).`}
          />
        )}

        {!loadError && (
          <Form
            form={form}
            layout="vertical"
            disabled={!isEditable}
            onFinish={handleSubmit}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={10}>
                <Card
                  title="Thông tin chung đơn hàng"
                  styles={{ body: { paddingBottom: 8 } }}
                >
                  <Form.Item
                    label="Khách hàng"
                    name="customerCode"
                    rules={[
                      { required: true, message: 'Vui lòng chọn khách hàng' },
                    ]}
                  >
                    <Select
                      showSearch
                      placeholder="Chọn đại lý / doanh nghiệp..."
                      optionFilterProp="label"
                      onChange={handleCustomerChange}
                      options={customers.map((c) => ({
                        value: c.customerCode,
                        label: `${c.customerCode} - ${c.fullName}`,
                      }))}
                    />
                  </Form.Item>

                  {selectedCustomer && (
                    <div style={{ marginBottom: 16 }}>
                      <Descriptions
                        size="small"
                        bordered
                        column={1}
                        style={{ marginBottom: 8 }}
                      >
                        <Descriptions.Item label="Hạn mức tín dụng">
                          {selectedCustomer.creditLimit.toLocaleString('vi-VN')} đ
                        </Descriptions.Item>
                        <Descriptions.Item label="Công nợ hiện tại">
                          <Text type={isCustomerOverCredit ? 'danger' : undefined}>
                            {selectedCustomer.currentDebt.toLocaleString('vi-VN')} đ
                          </Text>
                        </Descriptions.Item>
                        <Descriptions.Item label="Hạn mức khả dụng">
                          <Text
                            strong
                            type={availableCredit <= 0 ? 'danger' : 'success'}
                          >
                            {availableCredit.toLocaleString('vi-VN')} đ
                          </Text>
                        </Descriptions.Item>
                      </Descriptions>

                      {isCustomerOverCredit && (
                        <Alert
                          type="error"
                          showIcon
                          icon={<WarningOutlined />}
                          message="Khách hàng đã chạm/vượt hạn mức công nợ. Đơn hàng cập nhật sẽ ghi nhận cảnh báo tài chính."
                        />
                      )}
                      {isCustomerNearCredit && (
                        <Alert
                          type="warning"
                          showIcon
                          message="Công nợ khách hàng đã sử dụng trên 85% hạn mức tín dụng."
                        />
                      )}
                    </div>
                  )}

                  <Form.Item label="Điểm dỡ hàng" name="unloadPointCode">
                    <Select
                      allowClear
                      showSearch
                      loading={loadingUnloadPoints}
                      disabled={!isEditable || !selectedCustomerCode}
                      placeholder={
                        selectedCustomerCode
                          ? 'Chọn điểm dỡ hàng của khách...'
                          : 'Chọn khách hàng trước'
                      }
                      optionFilterProp="label"
                      options={unloadPoints.map((u) => ({
                        value: u.code,
                        label: `${u.code} - ${u.name}`,
                      }))}
                    />
                  </Form.Item>

                  <Row gutter={12}>
                    <Col xs={24} sm={12}>
                      <Form.Item label="Kho xuất hàng" name="storageCode">
                        <Select
                          allowClear
                          showSearch
                          placeholder="Chọn kho xuất..."
                          optionFilterProp="label"
                          options={storages.map((s) => ({
                            value: s.code,
                            label: `${s.code} - ${s.name}`,
                          }))}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        label="Ngày hẹn giao"
                        name="deliveryDate"
                        rules={[
                          {
                            required: true,
                            message: 'Vui lòng chọn ngày hẹn giao',
                          },
                        ]}
                      >
                        <DatePicker
                          style={{ width: '100%' }}
                          format="DD/MM/YYYY"
                          disabledDate={(current) =>
                            Boolean(current && current < dayjs().startOf('day'))
                          }
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item label="Phương tiện vận tải" name="vehicleCode">
                    <Select
                      allowClear
                      showSearch
                      placeholder="Chọn xe vận chuyển..."
                      optionFilterProp="label"
                      options={vehicles.map((v) => ({
                        value: v.code,
                        label: `${v.code} - ${v.name} (Tải trọng: ${v.maxPayload} tấn)`,
                      }))}
                    />
                  </Form.Item>

                  {selectedVehicle && (
                    <Alert
                      type="info"
                      style={{ marginBottom: 16 }}
                      message={
                        <Space direction="vertical" size={2}>
                          <Text>
                            Loại xe:{' '}
                            <Text strong>
                              {selectedVehicle.transportTypeName ||
                                selectedVehicle.type}
                            </Text>{' '}
                            | Tải trọng tối đa:{' '}
                            <Text strong>{selectedVehicle.maxPayload} tấn</Text>
                          </Text>
                          {(selectedVehicle.driverName ||
                            selectedVehicle.driverPhone) && (
                            <Text type="secondary">
                              Tài xế: {selectedVehicle.driverName || '--'} (
                              {selectedVehicle.driverPhone || '--'})
                            </Text>
                          )}
                        </Space>
                      }
                    />
                  )}

                  <Row gutter={12}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        label="Người đại diện nhận"
                        name="representative"
                      >
                        <Input placeholder="Họ tên người nhận" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item label="Số điện thoại" name="phone">
                        <Input placeholder="SĐT liên hệ" />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item label="Email liên hệ" name="email">
                    <Input placeholder="Email liên hệ" />
                  </Form.Item>

                  <Form.Item label="Ghi chú đơn hàng" name="note">
                    <Input.TextArea
                      rows={2}
                      placeholder="Nhập ghi chú giao hàng (nếu có)..."
                    />
                  </Form.Item>
                </Card>
              </Col>

              <Col xs={24} lg={14}>
                <Card
                  title="Danh sách mặt hàng đặt"
                  extra={
                    <Button
                      type="dashed"
                      disabled={!isEditable}
                      icon={<PlusOutlined />}
                      onClick={handleAddRow}
                    >
                      Thêm mặt hàng
                    </Button>
                  }
                >
                  <Table<OrderItemRow>
                    rowKey="rowKey"
                    columns={itemColumns}
                    dataSource={items}
                    pagination={false}
                    size="middle"
                    scroll={{ x: 560 }}
                  />

                  <Divider />

                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    <Row justify="space-between" align="middle">
                      <Col>
                        <Text strong>Tổng khối lượng đặt:</Text>{' '}
                        <Text
                          strong
                          style={{
                            fontSize: 16,
                            color: isOverPayload ? '#ff4d4f' : '#1677ff',
                          }}
                        >
                          {totalWeight.toFixed(2)} tấn
                        </Text>
                      </Col>
                      <Col>
                        {selectedVehicle ? (
                          <Text>
                            Tải trọng xe {selectedVehicle.code}:{' '}
                            <Text strong>{maxPayload.toFixed(2)} tấn</Text> (
                            {payloadPercent}%)
                          </Text>
                        ) : (
                          <Text type="secondary">
                            Chưa chọn phương tiện để đối chiếu tải trọng
                          </Text>
                        )}
                      </Col>
                    </Row>

                    {selectedVehicle && (
                      <Progress
                        percent={Math.min(payloadPercent, 100)}
                        status={isOverPayload ? 'exception' : 'active'}
                        strokeColor={isOverPayload ? '#FF4D4F' : '#52C41A'}
                        format={() => `${payloadPercent}%`}
                      />
                    )}

                    {isOverPayload ? (
                      <Alert
                        type="error"
                        showIcon
                        message={`Xe vượt tải trọng ${(totalWeight - maxPayload).toFixed(2)} tấn! Vui lòng chọn xe lớn hơn hoặc giảm số lượng.`}
                      />
                    ) : selectedVehicle && totalWeight > 0 ? (
                      <Tag color="success">Tải trọng an toàn</Tag>
                    ) : null}
                  </Space>

                  <Divider />

                  <Row justify="end">
                    <Space>
                      <Button
                        disabled={false}
                        onClick={() => navigate('/orders')}
                      >
                        Quay lại danh sách
                      </Button>
                      {isEditable && (
                        <Button
                          type="primary"
                          htmlType="submit"
                          icon={<SaveOutlined />}
                          loading={submitting}
                          disabled={isOverPayload}
                        >
                          Lưu thay đổi
                        </Button>
                      )}
                    </Space>
                  </Row>
                </Card>
              </Col>
            </Row>
          </Form>
        )}
      </Space>
    </Spin>
  );
}

export default OrderEditPage;
