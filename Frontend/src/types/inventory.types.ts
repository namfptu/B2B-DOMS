export interface InventoryDto {
  storageCode: string;
  storageName?: string | null;
  materialCode: string;
  materialName?: string | null;
  unitCode?: string | null;
  totalQuantity: number;
  holdQuantity: number;
  availableQuantity: number;
  minStockLevel?: number | null;
  isLowStock: boolean;
  rowVersion?: string | null;
  isActive?: boolean | null;
}

export interface InventorySearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  storageCode?: string;
  materialCode?: string;
  lowStockOnly?: boolean;
}

export interface InventorySummaryDto {
  totalItems: number;
  lowStockCount: number;
  totalQuantitySum: number;
  holdQuantitySum: number;
  availableQuantitySum: number;
}

export interface InventoryAdjustDto {
  storageCode: string;
  materialCode: string;
  totalQuantity: number;
  minStockLevel?: number | null;
  note?: string;
  rowVersion?: string | null;
}
