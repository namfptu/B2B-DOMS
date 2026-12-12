import axios from 'axios';
import { notification } from 'antd';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5057/api',
  timeout: 30000,
});

// Tự động thêm JWT vào mọi request
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Tự động xử lý 401 -> xóa token và điều hướng về /login; 409 -> cảnh báo xung đột dữ liệu
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    } else if (status === 409) {
      const conflictMsg =
        error.response?.data?.messageObject?.message ||
        'Đơn hàng vừa được người khác cập nhật, vui lòng tải lại dữ liệu mới nhất.';
      notification.warning({
        title: 'Xung đột dữ liệu (409)',
        description: conflictMsg,
        placement: 'topRight',
        duration: 6,
      });
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
