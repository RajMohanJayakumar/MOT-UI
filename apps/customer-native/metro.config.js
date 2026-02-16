const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const defaultConfig = getDefaultConfig(projectRoot);

// Critical modules that must only be resolved from this app's node_modules
const singletonModules = [
  'react',
  'react-native',
  'react-native-safe-area-context',
  'react-native-reanimated',
  'react-native-gesture-handler',
  'react-native-screens',
];

// Escape special regex characters in path
const escapedMonorepoRoot = monorepoRoot.replace(/[/\\]/g, '[/\\\\]');

// Block duplicate native modules and React from all locations except this app
const blockList = [
  // Block native modules from other apps
  new RegExp(`${escapedMonorepoRoot}/apps/(?!customer-native).*/node_modules/react-native-safe-area-context/.*`),
  new RegExp(`${escapedMonorepoRoot}/apps/(?!customer-native).*/node_modules/react-native-reanimated/.*`),
  new RegExp(`${escapedMonorepoRoot}/apps/(?!customer-native).*/node_modules/react-native-gesture-handler/.*`),
  new RegExp(`${escapedMonorepoRoot}/apps/(?!customer-native).*/node_modules/react-native-screens/.*`),
  new RegExp(`${escapedMonorepoRoot}/apps/(?!customer-native).*/node_modules/react/.*`),
  new RegExp(`${escapedMonorepoRoot}/apps/(?!customer-native).*/node_modules/react-native/.*`),
  // Block react from packages node_modules (they should use peerDep from app)
  new RegExp(`${escapedMonorepoRoot}/packages/.*/node_modules/react/.*`),
  new RegExp(`${escapedMonorepoRoot}/packages/.*/node_modules/react-native/.*`),
  // Block react from root node_modules pnpm store - use local copy only
  new RegExp(`${escapedMonorepoRoot}/node_modules/\\.pnpm/react@(?!18\\.3\\.1).*/.*`),
];

const extraNodeModules = {
  '@mot/api-client': path.resolve(monorepoRoot, 'packages/api-client'),
  '@mot/auth': path.resolve(monorepoRoot, 'packages/auth'),
  '@mot/types': path.resolve(monorepoRoot, 'packages/types'),
  '@mot/ui-native': path.resolve(monorepoRoot, 'packages/ui-native'),
};

// Add singleton modules to extraNodeModules
singletonModules.forEach(moduleName => {
  extraNodeModules[moduleName] = path.resolve(projectRoot, 'node_modules', moduleName);
});

const config = {
  watchFolders: [monorepoRoot],
  resolver: {
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      path.resolve(monorepoRoot, 'node_modules'),
    ],
    blockList: blockList,
    unstable_enablePackageExports: true,
    extraNodeModules: extraNodeModules,
    // Custom resolver to ensure React is always resolved from this app's node_modules
    resolveRequest: (context, moduleName, platform) => {
      // Force singleton modules to resolve from this app's node_modules
      if (singletonModules.includes(moduleName)) {
        return {
          filePath: require.resolve(moduleName, { paths: [path.resolve(projectRoot, 'node_modules')] }),
          type: 'sourceFile',
        };
      }
      // Use default resolution for other modules
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = withNativeWind(mergeConfig(defaultConfig, config), { input: './global.css' });

