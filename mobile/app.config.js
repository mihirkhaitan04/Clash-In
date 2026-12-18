const fs = require('node:fs');
const path = require('node:path');

const plugins = ['expo-status-bar'];
if (fs.existsSync(path.join(__dirname, 'plugins', 'withClashWatcher.js'))) {
  plugins.push('./plugins/withClashWatcher');
}

module.exports = {
  expo: {
    name: 'Clash-In',
    slug: 'clash-in',
    owner: 'miketarian',
    version: '1.0.0',
    orientation: 'portrait',
    scheme: 'clashconnector',
    userInterfaceStyle: 'dark',
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'com.clashin.app',
      infoPlist: {
        LSApplicationQueriesSchemes: ['linkedin'],
      },
    },
    android: {
      package: 'com.clashin.app',
      adaptiveIcon: {
        backgroundColor: '#0b1020',
      },
    },
    extra: {
      defaultProxyUrl: process.env.EXPO_PUBLIC_PROXY_URL || 'https://clash-linkedin.vercel.app',
      eas: {
        projectId: '6049117f-415b-4dc3-96be-a8177d4d93ae',
      },
    },
    plugins,
  },
};
