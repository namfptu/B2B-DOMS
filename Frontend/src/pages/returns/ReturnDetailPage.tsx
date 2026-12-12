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
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { returnApi } from '@/api/return.api';
import { PERMISSIONS } from '@/constants/permissions';
import ReturnApproveModal from '@/pages/returns/components/ReturnApproveModal';
import { useAuthStore } from '@/store/authStore';
import {
  RETURN_REASON_LABELS,
  RETURN_STATUS_META,
  type PoReturnDetailDto,
  type PoReturnDto,
} from '@/types/return.types';
import { isConcurrencyError } from '@/utils/apiHandler';

const { Title, Text } = Typography;

export function ReturnDetailPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission(PERMISSIONS.RTN.CREATE);
  const canApprove = hasPermission(PERMISSIONS.RTN.APPROVE);

  const [loading, setLoading] = useState(true);
  const [returnOrder, setReturnOrder] = useState<PoReturnDto | null>(null);

  const [approveOpen, setApproveOpen] = useState(false);

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!code) return;
    setLoading(true);
    try {
      const data = await returnApi.getByCode(code);
      setReturnOrder(data);
    } catch {
      setReturnOrder(null);
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleConfirmReject = async () => {
    if (!returnOrder) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectError('Vui lòng nhập lý do từ chối phiếu trả hàng.');
      return;
    }
    setRejectSubmitting(true);
    try {
      const updated = await returnApi.reject({
        code: returnOrder.code,
        rejectReason: reason,
        rowVersion: returnOrder.rowVersion,
      });
      setReturnOrder(updated);
      setRejectModalOpen(false);
    } catch (error) {
      if (isConcurrencyError(error)) {
        setRejectModalOpen(false);
        void loadDetail();
      }
    } finally {
      setRejectSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!returnOrder) return;
    const reason = cancelReason.trim();
    if (!reason) {
      setCancelError('Vui lòng nhập lý do hủy phiếu trả hàng.');
      return;
    }
    setCancelSubmitting(true);
    try {
      const updated = await returnApi.cancel(returnOrder.code, {
        cancelReason: reason,
        rowVersion: returnOrder.rowVersion,
      });
      setReturnOrder(updated);
      setCancelModalOpen(false);
    } catch (error) {
      if (isConcurrencyError(error)) {
        setCancelModalOpen(false);
        void loadDetail();
      }
    } finally {
      setCancelSubmitting(false);
    }
  };

  const columns: ColumnsType<PoReturnDetailDto> = [
    {
      title: 'STT',
      dataIndex: 'numberItem',
      key: 'numberItem',
      width: 65,
      align: 'center',
    },
    {
      title: 'Mã hàng',
      dataIndex: 'materialCode',
      key: 'materialCode',
      width: 140,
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
      dataIndex: 'deliveredQuantity',
      key: 'deliveredQuantity',
      width: 120,
      align: 'right',
      render: (val?: number | null) =>
        val != null ? val.toLocaleString('vi-VN') : '—',
    },
    {
      title: 'SL yêu cầu trả',
      dataIndex: 'returnQuantity',
      key: 'returnQuantity',
      width: 130,
      align: 'right',
      render: (val: number) => (
        <Text strong>{val.toLocaleString('vi-VN')}</Text>
      ),
    },
    {
      title: 'SL duyệt nhập kho',
      dataIndex: 'approvedReturnQuantity',
      key: 'approvedReturnQuantity',
      width: 150,
      align: 'right',
      render: (val?: number | null) =>
        val != null ? (
          <Text type="success" strong>
            {val.toLocaleString('vi-VN')}
          </Text>
        ) : (
          '—'
        ),
    },
    {
      title: 'Ghi chú dòng',
      dataIndex: 'reasonNote',
      key: 'reasonNote',
      render: (val?: string | null) => val || '—',
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!returnOrder) {
    return (
      <Card>
        <Alert
          type="error"
          showIcon
          message="Không tìm thấy phiếu trả hàng"
          action={
            <Button onClick={() => navigate('/returns')}>
              Quay lại danh sách
            </Button>
          }
        />
      </Card>
    );
  }

  const statusMeta = (returnOrder.status &&
    RETURN_STATUS_META[returnOrder.status]) || {
    label: returnOrder.status || 'Không rõ',
    color: 'default',
  };

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Row justify="space-between" align="middle">
        <Col>
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/returns')}
            >
              Danh sách
            </Button>
            <Title level={4} style={{ margin: 0 }}>
              Phiếu trả hàng {returnOrder.code}
            </Title>
            <Tag color={statusMeta.color}>{statusMeta.label}</Tag>
          </Space>
        </Col>
        <Col>
          <Space>
            {canApprove && returnOrder.status === '1' && (
              <>
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => setApproveOpen(true)}
                >
                  Duyệt nhập kho
                </Button>
                <Button
                  danger
                  icon={<CloseCircleOutlined />}
                  onClick={() => {
                    setRejectReason('');
                    setRejectError(null);
                    setRejectModalOpen(true);
                  }}
                >
                  Từ chối
                </Button>
              </>
            )}

            {canCreate && returnOrder.status === '1' && (
              <Button
                icon={<StopOutlined />}
                onClick={() => {
                  setCancelReason('');
                  setCancelError(null);
                  setCancelModalOpen(true);
                }}
              >
                Hủy phiếu
              </Button>
            )}
          </Space>
        </Col>
      </Row>

      <Card title="Thông tin chung" size="small">
        <Descriptions bordered size="small" column={{ xs: 1, sm: 2, lg: 3 }}>
          <Descriptions.Item label="Mã phiếu trả">
            <Text strong>{returnOrder.code}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="Đơn hàng gốc">
            <Button
              type="link"
              style={{ padding: 0 }}
              onClick={() =>
                navigate(`/orders/${returnOrder.originalOrderCode}`)
              }
            >
              {returnOrder.originalOrderCode}
            </Button>
          </Descriptions.Item>
          <Descriptions.Item label="Ngày trả">
            {returnOrder.returnDate
              ? dayjs(returnOrder.returnDate).format('DD/MM/YYYY HH:mm')
              : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Khách hàng">
            {returnOrder.customerName || returnOrder.customerCode || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Kho nhận lại">
            {returnOrder.storageName || returnOrder.storageCode || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Lý do trả">
            {returnOrder.returnReason
              ? (RETURN_REASON_LABELS[returnOrder.returnReason] ??
                returnOrder.returnReason)
              : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Người tạo">
            {returnOrder.createBy || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày tạo">
            {returnOrder.createDate
              ? dayjs(returnOrder.createDate).format('DD/MM/YYYY HH:mm')
              : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="Ghi chú">
            {returnOrder.note || '—'}
          </Descriptions.Item>

          {returnOrder.status === '2' && (
            <>
              <Descriptions.Item label="Người duyệt nhập kho">
                {returnOrder.approveBy || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày duyệt">
                {returnOrder.approveDate
                  ? dayjs(returnOrder.approveDate).format('DD/MM/YYYY HH:mm')
                  : '—'}
              </Descriptions.Item>
            </>
          )}

          {returnOrder.status === '3' && (
            <>
              <Descriptions.Item label="Người từ chối">
                {returnOrder.rejectBy || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày từ chối">
                {returnOrder.rejectDate
                  ? dayjs(returnOrder.rejectDate).format('DD/MM/YYYY HH:mm')
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Lý do từ chối">
                <Text type="danger">{returnOrder.rejectReason || '—'}</Text>
              </Descriptions.Item>
            </>
          )}

          {returnOrder.status === '4' && (
            <>
              <Descriptions.Item label="Người hủy">
                {returnOrder.cancelBy || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày hủy">
                {returnOrder.cancelDate
                  ? dayjs(returnOrder.cancelDate).format('DD/MM/YYYY HH:mm')
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Lý do hủy">
                <Text type="secondary">{returnOrder.cancelReason || '—'}</Text>
              </Descriptions.Item>
            </>
          )}
        </Descriptions>
      </Card>

      <Card title="Chi tiết mặt hàng trả lại" size="small">
        <Table
          rowKey="materialCode"
          columns={columns}
          dataSource={returnOrder.items ?? []}
          pagination={false}
          size="small"
          scroll={{ x: 900 }}
        />
      </Card>

      <ReturnApproveModal
        open={approveOpen}
        returnOrder={returnOrder}
        onClose={() => setApproveOpen(false)}
        onSuccess={(updated) => {
          setReturnOrder(updated);
          setApproveOpen(false);
        }}
        onConflict={() => {
          void loadDetail();
        }}
      />

      <Modal
        open={rejectModalOpen}
        title={`Từ chối phiếu trả hàng ${returnOrder.code}`}
        onCancel={() => setRejectModalOpen(false)}
        onOk={() => void handleConfirmReject()}
        okText="Xác nhận từ chối"
        okButtonProps={{ danger: true, loading: rejectSubmitting }}
        cancelText="Đóng"
      >
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          Lý do từ chối <Text type="danger">*</Text>
        </Text>
        <Input.TextArea
          rows={3}
          placeholder="Nhập lý do từ chối tiếp nhận hàng trả..."
          value={rejectReason}
          onChange={(e) => {
            setRejectReason(e.target.value);
            if (rejectError) setRejectError(null);
          }}
        />
        {rejectError && (
          <Text type="danger" style={{ fontSize: 12 }}>
            {rejectError}
          </Text>
        )}
      </Modal>

      <Modal
        open={cancelModalOpen}
        title={`Hủy phiếu trả hàng ${returnOrder.code}`}
        onCancel={() => setCancelModalOpen(false)}
        onOk={() => void handleConfirmCancel()}
        okText="Xác nhận hủy"
        okButtonProps={{ danger: true, loading: cancelSubmitting }}
        cancelText="Đóng"
      >
        <Text strong style={{ display: 'block', marginBottom: 8 }}>
          Lý do hủy phiếu <Text type="danger">*</Text>
        </Text>
        <Input.TextArea
          rows={3}
          placeholder="Nhập lý do hủy phiếu trả hàng..."
          value={cancelReason}
          onChange={(e) => {
            setCancelReason(e.target.value);
            if (cancelError) setCancelError(null);
          }}
        />
        {cancelError && (
          <Text type="danger" style={{ fontSize: 12 }}>
            {cancelError}
          </Text>
        )}
      </Modal>
    </Space>
  );
}

export default ReturnDetailPage;
