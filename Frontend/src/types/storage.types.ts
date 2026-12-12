export interface StorageDto {
  id?: string;
  code: string;
  name: string;
  isActive?: boolean | null;
}

export interface StorageSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}

export interface StoreDto {
  id?: string;
  code: string;
  text: string;
  orgCode?: string;
  dischardPoint?: string;
  email?: string;
  phone?: string;
  description?: string;
  isActive?: boolean | null;
}

export interface StoreSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}

export interface UnLoadPointDto {
  id?: string;
  customerId: string;
  code: string;
  name: string;
  customerName?: string | null;
  isActive?: boolean | null;
}

export interface UnLoadPointSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  customerId?: string;
  isActive?: boolean;
}
