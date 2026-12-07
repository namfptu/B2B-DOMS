import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  StorageDto,
  StorageSearchParams,
  StoreDto,
  StoreSearchParams,
  UnLoadPointDto,
  UnLoadPointSearchParams,
} from '@/types/storage.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const storageApi = {
  search: async (
    params: StorageSearchParams,
  ): Promise<PagedResponse<StorageDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<StorageDto>>
    >('/Storage/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: { isActive?: boolean }): Promise<StorageDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<StorageDto[]>>(
      '/Storage/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  getActive: async (): Promise<StorageDto[]> => {
    return storageApi.getAll({ isActive: true });
  },

  create: async (payload: StorageDto): Promise<void> => {
    const { data } = await axiosInstance.post<ApiResponse<unknown>>(
      '/Storage/Insert',
      payload,
    );
    handleApiResponse(data, 'Thêm kho xuất hàng thành công');
  },

  update: async (payload: StorageDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Storage/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật kho xuất hàng thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/Storage/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa kho xuất hàng thành công');
  },
};

export const storeApi = {
  search: async (
    params: StoreSearchParams,
  ): Promise<PagedResponse<StoreDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<StoreDto>>
    >('/Store/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: { isActive?: boolean }): Promise<StoreDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<StoreDto[]>>(
      '/Store/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  getActive: async (): Promise<StoreDto[]> => {
    return storeApi.getAll({ isActive: true });
  },

  create: async (payload: StoreDto): Promise<StoreDto> => {
    const { data } = await axiosInstance.post<ApiResponse<StoreDto>>(
      '/Store/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm cửa hàng thành công');
  },

  update: async (payload: StoreDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Store/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật cửa hàng thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/Store/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa cửa hàng thành công');
  },
};

export const unLoadPointApi = {
  search: async (
    params: UnLoadPointSearchParams,
  ): Promise<PagedResponse<UnLoadPointDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<UnLoadPointDto>>
    >('/UnLoadPoint/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: {
    isActive?: boolean;
    customerId?: string;
  }): Promise<UnLoadPointDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<UnLoadPointDto[]>>(
      '/UnLoadPoint/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  getActive: async (customerId?: string): Promise<UnLoadPointDto[]> => {
    return unLoadPointApi.getAll({ isActive: true, customerId });
  },

  create: async (payload: UnLoadPointDto): Promise<void> => {
    const { data } = await axiosInstance.post<ApiResponse<unknown>>(
      '/UnLoadPoint/Insert',
      payload,
    );
    handleApiResponse(data, 'Thêm điểm dỡ hàng thành công');
  },

  update: async (payload: UnLoadPointDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/UnLoadPoint/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật điểm dỡ hàng thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/UnLoadPoint/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa điểm dỡ hàng thành công');
  },
};
