export interface ProductListDto {
  id?: string;
  code: string;
  name: string;
  type: string;
  unit: string;
  productTypeName?: string | null;
  unitProductName?: string | null;
  imageUrl?: string | null;
  isActive?: boolean | null;
}

export interface ProductSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  type?: string;
  isActive?: boolean;
}

export interface ProductTypeDto {
  id?: string;
  code: string;
  name: string;
  isActive?: boolean | null;
}

export interface ProductTypeSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}

export interface UnitProductDto {
  id?: string;
  code: string;
  name: string;
  isActive?: boolean | null;
}

export interface UnitProductSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}
