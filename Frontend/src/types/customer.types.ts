export interface CustomerDto {
  id?: string;
  customerCode: string;
  fullName: string;
  shortName?: string | null;
  address?: string | null;
  vatNumber?: string | null;
  email?: string | null;
  phone?: string | null;
  isSendOnlyReject?: boolean | null;
  creditLimit: number;
  currentDebt: number;
  isActive?: boolean | null;
}

export interface CustomerSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}
