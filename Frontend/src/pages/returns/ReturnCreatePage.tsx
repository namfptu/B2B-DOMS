import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Table,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { orderApi } from '@/api/order.api';
import { returnApi } from '@/api/return.api';
import type { PoHhkDto } from '@/types/order.types';
import {
  RETURN_REASON_OPTIONS,
  type PoReturnableItemDto,
} from '@/types/return.types';

const { Title, Text } = Typography;

interface ReturnItemRowState extends PoReturnableItemDto {
  selected: boolean;
  returnQuantity: number;
  reasonNote: string;
}

export function ReturnCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialOrderCode = searchParams.get('orderCode') ?? undefined;

  const [form] = Form.useForm();
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [eligibleOrders, setEligibleOrders] = useState<PoHhkDto[]>([]);
  const [selectedOrderCode, setSelectedOrderCode] = useState<
    string | undefined
  >(initialOrderCode);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemRows, setItemRows] = useState<ReturnItemRowState[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadEligibleOrders = async () => {
      setLoadingOrders(true);
      try {
        const res = await orderApi.search({
          status: '7',
          currentPage: 1,
          pageSize: 100,
        });
        setEligibleOrders(res.data ?? []);
      } catch {
        // handled
      } finally {
        setLoadingOrders(false);
      }
    };
    void loadEligibleOrders();
  }, []);

  const selectedOrder = useMemo(
    () => eligibleOrders.find((o) => o.code === selectedOrderCode) ?? null,
    [eligibleOrders, selectedOrderCode],
  );

  useEffect(() => {
    if (!selectedOrderCode) {
      setItemRows([]);
      return;
    }

    const loadItems = async () => {
      setLoadingItems(true);
      try {
        const items = await returnApi.getReturnableItems(selectedOrderCode);
        setItemRows(
          items.map((it) => ({
            ...it,
            selected: false,
            returnQuantity: it.maxReturnableQuantity > 0 ? 1 : 0,
            reasonNote: '',
          })),
        );
      } catch {
        setItemRows([]);
      } finally {
        setLoadingItems(false);
      }
    };
    void loadItems();
  }, [selectedOrderCode]);

  const handleSubmit = async (values: {
    originalOrderCode: string;
    returnDate?: dayjs.Dayjs;
    returnReason: string;
    note?: string;
  }) => {
    const chosen = itemRows.filter((r) => r.selected);
    if (chosen.length === 0) {
      message.warning('Vui lòng chọn ít nhất 1 mặt hàng cần trả.');
      return;
    }

    for (const row of chosen) {
      if (row.returnQuantity <= 0) {
        message.warning(
          `Mặt hàng ${row.materialCode}: Số lượng trả phải lớn hơn 0.`,
        );
        return;
      }
      if (row.returnQuantity > row.maxReturnableQuantity) {
        message.warning(
          `Mặt hàng ${row.materialCode}: Số lượng trả (${row.returnQuantity}) vượt quá số lượng còn có thể trả (${row.maxReturnableQuantity}).`,
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await returnApi.create({
        originalOrderCode: values.originalOrderCode,
        returnDate: values.returnDate
          ? values.returnDate.format('YYYY-MM-DDTHH:mm:ss')
          : undefined,
        returnReason: values.returnReason,
        note: values.note?.trim() || undefined,
        items: chosen.map((r) => ({
          materialCode: r.materialCode,
          numberItem: r.numberItem,
          returnQuantity: r.returnQuantity,
          reasonNote: r.reasonNote.trim() || undefined,
        })),
      });
      navigate(`/returns/${created.code}`);
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnsType<ReturnItemRowState> = [
    {
      title: 'Chọn',
      key: 'selected',
      width: 65,
      align: 'center',
      render: (_, record) => (
        <Checkbox
          checked={record.selected}
          disabled={record.maxReturnableQuantity <= 0}
          onChange={(e) =>
            setItemRows((prev) =>
              prev.map((r) =>
                r.materialCode === record.materialCode
                  ? { ...r, selected: e.target.checked }
                  : r,
              ),
            )
          }
        />
      ),
    },
    {
      title: 'Mã hàng',
      dataIndex: 'materialCode',
      key: 'materialCode',
      width: 130,
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Tên mặt hàng',
      dataIndex: 'materialName',
      key: 'materialName',
      render: (val?: string | null) => val || '—',
    },
    {
      title: 'ĐVT',
      dataIndex: 'unitCode',
      key: 'unitCode',
      width: 80,
      align: 'center',
    },
    {
      title: 'Đã thực xuất',
      dataIndex: 'realQuantity',
      key: 'realQuantity',
      width: 115,
      align: 'right',
      render: (val: number) => val.toLocaleString('vi-VN'),
    },
    {
      title: 'Đã yêu cầu trả',
      dataIndex: 'alreadyReturnedQuantity',
      key: 'alreadyReturnedQuantity',
      width: 125,
      align: 'right',
      render: (val: number) => val.toLocaleString('vi-VN'),
    },
    {
      title: 'Còn có thể trả',
      dataIndex: 'maxReturnableQuantity',
      key: 'maxReturnableQuantity',
      width: 125,
      align: 'right',
      render: (val: number) => (
        <Text type={val > 0 ? 'success' : 'secondary'} strong>
          {val.toLocaleString('vi-VN')}
        </Text>
      ),
    },
    {
      title: 'SL yêu cầu trả',
      key: 'returnQuantity',
      width: 145,
      render: (_, record) => (
        <InputNumber
          min={0.01}
          max={Math.max(0.01, record.maxReturnableQuantity)}
          precision={2}
          disabled={!record.selected || record.maxReturnableQuantity <= 0}
          style={{ width: '100%' }}
          value={record.returnQuantity}
          onChange={(val) =>
            setItemRows((prev) =>
              prev.map((r) =>
                r.materialCode === record.materialCode
                  ? { ...r, returnQuantity: typeof val === 'number' ? val : 0 }
                  : r,
              ),
            )
          }
        />
      ),
    },
    {
      title: 'Ghi chú lỗi / tình trạng',
      key: 'reasonNote',
      width: 210,
      render: (_, record) => (
        <Input
          disabled={!record.selected}
          placeholder="Mô tả chi tiết..."
          value={record.reasonNote}
          onChange={(e) =>
            setItemRows((prev) =>
              prev.map((r) =>
                r.materialCode === record.materialCode
                  ? { ...r, reasonNote: e.target.value }
                  : r,
              ),
            )
          }
        />
      ),
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Row justify="space-between" align="middle">
        <Col>
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/returns')}
            >
              Quay lại
            </Button>
            <Title level={4} style={{ margin: 0 }}>
              Tạo phiếu yêu cầu trả hàng
            </Title>
          </Space>
        </Col>
      </Row>

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          originalOrderCode: initialOrderCode,
          returnDate: dayjs(),
          returnReason: 'defective',
        }}
        onFinish={(vals) => void handleSubmit(vals)}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={10}>
            <Card title="Thông tin phiếu trả hàng" size="small">
              <Form.Item
                name="originalOrderCode"
                label="Đơn hàng gốc (đã hoàn thành)"
                rules={[
                  { required: true, message: 'Vui lòng chọn đơn hàng gốc' },
                ]}
              >
                <Select
                  showSearch
                  loading={loadingOrders}
                  placeholder="Chọn đơn hàng trạng thái Hoàn thành (7)..."
                  optionFilterProp="label"
                  onChange={(val: string) => setSelectedOrderCode(val)}
                  options={eligibleOrders.map((o) => ({
                    value: o.code,
                    label: `${o.code} — ${o.customerName || o.customerCode || ''}`,
                  }))}
                />
              </Form.Item>

              {selectedOrder && (
                <Descriptions
                  size="small"
                  bordered
                  column={1}
                  style={{ marginBottom: 16 }}
                >
                  <Descriptions.Item label="Khách hàng">
                    {selectedOrder.customerName ||
                      selectedOrder.customerCode ||
                      '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Kho xuất">
                    {selectedOrder.storageName ||
                      selectedOrder.storageCode ||
                      '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Ngày giao thực tế">
                    {selectedOrder.receiptDate
                      ? dayjs(selectedOrder.receiptDate).format(
                          'DD/MM/YYYY HH:mm',
                        )
                      : '—'}
                  </Descriptions.Item>
                </Descriptions>
              )}

              <Form.Item
                name="returnDate"
                label="Ngày hẹn trả"
                rules={[
                  { required: true, message: 'Vui lòng chọn ngày hẹn trả' },
                ]}
              >
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>

              <Form.Item
                name="returnReason"
                label="Lý do trả hàng"
                rules={[
                  { required: true, message: 'Vui lòng chọn lý do trả hàng' },
                ]}
              >
                <Select options={RETURN_REASON_OPTIONS} />
              </Form.Item>

              <Form.Item name="note" label="Ghi chú chung">
                <Input.TextArea
                  rows={3}
                  placeholder="Thông tin liên hệ, biển số xe mang hàng trả..."
                />
              </Form.Item>
            </Card>
          </Col>

          <Col xs={24} lg={14}>
            <Card title="Danh sách mặt hàng trả lại" size="small">
              {!selectedOrderCode ? (
                <Alert
                  type="info"
                  showIcon
                  message="Vui lòng chọn một đơn hàng gốc đã hoàn thành ở cột bên trái để tải danh sách mặt hàng có thể trả."
                />
              ) : (
                <>
                  <Alert
                    type="warning"
                    showIcon
                    style={{ marginBottom: 12 }}
                    message="Số lượng yêu cầu trả không được vượt quá (Thực xuất - Đã yêu cầu trả trước đó)."
                  />
                  <Table
                    rowKey="materialCode"
                    loading={loadingItems}
                    columns={columns}
                    dataSource={itemRows}
                    pagination={false}
                    size="small"
                    scroll={{ x: 860 }}
                  />
                </>
              )}

              <div
                style={{
                  marginTop: 16,
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                }}
              >
                <Button onClick={() => navigate('/returns')}>Hủy bỏ</Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={submitting}
                  disabled={!selectedOrderCode}
                >
                  Gửi yêu cầu trả hàng
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      </Form>
    </Space>
  );
}

export default ReturnCreatePage;
