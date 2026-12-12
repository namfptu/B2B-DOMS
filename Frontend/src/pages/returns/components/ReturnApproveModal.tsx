import { useEffect, useState } from 'react';
import {
  Alert,
  Descriptions,
  Input,
  InputNumber,
  Modal,
  Table,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { returnApi } from '@/api/return.api';
import { isConcurrencyError } from '@/utils/apiHandler';
import {
  RETURN_REASON_LABELS,
  type PoReturnDetailDto,
  type PoReturnDto,
} from '@/types/return.types';

const { Text } = Typography;

interface ReturnApproveModalProps {
  open: boolean;
  returnOrder: PoReturnDto | null;
  onClose: () => void;
  onSuccess: (updated: PoReturnDto) => void;
  onConflict?: () => void;
}

export function ReturnApproveModal({
  open,
  returnOrder,
  onClose,
  onSuccess,
  onConflict,
}: ReturnApproveModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState('');
  const [approvedQtys, setApprovedQtys] = useState<Record<string, number>>({});

  useEffect(() => {
    if (open && returnOrder) {
      const initial: Record<string, number> = {};
      (returnOrder.items ?? []).forEach((it) => {
        initial[it.materialCode] = it.returnQuantity;
      });
      setApprovedQtys(initial);
      setNote('');
    }
  }, [open, returnOrder]);

  const handleConfirm = async () => {
    if (!returnOrder) return;

    const items = (returnOrder.items ?? []).map((it) => ({
      materialCode: it.materialCode,
      approvedReturnQuantity: approvedQtys[it.materialCode] ?? 0,
    }));

    const totalApproved = items.reduce(
      (sum, x) => sum + x.approvedReturnQuantity,
      0,
    );
    if (totalApproved <= 0) {
      message.warning(
        'Tổng số lượng thực nhận nhập kho phải lớn hơn 0. Nếu từ chối toàn bộ, vui lòng dùng nút Từ chối.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const updated = await returnApi.approve({
        code: returnOrder.code,
        note: note.trim() || undefined,
        rowVersion: returnOrder.rowVersion,
        items,
      });
      onSuccess(updated);
    } catch (error) {
      if (isConcurrencyError(error)) {
        onConflict?.();
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnsType<PoReturnDetailDto> = [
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
      dataIndex: 'deliveredQuantity',
      key: 'deliveredQuantity',
      width: 110,
      align: 'right',
      render: (val?: number | null) =>
        val != null ? val.toLocaleString('vi-VN') : '—',
    },
    {
      title: 'SL khách trả',
      dataIndex: 'returnQuantity',
      key: 'returnQuantity',
      width: 110,
      align: 'right',
      render: (val: number) => (
        <Text strong>{val.toLocaleString('vi-VN')}</Text>
      ),
    },
    {
      title: 'SL thực nhận nhập kho',
      key: 'approvedReturnQuantity',
      width: 170,
      align: 'right',
      render: (_, record) => (
        <InputNumber
          min={0}
          max={record.returnQuantity}
          precision={2}
          style={{ width: '100%' }}
          value={approvedQtys[record.materialCode] ?? record.returnQuantity}
          onChange={(val) =>
            setApprovedQtys((prev) => ({
              ...prev,
              [record.materialCode]: typeof val === 'number' ? val : 0,
            }))
          }
        />
      ),
    },
  ];

  return (
    <Modal
      open={open}
      title={`Duyệt nhập kho phiếu trả hàng ${returnOrder?.code ?? ''}`}
      width={840}
      onCancel={onClose}
      onOk={handleConfirm}
      okText="Xác nhận nhập kho"
      cancelText="Đóng"
      confirmLoading={submitting}
      destroyOnClose
    >
      {returnOrder && (
        <>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="Kiểm tra thực tế hàng trả tại kho trước khi xác nhận"
            description="Số lượng thực nhận nhập kho không được vượt quá số lượng khách yêu cầu trả."
          />

          <Descriptions
            bordered
            size="small"
            column={2}
            style={{ marginBottom: 16 }}
          >
            <Descriptions.Item label="Mã phiếu trả">
              <Text strong>{returnOrder.code}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Đơn hàng gốc">
              <Text strong>{returnOrder.originalOrderCode}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Khách hàng">
              {returnOrder.customerName || returnOrder.customerCode || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Kho nhận lại">
              {returnOrder.storageName || returnOrder.storageCode || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Lý do trả" span={2}>
              {returnOrder.returnReason
                ? (RETURN_REASON_LABELS[returnOrder.returnReason] ??
                  returnOrder.returnReason)
                : '—'}
            </Descriptions.Item>
          </Descriptions>

          <Table
            rowKey="materialCode"
            columns={columns}
            dataSource={returnOrder.items ?? []}
            pagination={false}
            size="small"
            bordered
            style={{ marginBottom: 16 }}
          />

          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              Ghi chú kiểm tra / nhập kho (tùy chọn)
            </Text>
            <Input.TextArea
              rows={2}
              placeholder="Ví dụ: Đã kiểm đếm đủ tại cổng kho, tình trạng bao bì nguyên vẹn..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </>
      )}
    </Modal>
  );
}

export default ReturnApproveModal;
