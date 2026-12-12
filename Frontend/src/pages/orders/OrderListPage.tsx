import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
  CarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { orderApi } from '@/api/order.api';
import { isConcurrencyError } from '@/utils/apiHandler';
import { PERMISSIONS } from '@/constants/permissions';
import ApprovalModal from '@/pages/orders/components/ApprovalModal';
import DeliveryModal from '@/pages/orders/components/DeliveryModal';
import { useAuthStore } from '@/store/authStore';
import {
  ORDER_STATUS_META,
  type PoHhkDto,
  type PoSearchParams,
} from '@/types/order.types';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export function OrderListPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission(PERMISSIONS.PO.CREATE);
  const canUpdate = hasPermission(PERMISSIONS.PO.UPDATE);
  const canCancel = hasPermission(PERMISSIONS.PO.CANCEL);
  const canApprove = hasPermission(PERMISSIONS.PO.APPROVE);
  const canDelivery = hasPermission(PERMISSIONS.PO.DELIVERY);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PoHhkDto[]>([]);
  const [totalRecord, setTotalRecord] = useState(0);

  const [keyWord, setKeyWord] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(
    undefined,
  );
  const [dateRange, setDateRange] = useState<
    [Dayjs | null, Dayjs | null] | null
  >(null);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 20,
  });

  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvalOrder, setApprovalOrder] = useState<PoHhkDto | null>(null);
  const [approvalLoadingCode, setApprovalLoadingCode] = useState<string | null>(
    null,
  );

  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState<PoHhkDto | null>(null);
  const [deliveryLoadingCode, setDeliveryLoadingCode] = useState<string | null>(
    null,
  );

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetCode, setRejectTargetCode] = useState<string | null>(null);
  const [rejectTargetRowVersion, setRejectTargetRowVersion] = useState<
    string | null | undefined
  >(undefined);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState<string | null>(
    null,
  );
  const [rejecting, setRejecting] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelTargetCode, setCancelTargetCode] = useState<string | null>(null);
  const [cancelTargetRowVersion, setCancelTargetRowVersion] = useState<
    string | null | undefined
  >(undefined);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(
    null,
  );
  const [cancelling, setCancelling] = useState(false);

  const handleOpenDetail = (code: string) => {
    navigate(`/orders/${encodeURIComponent(code)}`);
  };

  const handleOpenApproval = async (code: string) => {
    setApprovalLoadingCode(code);
    try {
      const orderData = await orderApi.getByCode(code);
      setApprovalOrder(orderData);
      setApprovalOpen(true);
    } catch {
      // Error toast handled by apiHandler
    } finally {
      setApprovalLoadingCode(null);
    }
  };

  const handleOpenDelivery = async (code: string) => {
    setDeliveryLoadingCode(code);
    try {
      const orderData = await orderApi.getByCode(code);
      setDeliveryOrder(orderData);
      setDeliveryOpen(true);
    } catch {
      // Error toast handled by apiHandler
    } finally {
      setDeliveryLoadingCode(null);
    }
  };

  const handleOpenReject = (code: string, rowVersion?: string | null) => {
    setRejectTargetCode(code);
    setRejectTargetRowVersion(rowVersion);
    setRejectReason('');
    setRejectReasonError(null);
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectTargetCode) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectReasonError('Vui lòng nhập lý do từ chối đơn hàng.');
      return;
    }

    setRejecting(true);
    try {
      await orderApi.reject({
        code: rejectTargetCode,
        rejectReason: trimmed,
        rowVersion: rejectTargetRowVersion,
      });
      setRejectModalOpen(false);
      setRejectTargetCode(null);
      setRejectTargetRowVersion(undefined);
      setRejectReason('');
      void fetchOrders();
    } catch (err) {
      if (isConcurrencyError(err)) {
        setRejectModalOpen(false);
        setRejectTargetCode(null);
        setRejectTargetRowVersion(undefined);
        void fetchOrders();
      }
      // Error toast handled by apiHandler / axiosInstance
    } finally {
      setRejecting(false);
    }
  };

  const fetchOrders = useCallback(
    async (page = pagination.currentPage, pageSize = pagination.pageSize) => {
      setLoading(true);
      try {
        const params: PoSearchParams = {
          currentPage: page,
          pageSize,
          keyWord: keyWord.trim() || undefined,
          status: statusFilter,
          fromDate: dateRange?.[0]
            ? dateRange[0].format('YYYY-MM-DD')
            : undefined,
          toDate: dateRange?.[1]
            ? dateRange[1].format('YYYY-MM-DD')
            : undefined,
        };
        const res = await orderApi.search(params);
        setData(res.data ?? []);
        setTotalRecord(res.totalRecord ?? 0);
      } catch {
        // Error toast handled by apiHandler
      } finally {
        setLoading(false);
      }
    },
    [
      pagination.currentPage,
      pagination.pageSize,
      keyWord,
      statusFilter,
      dateRange,
    ],
  );

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
    void fetchOrders(1, pagination.pageSize);
  };

  const handleReset = () => {
    setKeyWord('');
    setStatusFilter(undefined);
    setDateRange(null);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  const handleOpenCancel = (code: string, rowVersion?: string | null) => {
    setCancelTargetCode(code);
    setCancelTargetRowVersion(rowVersion);
    setCancelReason('');
    setCancelReasonError(null);
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetCode) return;
    const trimmed = cancelReason.trim();
    if (!trimmed) {
      setCancelReasonError('Vui lòng nhập lý do hủy đơn hàng.');
      return;
    }

    setCancelling(true);
    try {
      await orderApi.cancel(cancelTargetCode, {
        cancelReason: trimmed,
        rowVersion: cancelTargetRowVersion,
      });
      setCancelModalOpen(false);
      setCancelTargetCode(null);
      setCancelTargetRowVersion(undefined);
      setCancelReason('');
      void fetchOrders();
    } catch (err) {
      if (isConcurrencyError(err)) {
        setCancelModalOpen(false);
        setCancelTargetCode(null);
        setCancelTargetRowVersion(undefined);
        void fetchOrders();
      }
      // Error toast handled by apiHandler / axiosInstance
    } finally {
      setCancelling(false);
    }
  };

  const handleTableChange = (pager: TablePaginationConfig) => {
    const nextPage = pager.current ?? 1;
    const nextSize = pager.pageSize ?? 20;
    setPagination({ currentPage: nextPage, pageSize: nextSize });
  };

  const columns: ColumnsType<PoHhkDto> = [
    {
      title: 'Mã đơn hàng',
      dataIndex: 'code',
      width: 155,
      render: (code: string) => (
        <Button
          type="link"
          style={{ padding: 0, fontWeight: 600 }}
          onClick={() => void handleOpenDetail(code)}
        >
          {code}
        </Button>
      ),
    },
    {
      title: 'Khách hàng',
      key: 'customer',
      width: 230,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.customerName || '--'}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.customerCode || '--'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Ngày đặt',
      dataIndex: 'orderDate',
      width: 130,
      render: (val?: string | null) =>
        val ? dayjs(val).format('DD/MM/YYYY HH:mm') : '--',
    },
    {
      title: 'Ngày hẹn giao',
      dataIndex: 'deliveryDate',
      width: 125,
      render: (val?: string | null) =>
        val ? dayjs(val).format('DD/MM/YYYY') : '--',
    },
    {
      title: 'Kho xuất',
      key: 'storage',
      width: 160,
      render: (_, record) => record.storageName || record.storageCode || '--',
    },
    {
      title: 'Phương tiện',
      key: 'vehicle',
      width: 170,
      render: (_, record) =>
        record.vehicleCode ? (
          <Space direction="vertical" size={0}>
            <Text>{record.vehicleCode}</Text>
            {record.vehicleInfo && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.vehicleInfo}
              </Text>
            )}
          </Space>
        ) : (
          '--'
        ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 130,
      align: 'center',
      render: (status?: string | null) => {
        const meta = status ? ORDER_STATUS_META[status] : undefined;
        return (
          <Tag color={meta?.color ?? 'default'}>
            {meta?.label ?? status ?? 'Không rõ'}
          </Tag>
        );
      },
    },
    {
      title: 'Ghi chú',
      dataIndex: 'note',
      width: 240,
      ellipsis: { showTitle: false },
      render: (val?: string | null) =>
        val ? (
          <Tooltip placement="topLeft" title={val}>
            <span>{val}</span>
          </Tooltip>
        ) : (
          '--'
        ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 320,
      align: 'center',
      fixed: 'right',
      render: (_, record) => {
        const allowEdit =
          canUpdate && (record.status === '1' || record.status === '5');
        const allowCancel =
          canCancel &&
          ['1', '2', '3', '5'].includes(record.status ?? '');
        const allowApproveOrReject =
          canApprove && (record.status === '1' || record.status === '2');
        const allowDelivery =
          canDelivery && record.status === '3';

        return (
          <Space size={4} wrap>
            <Tooltip title="Xem chi tiết đơn hàng">
              <Button
                type="link"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handleOpenDetail(record.code)}
              >
                Chi tiết
              </Button>
            </Tooltip>
            {allowApproveOrReject && (
              <>
                <Tooltip title="Phê duyệt đơn hàng & số lượng">
                  <Button
                    type="link"
                    size="small"
                    style={{ color: '#52C41A' }}
                    icon={<CheckCircleOutlined />}
                    loading={approvalLoadingCode === record.code}
                    onClick={() => void handleOpenApproval(record.code)}
                  >
                    Duyệt
                  </Button>
                </Tooltip>
                <Tooltip title="Từ chối đơn hàng">
                  <Button
                    type="link"
                    danger
                    size="small"
                    icon={<CloseCircleOutlined />}
                    onClick={() => handleOpenReject(record.code, record.rowVersion)}
                  >
                    Từ chối
                  </Button>
                </Tooltip>
              </>
            )}
            {allowDelivery && (
              <Tooltip title="Xác nhận cân trạm thực xuất">
                <Button
                  type="link"
                  size="small"
                  style={{ color: '#1677FF' }}
                  icon={<CarOutlined />}
                  loading={deliveryLoadingCode === record.code}
                  onClick={() => void handleOpenDelivery(record.code)}
                >
                  Cân xuất kho
                </Button>
              </Tooltip>
            )}
            {allowEdit && (
              <Tooltip title="Chỉnh sửa đơn hàng">
                <Button
                  type="link"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() =>
                    navigate(`/orders/edit/${encodeURIComponent(record.code)}`)
                  }
                >
                  Sửa
                </Button>
              </Tooltip>
            )}
            {allowCancel && (
              <Tooltip title="Hủy đơn hàng">
                <Button
                  type="link"
                  danger
                  size="small"
                  icon={<StopOutlined />}
                  onClick={() => handleOpenCancel(record.code, record.rowVersion)}
                >
                  Hủy
                </Button>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row justify="space-between" align="middle">
        <Col>
          <Title level={4} style={{ margin: 0 }}>
            Danh sách đơn hàng
          </Title>
        </Col>
        <Col>
          {canCreate && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/orders/create')}
            >
              Tạo đơn hàng mới
            </Button>
          )}
        </Col>
      </Row>

      <Card>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={8}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm theo mã đơn, mã/tên khách hàng, biển số xe..."
              value={keyWord}
              onChange={(e) => setKeyWord(e.target.value)}
              onPressEnter={handleSearch}
            />
          </Col>
          <Col xs={24} sm={12} md={5}>
            <Select
              allowClear
              style={{ width: '100%' }}
              placeholder="Lọc trạng thái"
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              options={Object.entries(ORDER_STATUS_META).map(([key, meta]) => ({
                value: key,
                label: meta.label,
              }))}
            />
          </Col>
          <Col xs={24} sm={12} md={7}>
            <RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              value={dateRange}
              onChange={(dates) => setDateRange(dates)}
              placeholder={['Từ ngày đặt', 'Đến ngày đặt']}
            />
          </Col>
          <Col xs={24} md={4}>
            <Space>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={handleSearch}
              >
                Tìm
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                Đặt lại
              </Button>
            </Space>
          </Col>
        </Row>

        <Table<PoHhkDto>
          rowKey="code"
          loading={loading}
          columns={columns}
          dataSource={data}
          scroll={{ x: 1500 }}
          pagination={{
            current: pagination.currentPage,
            pageSize: pagination.pageSize,
            total: totalRecord,
            showSizeChanger: true,
            showTotal: (total) => `Tổng ${total} đơn hàng`,
          }}
          onChange={handleTableChange}
        />
      </Card>

      <ApprovalModal
        open={approvalOpen}
        order={approvalOrder}
        onCancel={() => {
          setApprovalOpen(false);
          setApprovalOrder(null);
        }}
        onSuccess={() => {
          setApprovalOpen(false);
          setApprovalOrder(null);
          void fetchOrders();
        }}
        onConflict={() => {
          setApprovalOpen(false);
          setApprovalOrder(null);
          void fetchOrders();
        }}
      />

      <DeliveryModal
        open={deliveryOpen}
        order={deliveryOrder}
        onCancel={() => {
          setDeliveryOpen(false);
          setDeliveryOrder(null);
        }}
        onSuccess={() => {
          setDeliveryOpen(false);
          setDeliveryOrder(null);
          void fetchOrders();
        }}
        onConflict={() => {
          setDeliveryOpen(false);
          setDeliveryOrder(null);
          void fetchOrders();
        }}
      />

      <Modal
        title={
          rejectTargetCode
            ? `Từ chối đơn hàng: ${rejectTargetCode}`
            : 'Từ chối đơn hàng'
        }
        open={rejectModalOpen}
        onCancel={() => {
          if (!rejecting) {
            setRejectModalOpen(false);
          }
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
          {rejectReasonError && (
            <Text type="danger">{rejectReasonError}</Text>
          )}
        </Space>
      </Modal>

      <Modal
        title={
          cancelTargetCode
            ? `Hủy đơn hàng: ${cancelTargetCode}`
            : 'Hủy đơn hàng'
        }
        open={cancelModalOpen}
        onCancel={() => {
          if (!cancelling) {
            setCancelModalOpen(false);
          }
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
          {cancelReasonError && (
            <Text type="danger">{cancelReasonError}</Text>
          )}
        </Space>
      </Modal>
    </Space>
  );
}

export default OrderListPage;
