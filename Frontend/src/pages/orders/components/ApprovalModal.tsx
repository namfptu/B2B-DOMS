import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Descriptions,
  Input,
  InputNumber,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined } from '@ant-design/icons';
import { orderApi } from '@/api/order.api';
import { isConcurrencyError } from '@/utils/apiHandler';
import type {
  PoHhkApproveItemDto,
  PoHhkDetailItemDto,
  PoHhkDto,
} from '@/types/order.types';

const { Text } = Typography;

interface ApprovalRow extends PoHhkDetailItemDto {
  key: string;
  approveQty: number;
}

interface ApprovalModalProps {
  open: boolean;
  order: PoHhkDto | null;
  onCancel: () => void;
  onSuccess: (updatedOrder: PoHhkDto) => void;
  onConflict?: () => void;
}

export function ApprovalModal({
  open,
  order,
  onCancel,
  onSuccess,
  onConflict,
}: ApprovalModalProps) {
  const [rows, setRows] = useState<ApprovalRow[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && order) {
      const initialRows: ApprovalRow[] = (order.items ?? []).map((item, idx) => ({
        ...item,
        key: `${item.materialCode}-${item.numberItem ?? idx + 1}`,
        approveQty: item.quantity ?? 0,
      }));
      setRows(initialRows);
      setNote('');
      setValidationError(null);
    }
  }, [open, order]);

  const totals = useMemo(() => {
    const totalOrdered = rows.reduce((sum, r) => sum + (r.quantity ?? 0), 0);
    const totalApproved = rows.reduce((sum, r) => sum + (r.approveQty ?? 0), 0);
    return { totalOrdered, totalApproved };
  }, [rows]);

  const handleQtyChange = (key: string, val: number | null) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const maxQty = row.quantity ?? 0;
        const numeric = val ?? 0;
        const clamped = Math.max(0, Math.min(numeric, maxQty));
        return { ...row, approveQty: clamped };
      }),
    );
    if (validationError) {
      setValidationError(null);
    }
  };

  const handleConfirm = async () => {
    if (!order) return;
    if (rows.length === 0) {
      setValidationError('Đơn hàng không có mặt hàng để phê duyệt.');
      return;
    }

    for (const r of rows) {
      if (r.approveQty < 0 || r.approveQty > r.quantity) {
        setValidationError(
          `Số lượng duyệt của ${r.materialCode} phải từ 0 đến ${r.quantity}.`,
        );
        return;
      }
    }

    if (totals.totalApproved <= 0) {
      setValidationError('Tổng số lượng duyệt của đơn hàng phải lớn hơn 0.');
      return;
    }

    setSubmitting(true);
    try {
      const itemsPayload: PoHhkApproveItemDto[] = rows.map((r) => ({
        materialCode: r.materialCode,
        numberItem: r.numberItem,
        approveQuantity: r.approveQty,
      }));

      const updated = await orderApi.approve({
        code: order.code,
        note: note.trim() || undefined,
        rowVersion: order.rowVersion,
        items: itemsPayload,
      });
      onSuccess(updated);
    } catch (err) {
      if (isConcurrencyError(err)) {
        onConflict?.();
      }
      // Error toast handled by apiHandler / axiosInstance
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnsType<ApprovalRow> = [
    {
      title: 'STT',
      width: 55,
      align: 'center',
      render: (_, r, idx) => r.numberItem ?? idx + 1,
    },
    {
      title: 'Mã sản phẩm',
      dataIndex: 'materialCode',
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'ĐVT',
      dataIndex: 'unitCode',
      width: 100,
      align: 'center',
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: 'Số lượng đặt',
      dataIndex: 'quantity',
      width: 130,
      align: 'right',
      render: (val: number) => (val ?? 0).toLocaleString('vi-VN'),
    },
    {
      title: 'Số lượng duyệt',
      key: 'approveQty',
      width: 170,
      align: 'right',
      render: (_, record) => (
        <InputNumber
          min={0}
          max={record.quantity}
          precision={2}
          step={0.5}
          style={{ width: '100%' }}
          value={record.approveQty}
          onChange={(val) => handleQtyChange(record.key, val)}
        />
      ),
    },
  ];

  return (
    <Modal
      title={
        <Space>
          <CheckCircleOutlined style={{ color: '#52C41A' }} />
          <span>
            Phê duyệt đơn hàng{order ? `: ${order.code}` : ''}
          </span>
        </Space>
      }
      open={open}
      onCancel={() => {
        if (!submitting) onCancel();
      }}
      onOk={() => void handleConfirm()}
      okText="Xác nhận phê duyệt"
      cancelText="Đóng"
      okButtonProps={{
        loading: submitting,
        disabled: rows.length === 0 || totals.totalApproved <= 0,
      }}
      width={780}
      destroyOnClose
    >
      <Space direction="vertical" size={14} style={{ width: '100%' }}>
        {order && (
          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="Khách hàng">
              {order.customerCode} - {order.customerName || '--'}
            </Descriptions.Item>
            <Descriptions.Item label="Kho xuất">
              {order.storageName || order.storageCode || '--'}
            </Descriptions.Item>
          </Descriptions>
        )}

        <Table<ApprovalRow>
          rowKey="key"
          size="small"
          pagination={false}
          columns={columns}
          dataSource={rows}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={3}>
                <Text strong>Tổng cộng</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={3} align="right">
                <Text strong>{totals.totalOrdered.toLocaleString('vi-VN')}</Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={4} align="right">
                <Text
                  strong
                  type={totals.totalApproved <= 0 ? 'danger' : 'success'}
                >
                  {totals.totalApproved.toLocaleString('vi-VN')}
                </Text>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />

        {validationError && (
          <Alert type="error" showIcon message={validationError} />
        )}

        <div>
          <Text strong style={{ display: 'block', marginBottom: 6 }}>
            Ghi chú phê duyệt (tùy chọn)
          </Text>
          <Input.TextArea
            rows={2}
            placeholder="Nhập ghi chú điều chỉnh số lượng hoặc lưu ý xuất kho..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            showCount
          />
        </div>
      </Space>
    </Modal>
  );
}

export default ApprovalModal;
