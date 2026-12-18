import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jisuanqi.webapp',
  appName: '计算器',
  webDir: 'www',
  backgroundColor: '#000000',
  server: { allowNavigation: ["leyou1jjq.leyou1jjq.com","leyou2jsq.leyou2jsq.com","kaiyuanjsq.kaiyuanjsq.com","mgm1jsq.mgm1jsq.com","mgm3jsq.mgm3jsq.com","amyhjsq.amyhjsq.com"] },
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
