import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  PoReturnableItemDto,
  PoReturnApproveDto,
  PoReturnCancelDto,
  PoReturnCreateDto,
  PoReturnDto,
  PoReturnRejectDto,
  PoReturnSearchParams,
} from '@/types/return.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const returnApi = {
  search: async (
    params: PoReturnSearchParams,
  ): Promise<PagedResponse<PoReturnDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<PoReturnDto>>
    >('/Return/Search', { params });
    return handleApiResponse(data);
  },

  getByCode: async (code: string): Promise<PoReturnDto> => {
    const { data } = await axiosInstance.get<ApiResponse<PoReturnDto>>(
      `/Return/GetByCode/${encodeURIComponent(code)}`,
    );
    return handleApiResponse(data);
  },

  create: async (payload: PoReturnCreateDto): Promise<PoReturnDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoReturnDto>>(
      '/Return/Create',
      payload,
    );
    return handleApiResponse(data, 'Tạo phiếu trả hàng thành công');
  },

  cancel: async (
    code: string,
    payload: PoReturnCancelDto,
  ): Promise<PoReturnDto> => {
    const { data } = await axiosInstance.put<ApiResponse<PoReturnDto>>(
      `/Return/Cancel/${encodeURIComponent(code)}`,
      payload,
    );
    return handleApiResponse(data, 'Hủy phiếu trả hàng thành công');
  },

  approve: async (payload: PoReturnApproveDto): Promise<PoReturnDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoReturnDto>>(
      '/Return/Approve',
      payload,
    );
    return handleApiResponse(data, 'Duyệt nhập kho trả hàng thành công');
  },

  reject: async (payload: PoReturnRejectDto): Promise<PoReturnDto> => {
    const { data } = await axiosInstance.post<ApiResponse<PoReturnDto>>(
      '/Return/Reject',
      payload,
    );
    return handleApiResponse(data, 'Từ chối phiếu trả hàng thành công');
  },

  getReturnableItems: async (
    orderCode: string,
  ): Promise<PoReturnableItemDto[]> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PoReturnableItemDto[]>
    >(`/Return/GetReturnableItems/${encodeURIComponent(orderCode)}`);
    return handleApiResponse(data);
  },
};
