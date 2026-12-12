export interface PoHhkDetailItemDto {
  materialCode: string;
  numberItem?: number | null;
  quantity: number;
  approveQuantity?: number | null;
  realQuantity?: number | null;
  unitCode: string;
  unitPrice?: number | null;
}

export interface PoHhkCreateDto {
  code?: string | null;
  customerCode: string;
  customerName?: string | null;
  orderDate?: string | null;
  deliveryDate: string;
  receiptDate?: string | null;
  transportType?: string | null;
  vehicleCode?: string | null;
  vehicleInfo?: string | null;
  vehicleUnit?: string | null;
  storageCode?: string | null;
  storageName?: string | null;
  representative?: string | null;
  email?: string | null;
  phone?: string | null;
  note?: string | null;
  items: PoHhkDetailItemDto[];
}

export interface PoHhkUpdateDto extends PoHhkCreateDto {
  code: string;
  rowVersion?: string | null;
}

export interface PoHhkCancelDto {
  cancelReason: string;
  rowVersion?: string | null;
}

export interface PoHhkApproveItemDto {
  materialCode: string;
  numberItem?: number | null;
  approveQuantity: number;
}

export interface PoHhkApproveDto {
  code: string;
  note?: string | null;
  rowVersion?: string | null;
  items: PoHhkApproveItemDto[];
}

export interface PoHhkRejectDto {
  code: string;
  rejectReason: string;
  rowVersion?: string | null;
}

export interface PoHhkDeliveryItemDto {
  materialCode: string;
  numberItem?: number | null;
  realQuantity: number;
}

export interface PoHhkConfirmDeliveryDto {
  code: string;
  note?: string | null;
  rowVersion?: string | null;
  items: PoHhkDeliveryItemDto[];
}

export interface PoHhkDto {
  code: string;
  customerCode?: string | null;
  customerName?: string | null;
  orderDate?: string | null;
  deliveryDate?: string | null;
  receiptDate?: string | null;
  transportType?: string | null;
  vehicleCode?: string | null;
  vehicleInfo?: string | null;
  vehicleUnit?: string | null;
  storageCode?: string | null;
  storageName?: string | null;
  representative?: string | null;
  email?: string | null;
  phone?: string | null;
  note?: string | null;
  status?: string | null;
  cancelReason?: string | null;
  cancelBy?: string | null;
  cancelDate?: string | null;
  rejectReason?: string | null;
  approveBy?: string | null;
  approveDate?: string | null;
  rejectBy?: string | null;
  rejectDate?: string | null;
  deliveryBy?: string | null;
  deliveryNote?: string | null;
  rowVersion?: string | null;
  isOverCreditLimit?: boolean;
  creditWarningMessage?: string | null;
  items?: PoHhkDetailItemDto[];
  createDate?: string | null;
  createBy?: string | null;
}

export interface PoHhkDetailDto {
  pkid?: string;
  headerCode: string;
  materialCode: string;
  numberItem?: number | null;
  quantity?: number | null;
  approveQuantity?: number | null;
  realQuantity?: number | null;
  unitCode: string;
}

export interface PoHhkHistoryDto {
  pkid: string;
  headerCode: string;
  status: string;
  notes?: string | null;
  statusDate?: string | null;
  createBy?: string | null;
}

export interface PoSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  status?: string;
  customerCode?: string;
  fromDate?: string;
  toDate?: string;
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; color: string }
> = {
  '1': { label: 'Khởi tạo', color: 'blue' },
  '2': { label: 'Chờ duyệt tài chính', color: 'gold' },
  '3': { label: 'Đã xác nhận', color: 'cyan' },
  '4': { label: 'Đã hủy', color: 'default' },
  '5': { label: 'Bị từ chối', color: 'red' },
  '7': { label: 'Hoàn thành', color: 'green' },
};
