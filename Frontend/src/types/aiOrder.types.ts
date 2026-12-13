export interface ParseOrderTextRequestDto {
  rawText: string;
}

export interface ParsedOrderItemDto {
  materialCode?: string | null;
  materialName?: string | null;
  rawProductName: string;
  unitCode?: string | null;
  unitName?: string | null;
  quantity: number;
  confidence: number;
  isMatched: boolean;
}

export interface ParsedOrderResultDto {
  customerCode?: string | null;
  customerName?: string | null;
  rawCustomerName?: string | null;
  customerConfidence: number;
  storageCode?: string | null;
  storageName?: string | null;
  rawStorageName?: string | null;
  storageConfidence: number;
  unloadPointCode?: string | null;
  unloadPointName?: string | null;
  rawUnloadPointName?: string | null;
  unloadPointConfidence: number;
  vehicleCode?: string | null;
  vehicleName?: string | null;
  rawVehicleName?: string | null;
  vehicleConfidence: number;
  deliveryDate?: string | null;
  representative?: string | null;
  phone?: string | null;
  note?: string | null;
  items: ParsedOrderItemDto[];
  warnings: string[];
  unmatchedItems: string[];
}
