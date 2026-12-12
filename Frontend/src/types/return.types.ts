export interface PoReturnDetailDto {
  headerCode: string;
  materialCode: string;
  materialName?: string | null;
  numberItem?: number | null;
  unitCode?: string | null;
  deliveredQuantity?: number | null;
  returnQuantity: number;
  approvedReturnQuantity?: number | null;
  reasonNote?: string | null;
}

export interface PoReturnDto {
  code: string;
  originalOrderCode: string;
  customerCode?: string | null;
  customerName?: string | null;
  storageCode?: string | null;
  storageName?: string | null;
  returnDate?: string | null;
  returnReason?: string | null;
  note?: string | null;
  status?: string | null;
  approveBy?: string | null;
  approveDate?: string | null;
  rejectBy?: string | null;
  rejectDate?: string | null;
  rejectReason?: string | null;
  cancelBy?: string | null;
  cancelDate?: string | null;
  cancelReason?: string | null;
  rowVersion?: string | null;
  createBy?: string | null;
  createDate?: string | null;
  items: PoReturnDetailDto[];
}

export interface PoReturnCreateItemDto {
  materialCode: string;
  numberItem?: number | null;
  returnQuantity: number;
  reasonNote?: string | null;
}

export interface PoReturnCreateDto {
  originalOrderCode: string;
  returnDate?: string | null;
  returnReason: string;
  note?: string | null;
  items: PoReturnCreateItemDto[];
}

export interface PoReturnCancelDto {
  cancelReason: string;
  rowVersion?: string | null;
}

export interface PoReturnApproveItemDto {
  materialCode: string;
  approvedReturnQuantity: number;
}

export interface PoReturnApproveDto {
  code: string;
  note?: string | null;
  rowVersion?: string | null;
  items: PoReturnApproveItemDto[];
}

export interface PoReturnRejectDto {
  code: string;
  rejectReason: string;
  rowVersion?: string | null;
}

export interface PoReturnSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  status?: string;
  customerCode?: string;
  originalOrderCode?: string;
  fromDate?: string;
  toDate?: string;
}

export interface PoReturnableItemDto {
  materialCode: string;
  materialName?: string | null;
  numberItem?: number | null;
  unitCode?: string | null;
  realQuantity: number;
  alreadyReturnedQuantity: number;
  maxReturnableQuantity: number;
}

export const RETURN_STATUS_META: Record<
  string,
  { label: string; color: string }
> = {
  '1': { label: 'Chờ duyệt trả', color: 'gold' },
  '2': { label: 'Đã duyệt nhập kho', color: 'green' },
  '3': { label: 'Từ chối trả', color: 'red' },
  '4': { label: 'Đã hủy', color: 'default' },
};

export const RETURN_REASON_OPTIONS = [
  { value: 'defective', label: 'Hàng lỗi / hư hỏng' },
  { value: 'wrong_item', label: 'Sai quy cách / nhầm hàng' },
  { value: 'over_delivery', label: 'Giao thừa số lượng' },
  { value: 'other', label: 'Lý do khác' },
];

export const RETURN_REASON_LABELS: Record<string, string> = {
  defective: 'Hàng lỗi / hư hỏng',
  wrong_item: 'Sai quy cách / nhầm hàng',
  over_delivery: 'Giao thừa số lượng',
  other: 'Lý do khác',
};
