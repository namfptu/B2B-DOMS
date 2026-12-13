import axiosInstance from '@/api/axiosInstance';
import type { ApiResponse } from '@/types/api.types';
import type {
  ParseOrderTextRequestDto,
  ParsedOrderResultDto,
} from '@/types/aiOrder.types';
import { handleApiResponse } from '@/utils/apiHandler';

export const aiOrderApi = {
  parseText: async (
    payload: ParseOrderTextRequestDto,
  ): Promise<ParsedOrderResultDto> => {
    const { data } = await axiosInstance.post<
      ApiResponse<ParsedOrderResultDto>
    >('/AiOrder/ParseText', payload);
    return handleApiResponse(data);
  },
};
