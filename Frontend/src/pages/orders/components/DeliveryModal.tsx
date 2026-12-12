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
import { CarOutlined } from '@ant-design/icons';
import { orderApi } from '@/api/order.api';
import { isConcurrencyError } from '@/utils/apiHandler';
import type {
  PoHhkDeliveryItemDto,
  PoHhkDetailItemDto,
  PoHhkDto,
} from '@/types/order.types';

const { Text } = Typography;

const TOLERANCE_RATIO = 1.1; // Dung sai cân trạm tối đa +10% so với số lượng duyệt

interface DeliveryRow extends PoHhkDetailItemDto {
  key: string;
  approvedQty: number;
  realQty: number;
  maxAllowedQty: number;
}

interface DeliveryModalProps {
  open: boolean;
  order: PoHhkDto | null;
  onCancel: () => void;
  onSuccess: (updatedOrder: PoHhkDto) => void;
  onConflict?: () => void;
}

function roundTwo(val: number): number {
  return Math.round(val * 100) / 100;
}

export function DeliveryModal({
  open,
  order,
  onCancel,
  onSuccess,
  onConflict,
}: DeliveryModalProps) {
  const [rows, setRows] = useState<DeliveryRow[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && order) {
      const initialRows: DeliveryRow[] = (order.items ?? []).map((item, idx) => {
        const approvedQty = item.approveQuantity ?? item.quantity ?? 0;
        const defaultReal =
          item.realQuantity !== null &&
          item.realQuantity !== undefined &&
          item.realQuantity > 0
            ? item.realQuantity
            : approvedQty;
        return {
          ...item,
          key: `${item.materialCode}-${item.numberItem ?? idx + 1}`,
          approvedQty,
          realQty: defaultReal,
          maxAllowedQty: roundTwo(approvedQty * TOLERANCE_RATIO),
        };
      });
      setRows(initialRows);
      setNote('');
      setValidationError(null);
    }
  }, [open, order]);

  const totals = useMemo(() => {
    const totalOrdered = rows.reduce((sum, r) => sum + (r.quantity ?? 0), 0);
    const totalApproved = rows.reduce((sum, r) => sum + r.approvedQty, 0);
    const totalReal = rows.reduce((sum, r) => sum + r.realQty, 0);
    const totalDiff = roundTwo(totalReal - totalApproved);
    return { totalOrdered, totalApproved, totalReal, totalDiff };
  }, [rows]);

  const handleQtyChange = (key: string, val: number | null) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const numeric = val ?? 0;
        const clamped = Math.max(0, Math.min(numeric, row.maxAllowedQty));
        return { ...row, realQty: clamped };
      }),
    );
    if (validationError) {
      setValidationError(null);
    }
  };

  const handleConfirm = async () => {
    if (!order) return;
    if (rows.length === 0) {
      setValidationError('Đơn hàng không có mặt hàng để xác nhận thực xuất.');
      return;
    }

    for (const r of rows) {
      if (r.realQty < 0 || r.realQty > r.maxAllowedQty) {
        setValidationError(
          `Số lượng thực xuất của ${r.materialCode} phải từ 0 đến ${r.maxAllowedQty.toLocaleString('vi-VN')} (dung sai +10%).`,
        );
        return;
      }
    }

    if (totals.totalReal <= 0) {
      setValidationError('Tổng số lượng thực xuất của đơn hàng phải lớn hơn 0.');
      return;
    }

    setSubmitting(true);
    try {
      const itemsPayload: PoHhkDeliveryItemDto[] = rows.map((r) => ({
        materialCode: r.materialCode,
        numberItem: r.numberItem,
        realQuantity: r.realQty,
      }));

      const updated = await orderApi.confirmDelivery({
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

  const renderDiff = (diff: number) => {
    if (diff === 0) {
      return <Text type="secondary">0</Text>;
    }
    const sign = diff > 0 ? '+' : '';
    return (
      <Text strong style={{ color: diff > 0 ? '#1677FF' : '#FA8C16' }}>
        {sign}
        {diff.toLocaleString('vi-VN')}
      </Text>
    );
  };

  const columns: ColumnsType<DeliveryRow> = [
    {
      title: 'STT',
      width: 50,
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
      width: 90,
      align: 'center',
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: 'SL đặt',
      dataIndex: 'quantity',
      width: 100,
      align: 'right',
      render: (val: number) => (val ?? 0).toLocaleString('vi-VN'),
    },
    {
      title: 'SL duyệt',
      dataIndex: 'approvedQty',
      width: 105,
      align: 'right',
      render: (val: number) => (
        <Text strong style={{ color: '#1677FF' }}>
          {val.toLocaleString('vi-VN')}
        </Text>
      ),
    },
    {
      title: 'SL thực xuất (cân)',
      key: 'realQty',
      width: 165,
      align: 'right',
      render: (_, record) => (
        <InputNumber
          min={0}
          max={record.maxAllowedQty}
          precision={2}
          step={0.5}
          style={{ width: '100%' }}
          value={record.realQty}
          onChange={(val) => handleQtyChange(record.key, val)}
        />
      ),
    },
    {
      title: 'Chênh lệch',
      key: 'diff',
      width: 110,
      align: 'right',
      render: (_, record) => renderDiff(roundTwo(record.realQty - record.approvedQty)),
    },
  ];

  return (
    <Modal
      title={
        <Space>
          <CarOutlined style={{ color: '#1677FF' }} />
          <span>
            Xác nhận cân trạm thực xuất{order ? `: ${order.code}` : ''}
          </span>
        </Space>
      }
      open={open}
      onCancel={() => {
        if (!submitting) onCancel();
      }}
      onOk={() => void handleConfirm()}
      okText="Xác nhận thực xuất"
      cancelText="Đóng"
      okButtonProps={{
        loading: submitting,
        disabled: rows.length === 0 || totals.totalReal <= 0,
      }}
      width={880}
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
            <Descriptions.Item label="Phương tiện" span={2}>
              {order.vehicleCode
                ? `${order.vehicleCode}${order.vehicleInfo ? ` (${order.vehicleInfo})` : ''}`
                : '--'}
            </Descriptions.Item>
          </Descriptions>
        )}

        <Alert
          type="info"
          showIcon
          message="Nhập khối lượng thực tế qua trạm cân (cho phép dung sai tối đa +10% so với số lượng đã duyệt). Sau khi xác nhận, đơn hàng sẽ chuyển sang trạng thái Hoàn thành."
        />

        <Table<DeliveryRow>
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
                <Text strong style={{ color: '#1677FF' }}>
                  {totals.totalApproved.toLocaleString('vi-VN')}
                </Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={5} align="right">
                <Text
                  strong
                  type={totals.totalReal <= 0 ? 'danger' : 'success'}
                >
                  {totals.totalReal.toLocaleString('vi-VN')}
                </Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={6} align="right">
                {renderDiff(totals.totalDiff)}
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />

        {validationError && (
          <Alert type="error" showIcon message={validationError} />
        )}

        <div>
          <Text strong style={{ display: 'block', marginBottom: 6 }}>
            Ghi chú cân trạm / giao nhận (tùy chọn)
          </Text>
          <Input.TextArea
            rows={2}
            placeholder="Ví dụ: Số phiếu cân, số seal niêm phong, ghi chú chênh lệch..."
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

export default DeliveryModal;
