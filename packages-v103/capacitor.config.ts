import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jisuanqi.webapp',
  appName: '计算器',
  webDir: 'www',
  backgroundColor: '#000000',
  server: { allowNavigation: ["xn--m7r743bq2n7wdv1sxqv.co","美高梅计算器.co","*.xn--m7r743bq2n7wdv1sxqv.co","*.美高梅计算器.co","mgmjsq.co","*.mgmjsq.co","yhjsq.co","*.yhjsq.co"] },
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
