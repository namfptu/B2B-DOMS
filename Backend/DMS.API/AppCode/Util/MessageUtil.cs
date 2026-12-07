using Common;
using DMS.API.AppCode.Cache;

namespace DMS.API.AppCode.Util
{
    public static class MessageUtil
    {
        private static readonly Dictionary<string, string> DefaultMessages = new()
        {
            ["0001"] = "Có lỗi hệ thống xảy ra, vui lòng thử lại.",
            ["0100"] = "Thêm mới dữ liệu thành công.",
            ["0101"] = "Thêm mới dữ liệu thất bại.",
            ["0103"] = "Cập nhật dữ liệu thành công.",
            ["0104"] = "Cập nhật dữ liệu thất bại.",
            ["1000"] = "Đăng nhập thất bại, vui lòng thử lại.",
            ["1001"] = "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.",
            ["1002"] = "Tên đăng nhập hoặc mật khẩu không đúng.",
            ["1003"] = "Tài khoản của bạn đã bị khóa.",
            ["1004"] = "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.",
            ["1005"] = "Refresh token không hợp lệ hoặc đã hết hạn.",
            ["2000"] = "Không thể tải dữ liệu, vui lòng thử lại.",
        };

        public static string GetMessage(string code, string lang = "")
        {
            var configuration = new ConfigurationBuilder().AddJsonFile("appsettings.json").Build();
            if (string.IsNullOrWhiteSpace(lang))
            {
                lang = configuration.GetValue<string>("LanguageDefault") ?? "vi";
            }

            var applicationName = configuration.GetValue<string>("ApplicationName") ?? "SMO";
            var strKey = $"{applicationName}-Message-{code}-{lang}";
            if (CachingProvider.GetItem(strKey) is MessageObject obj && !string.IsNullOrWhiteSpace(obj.Message))
            {
                return obj.Message;
            }

            return DefaultMessages.TryGetValue(code, out var fallback) ? fallback : code;
        }

        public static void AddToCache(MessageObject obj)
        {
            var configuration = new ConfigurationBuilder().AddJsonFile("appsettings.json").Build();
            var applicationName = configuration.GetValue<string>("ApplicationName") ?? "SMO";
            var lang = string.IsNullOrWhiteSpace(obj.Language) ? "vi" : obj.Language;
            var strKey = $"{applicationName}-Message-{obj.Code}-{lang}";
            CachingProvider.AddItem(strKey, obj);
        }
    }
}
