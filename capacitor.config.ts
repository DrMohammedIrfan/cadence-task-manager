import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cadence.taskmanager',
  appName: 'Cadence',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
