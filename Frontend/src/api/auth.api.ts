import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse } from '@/types/api.types';
import type {
  ChangePasswordRequest,
  JwtTokenResponse,
  LoginRequest,
  RefreshTokenRequest,
} from '@/types/auth.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const authApi = {
  login: async (payload: LoginRequest): Promise<JwtTokenResponse> => {
    const { data } = await axiosInstance.post<ApiResponse<JwtTokenResponse>>(
      '/Auth/Login',
      payload,
    );
    return handleApiResponse(data);
  },

  refreshToken: async (
    payload: RefreshTokenRequest,
  ): Promise<JwtTokenResponse> => {
    const { data } = await axiosInstance.post<ApiResponse<JwtTokenResponse>>(
      '/Auth/RefreshToken',
      payload,
    );
    return handleApiResponse(data);
  },

  changePassword: async (payload: ChangePasswordRequest): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Auth/ChangePassword',
      payload,
    );
    handleApiResponse(data, 'Đổi mật khẩu thành công');
  },
};
