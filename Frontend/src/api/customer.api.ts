import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type { CustomerDto, CustomerSearchParams } from '@/types/customer.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const customerApi = {
  search: async (
    params: CustomerSearchParams,
  ): Promise<PagedResponse<CustomerDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<CustomerDto>>
    >('/Customer/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: { isActive?: boolean }): Promise<CustomerDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<CustomerDto[]>>(
      '/Customer/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  create: async (payload: CustomerDto): Promise<CustomerDto> => {
    const { data } = await axiosInstance.post<ApiResponse<CustomerDto>>(
      '/Customer/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm khách hàng thành công');
  },

  update: async (payload: CustomerDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Customer/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật khách hàng thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/Customer/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa khách hàng thành công');
  },
};
