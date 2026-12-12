import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse, PagedResponse } from '@/types/api.types';
import type {
  InventoryAdjustDto,
  InventoryDto,
  InventorySearchParams,
  InventorySummaryDto,
} from '@/types/inventory.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const inventoryApi = {
  search: async (
    params: InventorySearchParams,
  ): Promise<PagedResponse<InventoryDto>> => {
    const { data } = await axiosInstance.get<
      ApiResponse<PagedResponse<InventoryDto>>
    >('/Inventory/Search', { params });
    return handleApiResponse(data);
  },

  getSummary: async (): Promise<InventorySummaryDto> => {
    const { data } = await axiosInstance.get<ApiResponse<InventorySummaryDto>>(
      '/Inventory/Summary',
    );
    return handleApiResponse(data);
  },

  adjust: async (payload: InventoryAdjustDto): Promise<InventoryDto> => {
    const { data } = await axiosInstance.post<ApiResponse<InventoryDto>>(
      '/Inventory/Adjust',
      payload,
    );
    return handleApiResponse(data, 'Cập nhật tồn kho thành công');
  },
};
