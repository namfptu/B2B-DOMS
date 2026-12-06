import { message, notification } from 'antd';
import type { ApiResponse } from '@/types/api.types';

export const handleApiResponse = <T>(
  response: ApiResponse<T>,
  successMessage?: string,
): T => {
  if (response.status === true) {
    if (successMessage) {
      message.success(successMessage);
    }
    return response.data;
  }

  const { code, message: msg, messageDetail } = response.messageObject ?? {};
  const errorMessage =
    msg && msg !== code
      ? msg
      : messageDetail || msg || 'Có lỗi xảy ra, vui lòng thử lại';

  notification.error({
    title: 'Lỗi nghiệp vụ',
    description: errorMessage,
    placement: 'topRight',
  });

  throw new Error(errorMessage);
};
