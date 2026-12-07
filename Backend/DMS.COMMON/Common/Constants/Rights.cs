namespace DMS.COMMON.Constants
{
    /// <summary>
    /// Nguồn chân lý duy nhất cho toàn bộ mã quyền (Right ID) trong hệ thống.
    /// Đồng bộ 1:1 với cây quyền T_AD_RIGHT và Frontend permissions.ts.
    /// </summary>
    public static class Rights
    {
        public static class IAM
        {
            public const string GroupRoot = "R.IAM";
            public const string AccountView = "R.IAM.ACCOUNT_VIEW";
            public const string AccountCreate = "R.IAM.ACCOUNT_CREATE";
            public const string AccountUpdate = "R.IAM.ACCOUNT_UPDATE";
            public const string GroupView = "R.IAM.GROUP_VIEW";
            public const string GroupCreate = "R.IAM.GROUP_CREATE";
            public const string GroupUpdate = "R.IAM.GROUP_UPDATE";
            public const string RightView = "R.IAM.RIGHT_VIEW";
            public const string RightManage = "R.IAM.RIGHT_MANAGE";
            public const string OrganizeView = "R.IAM.ORG_VIEW";
        }

        public static class MDM
        {
            public const string GroupRoot = "R.MDM";
            public const string View = "R.MDM.VIEW";
            public const string Create = "R.MDM.CREATE";
            public const string Update = "R.MDM.UPDATE";
            public const string Delete = "R.MDM.DELETE";
        }

        public static class PO
        {
            public const string GroupRoot = "R.PO";
            public const string View = "R.PO.VIEW";
            public const string Create = "R.PO.CREATE";
            public const string Update = "R.PO.UPDATE";
            public const string Approve = "R.PO.APPROVE";
            public const string Cancel = "R.PO.CANCEL";
            public const string Delivery = "R.PO.DELIVERY";
        }

        public static class RTN
        {
            public const string GroupRoot = "R.RTN";
            public const string View = "R.RTN.VIEW";
            public const string Create = "R.RTN.CREATE";
            public const string Approve = "R.RTN.APPROVE";
        }

        public static class INV
        {
            public const string GroupRoot = "R.INV";
            public const string View = "R.INV.VIEW";
            public const string Manage = "R.INV.MANAGE";
        }

        public static class SYS
        {
            public const string GroupRoot = "R.SYS";
            public const string LogView = "R.SYS.LOG_VIEW";
        }
    }
}
