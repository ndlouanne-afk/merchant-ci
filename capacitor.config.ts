import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ci.merchant.app',
  appName: 'merchant.ci',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
