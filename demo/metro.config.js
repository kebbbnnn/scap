const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const path = require('path');

const config = {
    watchFolders: [
        path.resolve(__dirname, '../react-native-scap')
    ],
    resolver: {
        nodeModulesPaths: [
            path.resolve(__dirname, 'node_modules')
        ],
    },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);

