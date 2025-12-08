const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const path = require('path');
const exclusionList = require('metro-config/src/defaults/exclusionList');

const root = path.resolve(__dirname, '..');

const config = {
    // Watch the root directory where react-native-scap package lives
    watchFolders: [root],
    resolver: {
        // Make sure we can resolve node_modules from demo
        nodeModulesPaths: [
            path.resolve(__dirname, 'node_modules'),
        ],
        // Exclude directories that shouldn't be bundled
        blockList: exclusionList([
            // Exclude the demo folder when accessed from the parent (to avoid processing demo twice)
            // But be specific - only exclude things that would cause infinite loops
            new RegExp(`${root}/demo/node_modules/react-native-scap/demo/.*`),
            // Exclude Rust source code
            new RegExp(`${root}/src/.*`),
            // Exclude build artifacts
            new RegExp(`${root}/target/.*`),
            new RegExp(`${root}/bridge/target/.*`),
            new RegExp(`${root}/bridge/src/.*`),
        ]),
    },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);





