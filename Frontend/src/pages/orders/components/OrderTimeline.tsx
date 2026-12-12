import {
  CarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  FileAddOutlined,
  FlagOutlined,
  StopOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Card, Divider, Space, Steps, Tag, Timeline, Typography } from 'antd';
import type { StepsProps } from 'antd';
import dayjs from 'dayjs';
import {
  ORDER_STATUS_META,
  type PoHhkDto,
  type PoHhkHistoryDto,
} from '@/types/order.types';

const { Text } = Typography;

interface OrderTimelineProps {
  order: PoHhkDto;
  history: PoHhkHistoryDto[];
}

function formatDateTime(value?: string | null): string {
  return value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '--';
}

export function OrderTimeline({ order, history }: OrderTimelineProps) {
  const status = order.status ?? '1';

  const buildLifecycleSteps = (): {
    current: number;
    items: NonNullable<StepsProps['items']>;
  } => {
    const step1Desc = (
      <Space direction="vertical" size={0}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {formatDateTime(order.createDate || order.orderDate)}
        </Text>
        {order.createBy && (
          <Text type="secondary" style={{ fontSize: 12 }}>
            Bởi: {order.createBy}
          </Text>
        )}
      </Space>
    );

    if (status === '5') {
      return {
        current: 1,
        items: [
          {
            title: 'Khởi tạo',
            icon: <FileAddOutlined />,
            status: 'finish',
            description: step1Desc,
          },
          {
            title: 'Bị từ chối',
            icon: <CloseCircleOutlined />,
            status: 'error',
            description: (
              <Space direction="vertical" size={0}>
                <Text type="danger" style={{ fontSize: 12 }}>
                  {formatDateTime(order.rejectDate)}
                </Text>
                {order.rejectBy && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Bởi: {order.rejectBy}
                  </Text>
                )}
              </Space>
            ),
          },
          {
            title: 'Cân xuất kho',
            icon: <CarOutlined />,
            status: 'wait',
          },
          {
            title: 'Hoàn thành',
            icon: <FlagOutlined />,
            status: 'wait',
          },
        ],
      };
    }

    if (status === '4') {
      const wasApproved = Boolean(order.approveDate || order.approveBy);
      return {
        current: wasApproved ? 2 : 1,
        items: [
          {
            title: 'Khởi tạo',
            icon: <FileAddOutlined />,
            status: 'finish',
            description: step1Desc,
          },
          ...(wasApproved
            ? [
                {
                  title: 'Đã duyệt',
                  icon: <CheckCircleOutlined />,
                  status: 'finish' as const,
                  description: (
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {formatDateTime(order.approveDate)}
                    </Text>
                  ),
                },
              ]
            : []),
          {
            title: 'Đã hủy',
            icon: <StopOutlined />,
            status: 'error',
            description: (
              <Space direction="vertical" size={0}>
                <Text type="danger" style={{ fontSize: 12 }}>
                  {formatDateTime(order.cancelDate)}
                </Text>
                {order.cancelBy && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Bởi: {order.cancelBy}
                  </Text>
                )}
              </Space>
            ),
          },
        ],
      };
    }

    const isApproved = status === '3' || status === '7';
    const isCompleted = status === '7';
    const current = isCompleted ? 3 : isApproved ? 2 : 1;

    return {
      current,
      items: [
        {
          title: 'Khởi tạo',
          icon: <FileAddOutlined />,
          status: 'finish',
          description: step1Desc,
        },
        {
          title: isApproved ? 'Đã duyệt' : 'Chờ phê duyệt',
          icon: <CheckCircleOutlined />,
          status: isApproved ? 'finish' : 'process',
          description: isApproved ? (
            <Space direction="vertical" size={0}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {formatDateTime(order.approveDate)}
              </Text>
              {order.approveBy && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Bởi: {order.approveBy}
                </Text>
              )}
            </Space>
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Đang chờ quản lý duyệt
            </Text>
          ),
        },
        {
          title: 'Cân xuất kho',
          icon: <CarOutlined />,
          status: isCompleted ? 'finish' : isApproved ? 'process' : 'wait',
          description: isCompleted ? (
            <Space direction="vertical" size={0}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {formatDateTime(order.receiptDate)}
              </Text>
              {order.deliveryBy && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Bởi: {order.deliveryBy}
                </Text>
              )}
            </Space>
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {isApproved ? 'Chờ xe vào trạm cân' : '--'}
            </Text>
          ),
        },
        {
          title: 'Hoàn thành',
          icon: <FlagOutlined />,
          status: isCompleted ? 'finish' : 'wait',
          description: isCompleted ? (
            <Text type="success" style={{ fontSize: 12 }}>
              Đã hoàn tất giao nhận
            </Text>
          ) : undefined,
        },
      ],
    };
  };

  const lifecycle = buildLifecycleSteps();

  return (
    <Card title="Tiến trình xử lý & Lịch sử trạng thái (Order Timeline)">
      <Steps
        size="small"
        current={lifecycle.current}
        items={lifecycle.items}
      />

      <Divider style={{ margin: '20px 0 16px' }} />

      {history.length > 0 ? (
        <Timeline
          items={history.map((h) => {
            const meta = ORDER_STATUS_META[h.status];
            const dotColor =
              meta?.color === 'red'
                ? 'red'
                : meta?.color === 'green' || meta?.color === 'cyan'
                  ? 'green'
                  : meta?.color === 'default'
                    ? 'gray'
                    : 'blue';

            return {
              color: dotColor,
              children: (
                <Space direction="vertical" size={2}>
                  <Space size={8} wrap>
                    <Tag color={meta?.color ?? 'default'}>
                      {meta?.label ?? h.status}
                    </Tag>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {h.statusDate
                        ? dayjs(h.statusDate).format('DD/MM/YYYY HH:mm:ss')
                        : '--'}
                    </Text>
                    {h.createBy && (
                      <Tag icon={<UserOutlined />} style={{ marginInlineEnd: 0 }}>
                        {h.createBy}
                      </Tag>
                    )}
                  </Space>
                  {h.notes && (
                    <Text style={{ whiteSpace: 'pre-wrap' }}>{h.notes}</Text>
                  )}
                </Space>
              ),
            };
          })}
        />
      ) : (
        <Text type="secondary">Chưa có dữ liệu lịch sử trạng thái.</Text>
      )}
    </Card>
  );
}

export default OrderTimeline;
