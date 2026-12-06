// Khớp 1:1 với MessageObject, TransferObject<T> và PagedResponseDto trong DMS.COMMON (System.Text.Json camelCase)
export interface MessageObject {
  code: string;
  language?: string | null;
  message: string;
  messageDetail: string;
  messageType: 'S' | 'W' | 'E' | '';
  logId: string;
}

export interface ApiResponse<T = unknown> {
  status: boolean;
  data: T;
  messageObject: MessageObject;
}

export interface PagedResponse<T = unknown> {
  currentPage: number;
  pageSize: number;
  totalPage: number;
  totalRecord: number;
  data: T[];
}
