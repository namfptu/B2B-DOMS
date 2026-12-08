import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  TransportTypeDto,
  TransportTypeSearchParams,
  TransportUnitDto,
  TransportUnitSearchParams,
  TransportVehicleDto,
  TransportVehicleSearchParams,
} from '@/types/vehicle.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const transportVehicleApi = {
  search: async (
    params: TransportVehicleSearchParams,
  ): Promise<PagedResponse<TransportVehicleDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<TransportVehicleDto>>
    >('/TransportVehicle/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: {
    isActive?: boolean;
  }): Promise<TransportVehicleDto[]> => {
    const { data } = await axiosInstance.get<
      ApiResponse<TransportVehicleDto[]>
    >('/TransportVehicle/GetAll', { params });
    return handleApiResponse(data);
  },

  getActive: async (): Promise<TransportVehicleDto[]> => {
    return transportVehicleApi.getAll({ isActive: true });
  },

  create: async (payload: TransportVehicleDto): Promise<TransportVehicleDto> => {
    const { data } = await axiosInstance.post<ApiResponse<TransportVehicleDto>>(
      '/TransportVehicle/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm phương tiện vận tải thành công');
  },

  update: async (payload: TransportVehicleDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/TransportVehicle/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật phương tiện vận tải thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/TransportVehicle/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa phương tiện vận tải thành công');
  },
};

export const transportTypeApi = {
  search: async (
    params: TransportTypeSearchParams,
  ): Promise<PagedResponse<TransportTypeDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<TransportTypeDto>>
    >('/TransportType/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: {
    isActive?: boolean;
  }): Promise<TransportTypeDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<TransportTypeDto[]>>(
      '/TransportType/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  getActive: async (): Promise<TransportTypeDto[]> => {
    return transportTypeApi.getAll({ isActive: true });
  },

  create: async (payload: TransportTypeDto): Promise<TransportTypeDto> => {
    const { data } = await axiosInstance.post<ApiResponse<TransportTypeDto>>(
      '/TransportType/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm loại phương tiện thành công');
  },

  update: async (payload: TransportTypeDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/TransportType/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật loại phương tiện thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/TransportType/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa loại phương tiện thành công');
  },
};

export const transportUnitApi = {
  search: async (
    params: TransportUnitSearchParams,
  ): Promise<PagedResponse<TransportUnitDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<TransportUnitDto>>
    >('/TransportUnit/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: {
    isActive?: boolean;
  }): Promise<TransportUnitDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<TransportUnitDto[]>>(
      '/TransportUnit/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  getActive: async (): Promise<TransportUnitDto[]> => {
    return transportUnitApi.getAll({ isActive: true });
  },

  create: async (payload: TransportUnitDto): Promise<TransportUnitDto> => {
    const { data } = await axiosInstance.post<ApiResponse<TransportUnitDto>>(
      '/TransportUnit/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm đơn vị vận tải thành công');
  },

  update: async (payload: TransportUnitDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/TransportUnit/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật đơn vị vận tải thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/TransportUnit/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa đơn vị vận tải thành công');
  },
};
