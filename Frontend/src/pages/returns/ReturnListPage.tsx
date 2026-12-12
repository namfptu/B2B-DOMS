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
  CheckCircleOutlined,
  CloseCircleOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { returnApi } from '@/api/return.api';
import { PERMISSIONS } from '@/constants/permissions';
import ReturnApproveModal from '@/pages/returns/components/ReturnApproveModal';
import { useAuthStore } from '@/store/authStore';
import {
  RETURN_REASON_LABELS,
  RETURN_STATUS_META,
  type PoReturnDto,
  type PoReturnSearchParams,
} from '@/types/return.types';
import { isConcurrencyError } from '@/utils/apiHandler';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export function ReturnListPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission(PERMISSIONS.RTN.CREATE);
  const canApprove = hasPermission(PERMISSIONS.RTN.APPROVE);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PoReturnDto[]>([]);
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

  const [approveOpen, setApproveOpen] = useState(false);
  const [approveTarget, setApproveTarget] = useState<PoReturnDto | null>(null);
  const [approveLoadingCode, setApproveLoadingCode] = useState<string | null>(
    null,
  );

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<PoReturnDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState<string | null>(
    null,
  );
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<PoReturnDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(
    null,
  );
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  const fetchReturns = useCallback(
    async (page = pagination.currentPage, size = pagination.pageSize) => {
      setLoading(true);
      try {
        const params: PoReturnSearchParams = {
          currentPage: page,
          pageSize: size,
          keyWord: keyWord.trim() || undefined,
          status: statusFilter,
          fromDate: dateRange?.[0]
            ? dateRange[0].format('YYYY-MM-DD')
            : undefined,
          toDate: dateRange?.[1]
            ? dateRange[1].format('YYYY-MM-DD')
            : undefined,
        };
        const res = await returnApi.search(params);
        setData(res.data ?? []);
        setTotalRecord(res.totalRecord ?? 0);
      } catch {
        // handled by interceptor / apiHandler
      } finally {
        setLoading(false);
      }
    },
    [pagination.currentPage, pagination.pageSize, keyWord, statusFilter, dateRange],
  );

  useEffect(() => {
    void fetchReturns(pagination.currentPage, pagination.pageSize);
  }, [fetchReturns, pagination.currentPage, pagination.pageSize]);

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
    void fetchReturns(1, pagination.pageSize);
  };

  const handleReset = () => {
    setKeyWord('');
    setStatusFilter(undefined);
    setDateRange(null);
    setPagination({ currentPage: 1, pageSize: 20 });
  };

  const handleTableChange = (pag: TablePaginationConfig) => {
    setPagination({
      currentPage: pag.current ?? 1,
      pageSize: pag.pageSize ?? 20,
    });
  };

  const openApproveModal = async (record: PoReturnDto) => {
    setApproveLoadingCode(record.code);
    try {
      const full = await returnApi.getByCode(record.code);
      setApproveTarget(full);
      setApproveOpen(true);
    } catch {
      // handled
    } finally {
      setApproveLoadingCode(null);
    }
  };

  const openRejectModal = (record: PoReturnDto) => {
    setRejectTarget(record);
    setRejectReason('');
    setRejectReasonError(null);
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectReasonError('Vui lòng nhập lý do từ chối phiếu trả hàng.');
      return;
    }
    setRejectSubmitting(true);
    try {
      await returnApi.reject({
        code: rejectTarget.code,
        rejectReason: reason,
        rowVersion: rejectTarget.rowVersion,
      });
      setRejectModalOpen(false);
      void fetchReturns();
    } catch (error) {
      if (isConcurrencyError(error)) {
        setRejectModalOpen(false);
        void fetchReturns();
      }
    } finally {
      setRejectSubmitting(false);
    }
  };

  const openCancelModal = (record: PoReturnDto) => {
    setCancelTarget(record);
    setCancelReason('');
    setCancelReasonError(null);
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    if (!reason) {
      setCancelReasonError('Vui lòng nhập lý do hủy phiếu trả hàng.');
      return;
    }
    setCancelSubmitting(true);
    try {
      await returnApi.cancel(cancelTarget.code, {
        cancelReason: reason,
        rowVersion: cancelTarget.rowVersion,
      });
      setCancelModalOpen(false);
      void fetchReturns();
    } catch (error) {
      if (isConcurrencyError(error)) {
        setCancelModalOpen(false);
        void fetchReturns();
      }
    } finally {
      setCancelSubmitting(false);
    }
  };

  const columns: ColumnsType<PoReturnDto> = [
    {
      title: 'Mã phiếu trả',
      dataIndex: 'code',
      key: 'code',
      width: 170,
      render: (val: string) => (
        <Button
          type="link"
          style={{ padding: 0, fontWeight: 600 }}
          onClick={() => navigate(`/returns/${val}`)}
        >
          {val}
        </Button>
      ),
    },
    {
      title: 'Đơn hàng gốc',
      dataIndex: 'originalOrderCode',
      key: 'originalOrderCode',
      width: 165,
      render: (val: string) => (
        <Button
          type="link"
          style={{ padding: 0 }}
          onClick={() => navigate(`/orders/${val}`)}
        >
          {val}
        </Button>
      ),
    },
    {
      title: 'Khách hàng',
      key: 'customer',
      render: (_, r) => (
        <div>
          <Text strong>{r.customerName || r.customerCode || '—'}</Text>
          {r.customerCode && r.customerName && (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.customerCode}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Kho nhận lại',
      key: 'storage',
      width: 180,
      render: (_, r) => r.storageName || r.storageCode || '—',
    },
    {
      title: 'Ngày trả',
      dataIndex: 'returnDate',
      key: 'returnDate',
      width: 125,
      render: (val?: string | null) =>
        val ? dayjs(val).format('DD/MM/YYYY') : '—',
    },
    {
      title: 'Lý do trả',
      dataIndex: 'returnReason',
      key: 'returnReason',
      width: 180,
      render: (val?: string | null) =>
        val ? (RETURN_REASON_LABELS[val] ?? val) : '—',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 155,
      render: (val?: string | null) => {
        const meta = (val && RETURN_STATUS_META[val]) || {
          label: val || 'Không rõ',
          color: 'default',
        };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 170,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => navigate(`/returns/${record.code}`)}
            />
          </Tooltip>

          {canApprove && record.status === '1' && (
            <>
              <Tooltip title="Duyệt nhập kho">
                <Button
                  size="small"
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  loading={approveLoadingCode === record.code}
                  onClick={() => void openApproveModal(record)}
                />
              </Tooltip>
              <Tooltip title="Từ chối trả">
                <Button
                  size="small"
                  danger
                  icon={<CloseCircleOutlined />}
                  onClick={() => openRejectModal(record)}
                />
              </Tooltip>
            </>
          )}

          {canCreate && record.status === '1' && (
            <Tooltip title="Hủy phiếu trả">
              <Button
                size="small"
                icon={<StopOutlined />}
                onClick={() => openCancelModal(record)}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Row justify="space-between" align="middle">
        <Col>
          <Title level={4} style={{ margin: 0 }}>
            Quản lý phiếu trả hàng
          </Title>
          <Text type="secondary">
            Theo dõi yêu cầu trả hàng từ đơn đã hoàn thành và duyệt nhập lại kho
          </Text>
        </Col>
        {canCreate && (
          <Col>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/returns/create')}
            >
              Tạo phiếu trả hàng
            </Button>
          </Col>
        )}
      </Row>

      <Card size="small">
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input
              allowClear
              placeholder="Tìm mã phiếu trả, mã đơn gốc, khách hàng..."
              prefix={<SearchOutlined />}
              value={keyWord}
              onChange={(e) => setKeyWord(e.target.value)}
              onPressEnter={handleSearch}
            />
          </Col>
          <Col xs={24} sm={12} md={5}>
            <Select
              allowClear
              style={{ width: '100%' }}
              placeholder="Trạng thái"
              value={statusFilter}
              onChange={setStatusFilter}
              options={Object.entries(RETURN_STATUS_META).map(
                ([value, meta]) => ({
                  value,
                  label: meta.label,
                }),
              )}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              placeholder={['Từ ngày trả', 'Đến ngày trả']}
              value={dateRange}
              onChange={(vals) => setDateRange(vals)}
            />
          </Col>
          <Col xs={24} sm={12} md={5}>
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
        <Table
          rowKey="code"
          loading={loading}
          columns={columns}
          dataSource={data}
          scroll={{ x: 1100 }}
          pagination={{
            current: pagination.currentPage,
            pageSize: pagination.pageSize,
            total: totalRecord,
            showSizeChanger: true,
            showTotal: (t) => `Tổng ${t} phiếu trả hàng`,
          }}
          onChange={handleTableChange}
        />
      </Card>

      <ReturnApproveModal
        open={approveOpen}
        returnOrder={approveTarget}
        onClose={() => setApproveOpen(false)}
        onSuccess={() => {
          setApproveOpen(false);
          void fetchReturns();
        }}
        onConflict={() => {
          void fetchReturns();
        }}
      />

      <Modal
        open={rejectModalOpen}
        title={`Từ chối phiếu trả hàng ${rejectTarget?.code ?? ''}`}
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
            if (rejectReasonError) setRejectReasonError(null);
          }}
        />
        {rejectReasonError && (
          <Text type="danger" style={{ fontSize: 12 }}>
            {rejectReasonError}
          </Text>
        )}
      </Modal>

      <Modal
        open={cancelModalOpen}
        title={`Hủy phiếu trả hàng ${cancelTarget?.code ?? ''}`}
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
            if (cancelReasonError) setCancelReasonError(null);
          }}
        />
        {cancelReasonError && (
          <Text type="danger" style={{ fontSize: 12 }}>
            {cancelReasonError}
          </Text>
        )}
      </Modal>
    </Space>
  );
}

export default ReturnListPage;
