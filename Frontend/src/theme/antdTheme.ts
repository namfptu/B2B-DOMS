import type { ThemeConfig } from 'antd';

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#1677FF',
    borderRadius: 6,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14,
    colorBgLayout: '#F5F7FA',
  },
  components: {
    Button: {
      controlHeight: 36,
      fontWeight: 500,
    },
    Table: {
      headerBg: '#FAFAFA',
      headerColor: '#1F1F1F',
      rowHoverBg: '#E6F4FF',
      fontSize: 13,
      padding: 12,
    },
    Card: {
      paddingLG: 20,
    },
    Modal: {
      borderRadiusLG: 8,
    },
  },
};
