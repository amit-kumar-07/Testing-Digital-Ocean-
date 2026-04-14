const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

/**
 * Metro config — resolves workspace packages from monorepo root.
 * @see https://reactnative.dev/docs/metro
 */
const config = {
  watchFolders: [monorepoRoot],
  resolver: {
    // Let Metro resolve packages from root node_modules
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      path.resolve(monorepoRoot, 'node_modules'),
    ],
    // Make sure shared package resolves from monorepo
    extraNodeModules: {
      '@quick-cuts/shared': path.resolve(monorepoRoot, 'packages/shared'),
    },
    // Tell Metro to prefer "react-native" and "browser" package.json
    // conditions. This ensures libraries like axios use their RN/browser
    // bundle instead of the Node.js one (which requires crypto, http, etc.)
    unstable_enablePackageExports: true,
    unstable_conditionNames: ['react-native', 'browser', 'require'],
    // Source extensions (include TS so the shared package resolves properly)
    sourceExts: ['tsx', 'ts', 'jsx', 'js', 'json'],
  },
};

module.exports = mergeConfig(getDefaultConfig(projectRoot), config);
