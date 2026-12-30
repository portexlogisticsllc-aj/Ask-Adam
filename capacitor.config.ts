// Capacitor Native iOS & Android Configuration for AskAdam
// Run: npm run build && npx cap add ios && npx cap add android && npx cap sync
const config = {
  appId: 'com.askadam.companion',
  appName: 'AskAdam',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_askadam',
      iconColor: '#0D7A5F',
      sound: 'adhan_soft.wav',
    },
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#070A12',
    },
  },
};

export default config;
