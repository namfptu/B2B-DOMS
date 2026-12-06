import { Card, Result, Tag } from 'antd';

interface ComingSoonPageProps {
  title: string;
  moduleCode: string;
  description?: string;
}

export function ComingSoonPage({
  title,
  moduleCode,
  description = 'Chức năng đang được triển khai theo lộ trình tiếp theo.',
}: ComingSoonPageProps) {
  return (
    <Card>
      <Result
        status="info"
        title={title}
        subTitle={description}
        extra={<Tag color="blue">{moduleCode}</Tag>}
      />
    </Card>
  );
}

export default ComingSoonPage;
