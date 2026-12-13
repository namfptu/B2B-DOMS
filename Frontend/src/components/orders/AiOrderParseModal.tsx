import { useState } from 'react';
import {
  Alert,
  Button,
  Descriptions,
  Divider,
  Input,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  RobotOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { aiOrderApi } from '@/api/aiOrder.api';
import type {
  ParsedOrderItemDto,
  ParsedOrderResultDto,
} from '@/types/aiOrder.types';

const { Text } = Typography;
const { TextArea } = Input;

const SAMPLE_MESSAGES = [
  {
    label: 'Mẫu 1 (Zalo đại lý)',
    text: 'Chào em, anh bên Đại lý Vật liệu Minh Anh đặt giúp anh 25 tấn xi măng PCB40 và 15 tấn xi măng PCB30, lấy hàng tại kho Hải Phòng, giao ngày mai nhé. Nhắn tài xế gọi trước khi vào công trình.',
  },
  {
    label: 'Mẫu 2 (Tin nhắn nhanh)',
    text: 'Cho nhà thầu Hòa Phát 40 tấn xi măng rời xuất kho Trung tâm, giao gấp hôm nay, ưu tiên xe bồn.',
  },
];

interface AiOrderParseModalProps {
  open: boolean;
  onCancel: () => void;
  onApply: (result: ParsedOrderResultDto) => void;
}

const renderConfidenceTag = (confidence: number, matched: boolean) => {
  if (!matched) {
    return <Tag color="error">Chưa khớp</Tag>;
  }
  const pct = Math.round(confidence * 100);
  const color = pct >= 80 ? 'success' : pct >= 65 ? 'warning' : 'orange';
  return <Tag color={color}>Khớp {pct}%</Tag>;
};

export function AiOrderParseModal({
  open,
  onCancel,
  onApply,
}: AiOrderParseModalProps) {
  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState<ParsedOrderResultDto | null>(null);

  const handleParse = async () => {
    if (!rawText.trim()) {
      message.warning('Vui lòng dán hoặc nhập nội dung tin nhắn đặt hàng.');
      return;
    }

    setParsing(true);
    try {
      const parsed = await aiOrderApi.parseText({ rawText: rawText.trim() });
      setResult(parsed);
      if (parsed.warnings.length === 0) {
        message.success('AI đã bóc tách và khớp dữ liệu thành công!');
      } else {
        message.info('AI đã bóc tách xong. Vui lòng kiểm tra các cảnh báo.');
      }
    } catch {
      // Error toast already handled by handleApiResponse / axios interceptor
    } finally {
      setParsing(false);
    }
  };

  const handleApply = () => {
    if (!result) return;
    onApply(result);
    onCancel();
  };

  const itemColumns: ColumnsType<ParsedOrderItemDto> = [
    {
      title: 'Nội dung AI đọc',
      dataIndex: 'rawProductName',
      render: (val: string) => <Text type="secondary">{val}</Text>,
    },
    {
      title: 'Sản phẩm khớp (Master Data)',
      key: 'matchedProduct',
      render: (_, record) =>
        record.isMatched && record.materialCode ? (
          <Space direction="vertical" size={0}>
            <Text strong>
              {record.materialCode} - {record.materialName}
            </Text>
          </Space>
        ) : (
          <Text type="danger">Không tìm thấy trong danh mục</Text>
        ),
    },
    {
      title: 'ĐVT',
      dataIndex: 'unitName',
      width: 90,
      align: 'center',
      render: (val: string | null | undefined, record) =>
        val || record.unitCode ? (
          <Tag color="blue">{val || record.unitCode}</Tag>
        ) : (
          '--'
        ),
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      width: 100,
      align: 'right',
      render: (val: number) => <Text strong>{val}</Text>,
    },
    {
      title: 'Độ khớp',
      key: 'confidence',
      width: 115,
      align: 'center',
      render: (_, record) =>
        renderConfidenceTag(record.confidence, record.isMatched),
    },
  ];

  return (
    <Modal
      title={
        <Space>
          <RobotOutlined style={{ color: '#1677ff' }} />
          <span>✨ Nhập nhanh đơn hàng bằng AI (DeepSeek)</span>
        </Space>
      }
      open={open}
      onCancel={onCancel}
      width={820}
      destroyOnClose={false}
      footer={[
        <Button key="close" onClick={onCancel}>
          Đóng
        </Button>,
        <Button
          key="parse"
          type="default"
          icon={<ThunderboltOutlined />}
          loading={parsing}
          onClick={handleParse}
        >
          Phân tích bằng AI
        </Button>,
        <Button
          key="apply"
          type="primary"
          disabled={!result}
          onClick={handleApply}
        >
          Áp dụng vào đơn hàng
        </Button>,
      ]}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <div>
          <Space wrap style={{ marginBottom: 8 }}>
            <Text type="secondary">Dán tin nhắn Zalo/SMS/Email của khách hoặc thử nhanh:</Text>
            {SAMPLE_MESSAGES.map((sample) => (
              <Button
                key={sample.label}
                size="small"
                type="dashed"
                onClick={() => {
                  setRawText(sample.text);
                  setResult(null);
                }}
              >
                {sample.label}
              </Button>
            ))}
          </Space>
          <TextArea
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Ví dụ: Anh bên đại lý Minh Anh đặt 30 tấn xi măng PCB40 lấy tại kho Hải Phòng, giao ngày mai..."
          />
        </div>

        {result && (
          <>
            <Divider style={{ margin: '8px 0' }}>Kết quả AI bóc tách</Divider>

            {result.warnings.length > 0 && (
              <Alert
                type="warning"
                showIcon
                icon={<ExclamationCircleOutlined />}
                message="Có một số thông tin cần nhân viên rà soát lại"
                description={
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {result.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                }
              />
            )}

            {result.warnings.length === 0 && (
              <Alert
                type="success"
                showIcon
                icon={<CheckCircleOutlined />}
                message="Tất cả thông tin khách hàng, kho và mặt hàng đã khớp với Master Data."
              />
            )}

            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Khách hàng">
                <Space wrap>
                  {result.customerCode ? (
                    <Text strong>
                      {result.customerCode} - {result.customerName}
                    </Text>
                  ) : (
                    <Text type="danger">
                      {result.rawCustomerName || 'Chưa xác định'}
                    </Text>
                  )}
                  {result.rawCustomerName &&
                    renderConfidenceTag(
                      result.customerConfidence,
                      Boolean(result.customerCode),
                    )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Kho xuất hàng">
                <Space wrap>
                  {result.storageCode ? (
                    <Text strong>
                      {result.storageCode} - {result.storageName}
                    </Text>
                  ) : (
                    <Text type="secondary">
                      {result.rawStorageName || 'Chưa đề cập'}
                    </Text>
                  )}
                  {result.rawStorageName &&
                    renderConfidenceTag(
                      result.storageConfidence,
                      Boolean(result.storageCode),
                    )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Điểm dỡ hàng">
                <Space wrap>
                  {result.unloadPointCode ? (
                    <Text strong>
                      {result.unloadPointCode} - {result.unloadPointName}
                    </Text>
                  ) : (
                    <Text type="secondary">
                      {result.rawUnloadPointName || 'Chưa đề cập'}
                    </Text>
                  )}
                  {result.rawUnloadPointName &&
                    renderConfidenceTag(
                      result.unloadPointConfidence,
                      Boolean(result.unloadPointCode),
                    )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Phương tiện vận tải">
                <Space wrap>
                  {result.vehicleCode ? (
                    <Text strong>
                      {result.vehicleCode} - {result.vehicleName}
                    </Text>
                  ) : (
                    <Text type="secondary">
                      {result.rawVehicleName || 'Chưa đề cập'}
                    </Text>
                  )}
                  {result.rawVehicleName &&
                    renderConfidenceTag(
                      result.vehicleConfidence,
                      Boolean(result.vehicleCode),
                    )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày giao dự kiến">
                {result.deliveryDate || <Text type="secondary">Mặc định ngày mai</Text>}
              </Descriptions.Item>
              <Descriptions.Item label="Người nhận / SĐT">
                {result.representative || result.phone ? (
                  <Text>
                    {[result.representative, result.phone]
                      .filter(Boolean)
                      .join(' - ')}
                  </Text>
                ) : (
                  <Text type="secondary">--</Text>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú" span={2}>
                {result.note || <Text type="secondary">--</Text>}
              </Descriptions.Item>
            </Descriptions>

            <Table<ParsedOrderItemDto>
              rowKey={(_, idx) => `ai-item-${idx}`}
              columns={itemColumns}
              dataSource={result.items}
              pagination={false}
              size="small"
              locale={{ emptyText: 'AI không tìm thấy mặt hàng nào trong tin nhắn' }}
            />
          </>
        )}
      </Space>
    </Modal>
  );
}
