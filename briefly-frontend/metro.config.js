const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Redirect expo-notifications to a safe shim.
// The native module is excluded from autolinking (Personal Team builds),
// but the JS package creates a NativeEventEmitter with a null argument
// which crashes the app at module-evaluation time.
const shimsDir = path.resolve(__dirname, 'shims');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'expo-notifications') {
    return {
      filePath: path.resolve(shimsDir, 'expo-notifications.js'),
      type: 'sourceFile',
    };
  }
  // Fall back to the default resolver
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
