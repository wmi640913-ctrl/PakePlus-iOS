import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jisuanqi.webapp',
  appName: '计算器',
  webDir: 'www',
  backgroundColor: '#000000',
  ios: {
    backgroundColor: '#000000',
    contentInset: 'never',
    preferredContentMode: 'mobile'
  },
  plugins: {
    SystemBars: {
      style: 'DARK'
    }
  }
};

export default config;
