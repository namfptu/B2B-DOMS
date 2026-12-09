export interface RightNode {
  id: string;
  name: string;
  pId?: string | null;
  orderNumber?: number | null;
  isChecked: boolean;
  isActive?: boolean | null;
  title?: string | null;
  key?: string | null;
  expanded?: boolean | null;
  isLeaf?: boolean | null;
  children?: RightNode[] | null;
}

export interface RightCreateUpdatePayload {
  id: string;
  name: string;
  pId?: string | null;
  orderNumber?: number | null;
  isActive?: boolean;
}

export interface AccountGroupMember {
  userName: string;
}

export interface AccountGroupRightItem {
  id?: string;
  groupId?: string;
  rightId: string;
}

export interface AccountGroupItem {
  id: string;
  name: string;
  notes?: string | null;
  isActive?: boolean | null;
  totalAccount?: number;
  treeRight?: RightNode | null;
  listAccountGroupRight?: AccountGroupRightItem[] | null;
  account_AccountGroups?: AccountGroupMember[] | null;
}

export interface AccountGroupCreatePayload {
  name: string;
  notes?: string;
  isActive?: boolean;
}

export interface AccountGroupUpdatePayload {
  id: string;
  name: string;
  notes?: string | null;
  isActive?: boolean;
  listAccountGroupRight: { rightId: string }[];
  account_AccountGroups: { userName: string }[];
}

export interface AccountItem {
  userName: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  address?: string | null;
  accountType?: string | null;
  organizeCode?: string | null;
  isActive?: boolean | null;
  accountGroups?: AccountGroupItem[];
}

export interface AccountTreeRightDetail {
  userName: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  address?: string | null;
  accountType?: string | null;
  organizeCode?: string | null;
  isActive?: boolean | null;
  account_AccountGroups?: { groupId: string }[] | null;
  treeRight: RightNode;
}

export interface AccountCreatePayload {
  userName: string;
  fullName: string;
  password?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  accountType?: string;
  organizeCode?: string;
  isActive?: boolean;
}

export interface AccountUpdatePayload {
  userName: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  address?: string | null;
  accountType?: string | null;
  organizeCode?: string | null;
  isActive?: boolean;
  account_AccountGroups: { groupId: string }[];
  accountRights: { rightId: string }[];
}

export interface AccountSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
  accountType?: string;
  isActive?: boolean;
  groupId?: string;
}

export interface AccountGroupSearchParams {
  currentPage?: number;
  pageSize?: number;
  keyWord?: string;
}
