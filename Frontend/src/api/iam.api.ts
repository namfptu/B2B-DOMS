import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  AccountCreatePayload,
  AccountGroupCreatePayload,
  AccountGroupItem,
  AccountGroupSearchParams,
  AccountGroupUpdatePayload,
  AccountItem,
  AccountSearchParams,
  AccountTreeRightDetail,
  AccountUpdatePayload,
  RightCreateUpdatePayload,
  RightNode,
} from '@/types/iam.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const rightApi = {
  getRightTree: async (): Promise<RightNode> => {
    const { data } = await axiosInstance.get<ApiResponse<RightNode>>(
      '/Right/GetRightTree',
    );
    return handleApiResponse(data);
  },

  getRightOfUser: async (userName: string): Promise<string[]> => {
    const { data } = await axiosInstance.get<ApiResponse<string[]>>(
      '/Right/GetRightOfUser',
      { params: { userName } },
    );
    return handleApiResponse(data);
  },

  insert: async (payload: RightCreateUpdatePayload): Promise<RightNode> => {
    const { data } = await axiosInstance.post<ApiResponse<RightNode>>(
      '/Right/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm quyền thành công');
  },

  update: async (payload: RightCreateUpdatePayload): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Right/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật quyền thành công');
  },

  updateOrder: async (tree: RightNode): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Right/Update-Order',
      tree,
    );
    handleApiResponse(data, 'Cập nhật thứ tự cây quyền thành công');
  },

  delete: async (code: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/Right/Delete/${encodeURIComponent(code)}`,
    );
    handleApiResponse(data, 'Xóa quyền thành công');
  },
};

export const accountGroupApi = {
  search: async (
    params: AccountGroupSearchParams,
  ): Promise<PagedResponse<AccountGroupItem>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<AccountGroupItem>>
    >('/AccountGroup/Search', { params });
    return handleApiResponse(data);
  },

  getAll: async (): Promise<AccountGroupItem[]> => {
    const { data } = await axiosInstance.get<ApiResponse<AccountGroupItem[]>>(
      '/AccountGroup/GetAll',
    );
    return handleApiResponse(data);
  },

  getDetail: async (code: string): Promise<AccountGroupItem> => {
    const { data } = await axiosInstance.get<ApiResponse<AccountGroupItem>>(
      '/AccountGroup/GetDetail',
      { params: { code } },
    );
    return handleApiResponse(data);
  },

  insert: async (
    payload: AccountGroupCreatePayload,
  ): Promise<AccountGroupItem> => {
    const { data } = await axiosInstance.post<ApiResponse<AccountGroupItem>>(
      '/AccountGroup/Insert',
      payload,
    );
    return handleApiResponse(data, 'Thêm nhóm quyền thành công');
  },

  update: async (payload: AccountGroupUpdatePayload): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/AccountGroup/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật nhóm quyền thành công');
  },

  delete: async (id: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/AccountGroup/Delete/${id}`,
    );
    handleApiResponse(data, 'Xóa nhóm quyền thành công');
  },
};

export const accountApi = {
  search: async (
    params: AccountSearchParams,
  ): Promise<PagedResponse<AccountItem>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<AccountItem>>
    >('/Account/Search', { params });
    return handleApiResponse(data);
  },

  getDetail: async (userName: string): Promise<AccountTreeRightDetail> => {
    const { data } = await axiosInstance.get<
      ApiResponse<AccountTreeRightDetail>
    >('/Account/GetDetail', { params: { userName } });
    return handleApiResponse(data);
  },

  insert: async (payload: AccountCreatePayload): Promise<AccountItem> => {
    const { data } = await axiosInstance.post<ApiResponse<AccountItem>>(
      '/Account/Insert',
      payload,
    );
    return handleApiResponse(data, 'Tạo tài khoản thành công');
  },

  update: async (payload: AccountUpdatePayload): Promise<void> => {
    const { data } = await axiosInstance.put<ApiResponse<unknown>>(
      '/Account/Update',
      payload,
    );
    handleApiResponse(data, 'Cập nhật tài khoản thành công');
  },

  delete: async (userName: string): Promise<void> => {
    const { data } = await axiosInstance.delete<ApiResponse<unknown>>(
      `/Account/Delete/${encodeURIComponent(userName)}`,
    );
    handleApiResponse(data, 'Xóa tài khoản thành công');
  },
};
