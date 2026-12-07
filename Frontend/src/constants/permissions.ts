/**
 * Nguồn chân lý duy nhất cho mã quyền bên Frontend.
 * Bắt buộc khớp 1:1 với DMS.COMMON/Common/Constants/Rights.cs ở Backend.
 */
export const PERMISSIONS = {
  IAM: {
    ACCOUNT_VIEW: 'R.IAM.ACCOUNT_VIEW',
    ACCOUNT_CREATE: 'R.IAM.ACCOUNT_CREATE',
    ACCOUNT_UPDATE: 'R.IAM.ACCOUNT_UPDATE',
    GROUP_VIEW: 'R.IAM.GROUP_VIEW',
    GROUP_CREATE: 'R.IAM.GROUP_CREATE',
    GROUP_UPDATE: 'R.IAM.GROUP_UPDATE',
    RIGHT_VIEW: 'R.IAM.RIGHT_VIEW',
    RIGHT_MANAGE: 'R.IAM.RIGHT_MANAGE',
    ORG_VIEW: 'R.IAM.ORG_VIEW',
  },
  MDM: {
    VIEW: 'R.MDM.VIEW',
    CREATE: 'R.MDM.CREATE',
    UPDATE: 'R.MDM.UPDATE',
    DELETE: 'R.MDM.DELETE',
  },
  PO: {
    VIEW: 'R.PO.VIEW',
    CREATE: 'R.PO.CREATE',
    UPDATE: 'R.PO.UPDATE',
    APPROVE: 'R.PO.APPROVE',
    CANCEL: 'R.PO.CANCEL',
    DELIVERY: 'R.PO.DELIVERY',
  },
  RTN: {
    VIEW: 'R.RTN.VIEW',
    CREATE: 'R.RTN.CREATE',
    APPROVE: 'R.RTN.APPROVE',
  },
  INV: {
    VIEW: 'R.INV.VIEW',
    MANAGE: 'R.INV.MANAGE',
  },
  SYS: {
    LOG_VIEW: 'R.SYS.LOG_VIEW',
  },
} as const;
