import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Input,
  Modal,
  Row,
  Space,
  Spin,
  Table,
  Tag,
  Timeline,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowLeftOutlined,
  CarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EditOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { orderApi } from '@/api/order.api';
import { PERMISSIONS } from '@/constants/permissions';
import ApprovalModal from '@/pages/orders/components/ApprovalModal';
import DeliveryModal from '@/pages/orders/components/DeliveryModal';
import { useAuthStore } from '@/store/authStore';
import {
  ORDER_STATUS_META,
  type PoHhkDetailItemDto,
  type PoHhkDto,
  type PoHhkHistoryDto,
} from '@/types/order.types';

const { Title, Text } = Typography;

export function OrderDetailPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const canUpdate = hasPermission(PERMISSIONS.PO.UPDATE);
  const canCancel = hasPermission(PERMISSIONS.PO.CANCEL);
  const canApprove = hasPermission(PERMISSIONS.PO.APPROVE);
  const canDelivery = hasPermission(PERMISSIONS.PO.DELIVERY);

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<PoHhkDto | null>(null);
  const [history, setHistory] = useState<PoHhkHistoryDto[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [approvalOpen, setApprovalOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState<string | null>(
    null,
  );
  const [rejecting, setRejecting] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(
    null,
  );
  const [cancelling, setCancelling] = useState(false);

  const fetchOrderDetail = useCallback(async () => {
    if (!code) {
      setLoadError('Không xác định được mã đơn hàng.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const [orderData, historyData] = await Promise.all([
        orderApi.getByCode(code),
        orderApi.getHistory(code),
      ]);
      setOrder(orderData);
      setHistory(historyData ?? []);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Không thể tải thông tin chi tiết đơn hàng.',
      );
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void fetchOrderDetail();
  }, [fetchOrderDetail]);

  const handleConfirmReject = async () => {
    if (!order) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectReasonError('Vui lòng nhập lý do từ chối đơn hàng.');
      return;
    }

    setRejecting(true);
    try {
      await orderApi.reject({
        code: order.code,
        rejectReason: trimmed,
      });
      setRejectModalOpen(false);
      setRejectReason('');
      await fetchOrderDetail();
    } catch {
      // Error toast handled by apiHandler
    } finally {
      setRejecting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!order) return;
    const trimmed = cancelReason.trim();
    if (!trimmed) {
      setCancelReasonError('Vui lòng nhập lý do hủy đơn hàng.');
      return;
    }

    setCancelling(true);
    try {
      await orderApi.cancel(order.code, { cancelReason: trimmed });
      setCancelModalOpen(false);
      setCancelReason('');
      await fetchOrderDetail();
    } catch {
      // Error toast handled by apiHandler
    } finally {
      setCancelling(false);
    }
  };

  const itemColumns: ColumnsType<PoHhkDetailItemDto> = [
    {
      title: 'STT',
      width: 60,
      align: 'center',
      render: (_, r, idx) => r.numberItem ?? idx + 1,
    },
    {
      title: 'Mã sản phẩm',
      dataIndex: 'materialCode',
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Đơn vị tính',
      dataIndex: 'unitCode',
      width: 120,
      align: 'center',
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: 'Số lượng đặt',
      dataIndex: 'quantity',
      width: 150,
      align: 'right',
      render: (val: number) => (val ?? 0).toLocaleString('vi-VN'),
    },
    {
      title: 'Số lượng duyệt',
      dataIndex: 'approveQuantity',
      width: 160,
      align: 'right',
      render: (val?: number | null) =>
        val !== null && val !== undefined ? (
          <Text strong style={{ color: val > 0 ? '#1677FF' : '#8C8C8C' }}>
            {val.toLocaleString('vi-VN')}
          </Text>
        ) : (
          <Text type="secondary">--</Text>
        ),
    },
    {
      title: 'Thực xuất',
      dataIndex: 'realQuantity',
      width: 150,
      align: 'right',
      render: (val?: number | null) =>
        val !== null && val !== undefined && val > 0 ? (
          <Text strong style={{ color: '#52C41A' }}>
            {val.toLocaleString('vi-VN')}
          </Text>
        ) : (
          <Text type="secondary">Chờ cân...</Text>
        ),
    },
  ];

  const statusMeta = order?.status
    ? ORDER_STATUS_META[order.status]
    : undefined;

  const allowEdit =
    Boolean(order) &&
    canUpdate &&
    (order?.status === '1' || order?.status === '5');
  const allowCancel =
    Boolean(order) &&
    canCancel &&
    ['1', '2', '3', '5'].includes(order?.status ?? '');
  const allowApproveOrReject =
    Boolean(order) &&
    canApprove &&
    (order?.status === '1' || order?.status === '2');
  const allowDelivery =
    Boolean(order) &&
    canDelivery &&
    order?.status === '3';

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row justify="space-between" align="middle" gutter={[12, 12]}>
        <Col>
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/orders')}
            >
              Quay lại
            </Button>
            <Title level={4} style={{ margin: 0 }}>
              Chi tiết đơn hàng{order ? `: ${order.code}` : ''}
            </Title>
            {order && (
              <Tag color={statusMeta?.color ?? 'default'}>
                {statusMeta?.label ?? order.status ?? 'Không rõ'}
              </Tag>
            )}
          </Space>
        </Col>
        <Col>
          <Space wrap>
            {allowEdit && order && (
              <Button
                icon={<EditOutlined />}
                onClick={() =>
                  navigate(`/orders/edit/${encodeURIComponent(order.code)}`)
                }
              >
                Chỉnh sửa
              </Button>
            )}
            {allowCancel && (
              <Button
                danger
                icon={<StopOutlined />}
                onClick={() => {
                  setCancelReason('');
                  setCancelReasonError(null);
                  setCancelModalOpen(true);
                }}
              >
                Hủy đơn
              </Button>
            )}
            {allowApproveOrReject && (
              <>
                <Button
                  danger
                  icon={<CloseCircleOutlined />}
                  onClick={() => {
                    setRejectReason('');
                    setRejectReasonError(null);
                    setRejectModalOpen(true);
                  }}
                >
                  Từ chối
                </Button>
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => setApprovalOpen(true)}
                >
                  Phê duyệt
                </Button>
              </>
            )}
            {allowDelivery && (
              <Button
                type="primary"
                icon={<CarOutlined />}
                onClick={() => setDeliveryOpen(true)}
              >
                Ghi nhận cân trạm
              </Button>
            )}
          </Space>
        </Col>
      </Row>

      {loadError && <Alert type="error" showIcon message={loadError} />}

      <Spin spinning={loading}>
        {order && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Card title="Thông tin chung đơn hàng">
              <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
                <Descriptions.Item label="Mã đơn hàng">
                  <Text strong>{order.code}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                  <Tag color={statusMeta?.color ?? 'default'}>
                    {statusMeta?.label ?? order.status ?? 'Không rõ'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Khách hàng" span={2}>
                  {order.customerCode} - {order.customerName || '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày đặt">
                  {order.orderDate
                    ? dayjs(order.orderDate).format('DD/MM/YYYY HH:mm')
                    : '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày hẹn giao">
                  {order.deliveryDate
                    ? dayjs(order.deliveryDate).format('DD/MM/YYYY')
                    : '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Kho xuất">
                  {order.storageName || order.storageCode || '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Phương tiện">
                  {order.vehicleCode
                    ? `${order.vehicleCode} (${order.vehicleInfo || '--'})`
                    : '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Người nhận">
                  {order.representative || '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Liên hệ">
                  {[order.phone, order.email].filter(Boolean).join(' / ') ||
                    '--'}
                </Descriptions.Item>
                <Descriptions.Item label="Ghi chú" span={2}>
                  <Text style={{ whiteSpace: 'pre-wrap' }}>
                    {order.note || '--'}
                  </Text>
                </Descriptions.Item>

                {(order.approveBy || order.approveDate) && (
                  <>
                    <Descriptions.Item label="Người phê duyệt">
                      <Text strong style={{ color: '#52C41A' }}>
                        {order.approveBy || '--'}
                      </Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Thời gian phê duyệt">
                      {order.approveDate
                        ? dayjs(order.approveDate).format('DD/MM/YYYY HH:mm')
                        : '--'}
                    </Descriptions.Item>
                  </>
                )}

                {(order.status === '7' || order.deliveryBy || order.receiptDate) && (
                  <>
                    <Descriptions.Item label="Người xác nhận cân trạm">
                      <Text strong style={{ color: '#1677FF' }}>
                        {order.deliveryBy || '--'}
                      </Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Thời gian cân xuất kho">
                      {order.receiptDate
                        ? dayjs(order.receiptDate).format('DD/MM/YYYY HH:mm')
                        : '--'}
                    </Descriptions.Item>
                    {order.deliveryNote && (
                      <Descriptions.Item label="Ghi chú cân trạm" span={2}>
                        <Text style={{ whiteSpace: 'pre-wrap' }}>
                          {order.deliveryNote}
                        </Text>
                      </Descriptions.Item>
                    )}
                  </>
                )}

                {(order.status === '5' || order.rejectReason) && (
                  <>
                    <Descriptions.Item label="Người từ chối">
                      {order.rejectBy || '--'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Thời gian từ chối">
                      {order.rejectDate
                        ? dayjs(order.rejectDate).format('DD/MM/YYYY HH:mm')
                        : '--'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Lý do từ chối" span={2}>
                      <Text type="danger" style={{ whiteSpace: 'pre-wrap' }}>
                        {order.rejectReason || '--'}
                      </Text>
                    </Descriptions.Item>
                  </>
                )}

                {(order.status === '4' || order.cancelReason) && (
                  <>
                    <Descriptions.Item label="Người hủy">
                      {order.cancelBy || '--'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Thời gian hủy">
                      {order.cancelDate
                        ? dayjs(order.cancelDate).format('DD/MM/YYYY HH:mm')
                        : '--'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Lý do hủy" span={2}>
                      <Text type="danger" style={{ whiteSpace: 'pre-wrap' }}>
                        {order.cancelReason || '--'}
                      </Text>
                    </Descriptions.Item>
                  </>
                )}
              </Descriptions>
            </Card>

            <Card title="Chi tiết mặt hàng">
              <Table<PoHhkDetailItemDto>
                rowKey={(r) => `${r.materialCode}-${r.numberItem ?? 0}`}
                size="small"
                pagination={false}
                columns={itemColumns}
                dataSource={order.items ?? []}
              />
            </Card>

            <Card title="Lịch sử trạng thái">
              {history.length > 0 ? (
                <Timeline
                  items={history.map((h) => {
                    const meta = ORDER_STATUS_META[h.status];
                    const dotColor =
                      meta?.color === 'red'
                        ? 'red'
                        : meta?.color === 'green' || meta?.color === 'cyan'
                          ? 'green'
                          : 'blue';
                    return {
                      color: dotColor,
                      children: (
                        <Space direction="vertical" size={2}>
                          <Space size={8}>
                            <Tag color={meta?.color ?? 'default'}>
                              {meta?.label ?? h.status}
                            </Tag>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {h.statusDate
                                ? dayjs(h.statusDate).format('DD/MM/YYYY HH:mm')
                                : '--'}
                            </Text>
                            {h.createBy && (
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                ({h.createBy})
                              </Text>
                            )}
                          </Space>
                          <Text>{h.notes || '--'}</Text>
                        </Space>
                      ),
                    };
                  })}
                />
              ) : (
                <Text type="secondary">Chưa có lịch sử xử lý.</Text>
              )}
            </Card>
          </Space>
        )}
      </Spin>

      <ApprovalModal
        open={approvalOpen}
        order={order}
        onCancel={() => setApprovalOpen(false)}
        onSuccess={() => {
          setApprovalOpen(false);
          void fetchOrderDetail();
        }}
      />

      <DeliveryModal
        open={deliveryOpen}
        order={order}
        onCancel={() => setDeliveryOpen(false)}
        onSuccess={() => {
          setDeliveryOpen(false);
          void fetchOrderDetail();
        }}
      />

      <Modal
        title={order ? `Từ chối đơn hàng: ${order.code}` : 'Từ chối đơn hàng'}
        open={rejectModalOpen}
        onCancel={() => {
          if (!rejecting) setRejectModalOpen(false);
        }}
        onOk={() => void handleConfirmReject()}
        okText="Xác nhận từ chối"
        cancelText="Đóng"
        okButtonProps={{ danger: true, loading: rejecting }}
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Text>
            Vui lòng nhập <Text strong>lý do từ chối đơn hàng</Text> (bắt buộc):
          </Text>
          <Input.TextArea
            rows={3}
            placeholder="Ví dụ: Vượt hạn mức tồn kho tại thời điểm hiện tại..."
            value={rejectReason}
            onChange={(e) => {
              setRejectReason(e.target.value);
              if (rejectReasonError && e.target.value.trim()) {
                setRejectReasonError(null);
              }
            }}
            status={rejectReasonError ? 'error' : undefined}
          />
          {rejectReasonError && <Text type="danger">{rejectReasonError}</Text>}
        </Space>
      </Modal>

      <Modal
        title={order ? `Hủy đơn hàng: ${order.code}` : 'Hủy đơn hàng'}
        open={cancelModalOpen}
        onCancel={() => {
          if (!cancelling) setCancelModalOpen(false);
        }}
        onOk={() => void handleConfirmCancel()}
        okText="Xác nhận hủy đơn"
        cancelText="Đóng"
        okButtonProps={{ danger: true, loading: cancelling }}
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Text>
            Vui lòng nhập <Text strong>lý do hủy đơn hàng</Text> (bắt buộc):
          </Text>
          <Input.TextArea
            rows={3}
            placeholder="Ví dụ: Khách hàng thay đổi kế hoạch nhận hàng..."
            value={cancelReason}
            onChange={(e) => {
              setCancelReason(e.target.value);
              if (cancelReasonError && e.target.value.trim()) {
                setCancelReasonError(null);
              }
            }}
            status={cancelReasonError ? 'error' : undefined}
          />
          {cancelReasonError && <Text type="danger">{cancelReasonError}</Text>}
        </Space>
      </Modal>
    </Space>
  );
}

export default OrderDetailPage;
