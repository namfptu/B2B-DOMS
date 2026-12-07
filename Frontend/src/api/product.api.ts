import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  ProductListDto,
  ProductSearchParams,
  ProductTypeDto,
  ProductTypeSearchParams,
  UnitProductDto,
  UnitProductSearchParams,
} from '@/types/product.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const productApi = {
  search: async (
    params: ProductSearchParams,
  ): Promise<PagedResponse<ProductListDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<ProductListDto>>
    >('/ProductList/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: { isActive?: boolean }): Promise<ProductListDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<ProductListDto[]>>(
      '/ProductList/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  getActive: async (): Promise<ProductListDto[]> => {
    return productApi.getAll({ isActive: true });
  },

  create: async (payload: ProductListDto): Promise<void> => {
    const { data } = await axiosInstance.post<ApiResponse<unknown>>(
      '/ProductList/Insert',
      payload,
    );
    handleApiResponse(data, 'Thêm sản phẩm thành công');
  },

  update: async (payload: ProductListDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/ProductList/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật sản phẩm thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/ProductList/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa sản phẩm thành công');
  },
};

export const productTypeApi = {
  search: async (
    params: ProductTypeSearchParams,
  ): Promise<PagedResponse<ProductTypeDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<ProductTypeDto>>
    >('/ProductType/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: { isActive?: boolean }): Promise<ProductTypeDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<ProductTypeDto[]>>(
      '/ProductType/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  create: async (payload: ProductTypeDto): Promise<ProductTypeDto> => {
    const { data } = await axiosInstance.post<ApiResponse<ProductTypeDto>>(
      '/ProductType/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm nhóm sản phẩm thành công');
  },

  update: async (payload: ProductTypeDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/ProductType/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật nhóm sản phẩm thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/ProductType/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa nhóm sản phẩm thành công');
  },
};

export const unitProductApi = {
  search: async (
    params: UnitProductSearchParams,
  ): Promise<PagedResponse<UnitProductDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<UnitProductDto>>
    >('/UnitProduct/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (params?: { isActive?: boolean }): Promise<UnitProductDto[]> => {
    const { data } = await axiosInstance.get<ApiResponse<UnitProductDto[]>>(
      '/UnitProduct/GetAll',
      { params },
    );
    return handleApiResponse(data);
  },

  create: async (payload: UnitProductDto): Promise<void> => {
    const { data } = await axiosInstance.post<ApiResponse<unknown>>(
      '/UnitProduct/Insert',
      payload,
    );
    handleApiResponse(data, 'Thêm đơn vị tính thành công');
  },

  update: async (payload: UnitProductDto): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/UnitProduct/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật đơn vị tính thành công');
  },

  remove: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/UnitProduct/Delete/${encodeURIComponent(id)}`,
    );
    handleApiResponse(data, 'Xóa đơn vị tính thành công');
  },
};
