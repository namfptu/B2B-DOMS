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
  deliveryDate?: string | null;
  note?: string | null;
  items: ParsedOrderItemDto[];
  warnings: string[];
  unmatchedItems: string[];
}
