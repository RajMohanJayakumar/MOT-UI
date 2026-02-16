module.exports = function (api) {
  api.cache(true);

  // NativeWind v4 returns a preset-like config with plugins array
  // We need to spread those plugins into our plugins array
  const nativewindBabel = require('nativewind/babel');
  const nativewindPlugins = nativewindBabel({}).plugins || [];

  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      ...nativewindPlugins,
      // Reanimated plugin must be last
      'react-native-reanimated/plugin',
    ],
  };
};

