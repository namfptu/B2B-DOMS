import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  PoHhkApproveDto,
  PoHhkCancelDto,
  PoHhkConfirmDeliveryDto,
  PoHhkCreateDto,
  PoHhkDetailDto,
  PoHhkDto,
  PoHhkHistoryDto,
  PoHhkRejectDto,
  PoHhkUpdateDto,
  PoSearchParams,
} from '@/types/order.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const orderApi = {
  search: async (params: PoSearchParams): Promise<PagedResponse<PoHhkDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<PoHhkDto>>
    >('/Po/Search', { params });
    return handleApiResponse(data);
  },

  getByCode: async (code: string): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.get<ApiResponse<PoHhkDto>>(
      `/Po/GetByCode/${encodeURIComponent(code)}`,
    );
    return handleApiResponse(data);
  },

  getDetails: async (headerCode: string): Promise<PoHhkDetailDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<PoHhkDetailDto[]>>(
      `/Po/GetDetails/${encodeURIComponent(headerCode)}`,
    );
    return handleApiResponse(data);
  },

  getHistory: async (headerCode: string): Promise<PoHhkHistoryDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<PoHhkHistoryDto[]>>(
      `/Po/GetHistory/${encodeURIComponent(headerCode)}`,
    );
    return handleApiResponse(data);
  },

  create: async (payload: PoHhkCreateDto): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoHhkDto>>(
      '/Po/Create',
      payload,
    );
    return handleApiResponse(data, 'Tạo đơn hàng thành công');
  },

  update: async (payload: PoHhkUpdateDto): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.put<ApiResponse<PoHhkDto>>(
      '/Po/Update',
      payload,
    );
    return handleApiResponse(data, 'Cập nhật đơn hàng thành công');
  },

  cancel: async (code: string, payload: PoHhkCancelDto): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.put<ApiResponse<PoHhkDto>>(
      `/Po/Cancel/${encodeURIComponent(code)}`,
      payload,
    );
    return handleApiResponse(data, 'Hủy đơn hàng thành công');
  },

  approve: async (payload: PoHhkApproveDto): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoHhkDto>>(
      '/Po/Approve',
      payload,
    );
    return handleApiResponse(data, 'Phê duyệt đơn hàng thành công');
  },

  reject: async (payload: PoHhkRejectDto): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoHhkDto>>(
      '/Po/Reject',
      payload,
    );
    return handleApiResponse(data, 'Từ chối đơn hàng thành công');
  },

  confirmDelivery: async (
    payload: PoHhkConfirmDeliveryDto,
  ): Promise<PoHhkDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoHhkDto>>(
      '/Po/ConfirmDelivery',
      payload,
    );
    return handleApiResponse(data, 'Xác nhận thực xuất cân trạm thành công');
  },
};
