export interface TransportVehicleDto {
  id?: string;
  code: string;
  name: string;
  type: string;
  capacity?: string | null;
  driver?: string | null;
  maxPayload: number;
  driverName?: string | null;
  driverPhone?: string | null;
  driverIdCard?: string | null;
  transportTypeName?: string | null;
  isActive?: boolean | null;
}

export interface TransportVehicleSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}

export interface TransportTypeDto {
  id?: string;
  code: string;
  name: string;
  isActive?: boolean | null;
}

export interface TransportTypeSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}

export interface TransportUnitDto {
  id?: string;
  code: string;
  name: string;
  isActive?: boolean | null;
}

export interface TransportUnitSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  isActive?: boolean;
}
