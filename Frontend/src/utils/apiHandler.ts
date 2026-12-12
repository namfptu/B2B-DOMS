import axios from 'axios';
import { message, notification } from 'antd';
import type { ApiResponse } from '@/types/api.types';

export const isConcurrencyError = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 409;

const DEFAULT_ERROR_MESSAGES: Record<string, string> = {
  '0001': 'Có lỗi hệ thống xảy ra, vui lòng thử lại.',
  '0101': 'Thêm mới dữ liệu thất bại.',
  '0104': 'Mật khẩu cũ không đúng hoặc cập nhật thất bại.',
  '1000': 'Đăng nhập thất bại, vui lòng thử lại.',
  '1001': 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.',
  '1002': 'Tên đăng nhập hoặc mật khẩu không đúng.',
  '1003': 'Tài khoản của bạn đã bị khóa.',
  '1004': 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  '1005': 'Refresh token không hợp lệ hoặc đã hết hạn.',
  '2000': 'Không thể tải dữ liệu, vui lòng thử lại.',
  '403': 'Bạn không có quyền thực hiện thao tác này.',
};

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
  const mappedMessage =
    (code && DEFAULT_ERROR_MESSAGES[code]) ||
    (messageDetail && DEFAULT_ERROR_MESSAGES[messageDetail]);

  const errorMessage =
    (msg && msg !== code && msg) ||
    mappedMessage ||
    (messageDetail && messageDetail !== code && messageDetail) ||
    'Có lỗi xảy ra, vui lòng thử lại';

  notification.error({
    title: 'Lỗi nghiệp vụ',
    description: errorMessage,
    placement: 'topRight',
  });

  throw new Error(errorMessage);
};
