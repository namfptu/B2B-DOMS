export interface LoginRequest {
  userName: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ChangePasswordRequest {
  userName: string;
  oldPassword: string;
  newPassword: string;
}

export interface AccountRightLogin {
  rightId?: string | null;
  rightName?: string | null;
  [key: string]: unknown;
}

export interface AccountGroup {
  id?: string | null;
  name?: string | null;
  role?: string | null;
  [key: string]: unknown;
}

export interface AccountInfo {
  userName?: string | null;
  fullName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  userId?: string | null;
  address?: string | null;
  accountType?: string | null;
  organizeCode?: string | null;
  urlImage?: string | null;
  faceId?: string | null;
  accountGroups?: AccountGroup[];
  accountRights?: AccountRightLogin[];
}

export interface JwtTokenResponse {
  accessToken: string;
  expireDate: string;
  refreshToken: string;
  expireDateRefreshToken: string;
  accountInfo: AccountInfo;
}
